import { describe, expect, it, vi } from 'vitest';
import { SOURCES, getSource, createReferenceTurn } from '../js/sources.js';
import { searchLibrary } from '../js/library.js';
import { demoPrompts, demoReply, initialContext } from '../js/demo.js';
import { createLiveAgent } from '../js/voice.js';

describe('Windows support inventory', () => {
  it('has seven unique, fixed Microsoft Support destinations and IDs', () => {
    expect(SOURCES.map(s => s.category)).toEqual(['Wi-Fi', 'Battery', 'Performance', 'Bluetooth', 'Audio', 'Storage', 'Windows Update']);
    for (const key of ['id', 'url', 'title']) expect(new Set(SOURCES.map(s => s[key])).size).toBe(7);
    for (const source of SOURCES) {
      expect(getSource(source.id)).toBe(source);
      expect(Object.isFrozen(source)).toBe(true);
      expect(source.url).toMatch(/^https:\/\/support\.microsoft\.com\/en-us\/windows\/[a-z0-9/-]+$/);
    }
  });

  it.each(['en', 'hi', 'ta', 'hinglish'])('answers seven questions with follow-ups in %s', lang => {
    const prompts = demoPrompts(lang, initialContext());
    expect(prompts).toHaveLength(7);
    for (const [i, prompt] of prompts.entries()) {
      let result = demoReply(prompt, lang);
      for (let step = 0; step < 3; step++) {
        expect(result.context).toEqual({ topic: SOURCES[i].id, step });
        expect(result.text.trim()).toBeTruthy();
        expect(result.source).toBe('Sample guide · ' + SOURCES[i].category);
        result = demoReply(demoPrompts(lang, result.context).at(-1), lang, result.context);
      }
      expect(result.source).toBeNull();
    }
  });

  it('separates storage from performance and declines unsupported claims', () => {
    expect(demoReply('Storage', 'en').context.topic).toBe('storage');
    expect(demoReply('Windows Update', 'en').context.topic).toBe('windows-update');
    expect(demoReply('What is my Bluetooth PIN?', 'en').source).toBeNull();
  });

  it('filters by mixed script, question, keyword or hyphen variant', () => {
    for (const [query, id] of [['WI‑FI','wifi'], ['புளூடூத்','bluetooth'], ['खाली जगह','storage'], ['sound nahi','audio'], ['updates','windows-update']]) {
      expect(searchLibrary(query).map(x => x.source.id)).toContain(id);
    }
    expect(searchLibrary('  ')).toHaveLength(7);
    expect(searchLibrary('<script>')).toEqual([]);
  });
});

describe('Agent suggestions', () => {
  it('rejects malformed and unknown values and never returns agent-supplied fields', () => {
    const turn = createReferenceTurn();
    turn.begin();
    for (const params of [null, 'wifi', {}, {source_id:'__proto__'}, {source_id:['wifi']},
      {source_id:'https://example.org'}, {source_id:'wifi',url:'https://example.org'}, {source_id:'WiFi'}]) {
      expect(turn.suggest(params)).toContain('Unrecognized');
    }
    expect(turn.take()).toEqual({ ids: [], rejected: true });
  });

  it('deduplicates approved suggestions, consumes once and rejects late calls', () => {
    const turn = createReferenceTurn();
    turn.begin();
    for (const id of ['wifi','audio','wifi']) turn.suggest({ source_id: id });
    expect(turn.take().ids).toEqual(['wifi','audio']);
    expect(turn.suggest({ source_id:'battery' })).toContain('No open');
    expect(turn.take()).toEqual({ ids: [], rejected: false });
  });

  it('drops pending suggestions on interruption, new speech, end and restart', async () => {
    let events;
    const onMessage = vi.fn();
    const agent = createLiveAgent({
      agentId: 'agent_test', enableSourceSuggestions: true, onMessage, onState: vi.fn(),
      media: { getUserMedia: async () => ({getTracks: () => []}) },
      loadSDK: async () => ({ Conversation: { startSession: async options => {
        events = options;
        return { endSession: vi.fn() };
      } } }),
    });
    await agent.start();
    const suggest = events.clientTools.suggest_source;
    const open = () => {
      events.onMessage({role:'user', message:'help'});
      suggest({source_id:'battery'});
    };
    const reply = () => {
      events.onMessage({role:'agent', message:'answer'});
      expect(onMessage).toHaveBeenLastCalledWith('assistant', 'answer', {ids:[], rejected:false});
    };
    open();
    events.onInterruption();
    reply();
    open();
    events.onMessage({role:'user',message:'new question'});
    reply();
    open();
    await agent.end();
    await agent.start();
    expect(suggest({source_id:'audio'})).toContain('ended');
    reply();
    await agent.end();
  });
});
