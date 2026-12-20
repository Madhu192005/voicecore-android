import { describe, expect, it, vi } from 'vitest';
import { createLiveAgent } from '../js/voice.js';
import { demoReply, demoPrompts, initialContext } from '../js/demo.js';
import { parseLanguage } from '../js/storage.js';

describe('Phase 6 local scope', () => {
  it('supports all Hindi prompts and follow-ups with a saved preference', () => {
    expect(parseLanguage('hi')).toBe('hi');
    for (const prompt of demoPrompts('hi', initialContext())) {
      const first = demoReply(prompt, 'hi');
      const second = demoReply('आगे क्या?', 'hi', first.context);
      const third = demoReply('आगे क्या?', 'hi', second.context);
      expect(third.context).toEqual({ topic: first.context.topic, step: 2 });
      expect(third.text).toMatch(/\p{Script=Devanagari}/u);
    }
  });

  it('distinguishes आग from the Hindi follow-up आगे क्या', () => {
    expect(demoReply('बैटरी में आग लगी है', 'hi').text).toContain('तकनीशियन');
  });

  it.each(['battery warranty price', 'What is my Wi-Fi password?', 'next lottery number', '   ', 'flag', 'बैटरी की कीमत क्या है?'])('does not invent a sample source for %s', question => {
    const answer = demoReply(question, 'hi', { topic: 'battery', step: 1 });
    expect(answer.context).toEqual(initialContext());
    expect(answer.source).toBeNull();
    expect(answer.text).toContain('जवाब');
  });
});

function setup() {
  const session = { endSession: vi.fn(), setMicMuted: vi.fn() };
  const startSession = vi.fn().mockResolvedValue(session);
  const onHint = vi.fn(), onMessage = vi.fn(), onState = vi.fn();
  const agent = createLiveAgent({
    agentId: 'agent_example123', onHint, onMessage, onState,
    media: { getUserMedia: async () => ({ getTracks: () => [] }) },
    loadSDK: async () => ({ Conversation: { startSession } }),
  });
  return { agent, onHint, onMessage, onState, session, startSession, events: () => startSession.mock.calls.at(-1)[0] };
}

describe('Phase 6 voice events', () => {
  it('handles silence, VAD, unclear input and mute without submitting synthetic messages', async () => {
    vi.useFakeTimers();
    try {
      const f = setup();
      await f.agent.start();
      const events = f.events();
      vi.advanceTimersByTime(15000);
      expect(f.onHint).toHaveBeenLastCalledWith(expect.stringContaining('No speech'));
      events.onVadScore({ vadScore: 0.95 });
      expect(f.onHint).toHaveBeenLastCalledWith('Speech detected');
      vi.advanceTimersByTime(6000);
      expect(f.onHint).toHaveBeenLastCalledWith(expect.stringContaining('No clear'));
      events.onMessage({ role: 'agent', message: ' ' });
      expect(f.onHint).toHaveBeenLastCalledWith(expect.stringContaining('No text reply'));
      for (const message of [' ', '...', '[inaudible]']) events.onMessage({ role: 'user', message });
      expect(f.onMessage).not.toHaveBeenCalled();
      f.agent.toggleMute();
      events.onVadScore({ vadScore: 0.99 });
      vi.advanceTimersByTime(20000);
      expect(f.onHint).toHaveBeenLastCalledWith('');
      f.agent.toggleMute();
      await f.agent.end();
      expect(vi.getTimerCount()).toBe(0);
      expect(f.session.endSession).toHaveBeenCalledOnce();
    } finally { vi.useRealTimers(); }
  });

  it('rejects stale events and starts a new session without replaying context', async () => {
    const f = setup();
    await f.agent.start();
    const old = f.events();
    for (const message of ['वाई-फ़ाई', 'phir kya?', 'அடுத்து என்ன?']) {
      old.onMessage({ role: 'user', message });
      old.onMessage({ role: 'agent', message: 'sample' });
    }
    expect(f.startSession).toHaveBeenCalledOnce();
    await f.agent.end();
    await f.agent.start();
    expect(f.startSession).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(f.events())).toBe(JSON.stringify({agentId: 'agent_example123', connectionType: 'websocket'}));
    old.onMessage({ role: 'agent', message: 'late' });
    old.onVadScore({ vadScore: 1 });
    expect(f.onHint).toHaveBeenLastCalledWith('');
    expect(f.onMessage).toHaveBeenCalledTimes(6);
    await f.agent.end();
  });

  it('offers a language fallback without showing raw provider errors', async () => {
    const f = setup();
    await f.agent.start();
    f.events().onError('Unsupported language: internal details');
    const { phase, error } = f.onState.mock.calls.at(-1)[0];
    expect(phase).toBe('error');
    expect(error).toContain('configured language');
    expect(error).not.toContain('internal details');
    expect(f.session.endSession).toHaveBeenCalledOnce();
  });
});
