import { describe, expect, it, vi } from 'vitest';
import { sessionOptions, validVoiceId } from '../js/config.js';
import { createLiveAgent } from '../js/voice.js';
import { createHistoryStore, HISTORY_KEY, transcriptText, validateSession } from '../js/history.js';

describe('live settings', () => {
  it('uses agent defaults and rejects invalid or missing voices', () => {
    expect(sessionOptions()).toEqual({});
    expect(validVoiceId('sk_' + 'a'.repeat(17))).toBe(false);
    expect(() => sessionOptions({voice:'male'}, {})).toThrow(/unavailable/);
    expect(() => sessionOptions({voice:'constructor'})).toThrow();
    expect(() => sessionOptions({language:'invalid'})).toThrow();
  });
  it.each(['en','hi','ta'])('combines allowlisted overrides for %s', language => {
    // Synthetic format fixtures only, never connected to the provider.
    const voices = {male:'A'.repeat(20), female:'B'.repeat(20)};
    for (const voice of Object.keys(voices)) {
      expect(sessionOptions({voice, language}, voices).overrides).toEqual({
        agent: {language}, tts: {voiceId: voices[voice]},
      });
    }
  });
  it('requests mixed speech without an unsupported language code', () => {
    const options = sessionOptions({language:'hinglish'});
    expect(options.overrides).toBeUndefined();
    expect(options.dynamicVariables.voicecore_language).toContain('mixed Hindi and English');
  });
  it('snapshots preferences before permission and isolates successive calls', async () => {
    const startSession = vi.fn(async () => ({ endSession: vi.fn() }));
    const agent = createLiveAgent({
      agentId:'agent_test', media:{getUserMedia: async () => ({ getTracks: () => [] })},
      loadSDK: async () => ({ Conversation:{ startSession } }), onState:vi.fn(), onMessage:vi.fn(),
    });
    const preferences = {language:'hi', messages:['prior session'], apiKey:'private'};
    const pending = agent.start(preferences);
    preferences.language = 'ta';
    await pending;
    await agent.start(preferences);
    expect(startSession).toHaveBeenCalledOnce();
    const first = startSession.mock.calls[0][0];
    expect(first.overrides).toEqual({agent:{language:'hi'}});
    expect(JSON.stringify(first)).not.toMatch(/prior session|private/);
    await agent.end();
    await agent.start();
    expect(startSession.mock.calls[1][0].overrides).toBeUndefined();
    await agent.end();
  });
});

function session(n = 1) {
  return { id: 'test-' + n, startedAt: 1710000000000 + n, duration: 125, mode:'live', language:'hi',
    messages:[{ role:'user', text:'आवाज़' }, { role:'assistant', text:'ஒலி', ids:['audio','audio','unknown','__proto__'] }] };
}
function fixture() {
  const data = new Map();
  const store = createHistoryStore({ getItem:key => data.get(key) ?? null,
    setItem:(key,value) => data.set(key,value), removeItem:key => data.delete(key) });
  return { data, store };
}

describe('device history', () => {
  it('requires opt-in on every write and caps the newest records at 20', () => {
    const {data, store} = fixture();
    expect(store.save(session())).toBe(false);
    expect(data.size).toBe(0);
    store.optIn(true);
    for (let i=0;i<25;i++) store.save(session(i));
    store.save(session(24));
    const {sessions} = store.load();
    expect(sessions).toHaveLength(20);
    expect(sessions[0].id).toBe('test-24');
    expect(sessions.at(-1).id).toBe('test-5');
    store.optIn(false);
    expect(store.save(session(26))).toBe(false);
    store.remove('test-24');
    expect(store.load().sessions).toHaveLength(19);
    store.clear();
    expect(store.load().sessions).toEqual([]);
  });
  it('drops non-transcript fields, unapproved IDs and recognizable secrets', () => {
    const {data,store} = fixture();
    store.optIn(true);
    const value = session();
    value.rawAudio = 'binary';
    value.apiKey = 'private';
    value.messages[0].text = 'sk_' + 'x'.repeat(30);
    value.messages[0].ids = ['wifi'];
    value.messages[1].url = 'https://unknown.invalid';
    store.save(value);
    expect(data.get(HISTORY_KEY)).not.toMatch(/sk_|binary|private|unknown|__proto__/);
    expect(store.load().sessions[0].messages.map(m=>m.ids)).toEqual([[],['audio']]);
  });
  it('keeps readable entries and protects corrupt history from silent replacement', () => {
    const {data,store} = fixture();
    store.optIn(true);
    data.set(HISTORY_KEY,'{bad');
    expect(store.load().damaged).toBe(true);
    expect(() => store.save(session())).toThrow();
    expect(data.get(HISTORY_KEY)).toBe('{bad');
    data.set(HISTORY_KEY, JSON.stringify([null,session(),{...session(2),duration:-1}]));
    expect(store.load().sessions).toHaveLength(1);
    expect(validateSession({...session(), mode:'constructor'})).toBeNull();
    expect(validateSession({...session(), messages:[{role:'system',text:'bad'}]})).toBeNull();
    store.clear();
    expect(store.save(session())).toBe(true);
  });
  it('exports scripts, speakers, session details and only approved links', () => {
    const text = transcriptText(session());
    expect(text.split('\n')[0]).toBe('Echo Base AI');
    for (const part of ['Live Voice', 'Hindi', '02:05', 'You — आवाज़', 'Echo Base AI (Live) — ஒலி',
      'Agent-suggested references (retrieval unverified)', 'https://support.microsoft.com/']) expect(text).toContain(part);
    expect(text).not.toContain('unknown');
    const local = transcriptText({...session(),mode:'local'});
    expect(local).toContain('Echo Base AI (Sample)');
    expect(local).toContain('scripted sample');
    expect(local).not.toContain('Agent-suggested');
  });
});
