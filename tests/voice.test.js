import { describe, expect, it, vi } from 'vitest';
import { createLiveAgent } from '../js/voice.js';

function fixture(agentId = 'agent_mock123') {
  const stop = vi.fn();
  const stream = { getTracks: () => [{ stop }] };
  const media = { getUserMedia: vi.fn().mockResolvedValue(stream) };
  const session = {
    endSession: vi.fn(), setMicMuted: vi.fn(),
    getInputVolume: () => 0.3, getOutputVolume: () => 0.8,
  };
  const startSession = vi.fn(async options => {
    options.onConnect();
    return session;
  });
  const states = [];
  const onMessage = vi.fn();
  const onCleanup = vi.fn();
  const agent = createLiveAgent({
    agentId, media, onCleanup, onState: state => states.push(state), onMessage,
    loadSDK: async () => ({ Conversation: { startSession } }),
  });
  return { agent, onCleanup, media, session, startSession, stop, stream, states, onMessage,
    callbacks: () => startSession.mock.calls[0][0] };
}

describe('Live Voice', () => {
  it.each(['', 'sk_invalid', 'bad id'])('blocks invalid configuration before permission (%s)', async id => {
    const f = fixture(id);
    await f.agent.start();
    expect(f.states.at(-1).error).toContain('VITE_ELEVENLABS_AGENT_ID');
    expect(f.media.getUserMedia).not.toHaveBeenCalled();
  });

  it.each([['NotAllowedError', 'denied'], ['NotFoundError', 'unavailable']])('explains %s', async (name, hint) => {
    const f = fixture();
    f.media.getUserMedia.mockRejectedValue({ name });
    await f.agent.start();
    expect(f.states.at(-1).error).toContain(hint);
    expect(f.startSession).not.toHaveBeenCalled();
  });

  it('connects once, maps roles and tracks mode, mute and volume', async () => {
    const f = fixture();
    await Promise.all([f.agent.start(), f.agent.start()]);
    expect(f.stop).toHaveBeenCalledOnce();
    expect(f.startSession).toHaveBeenCalledOnce();
    expect(f.callbacks().agentId).toBe('agent_mock123');
    expect(f.states.map(s => s.phase)).toEqual(['permission', 'connecting', 'connected', 'listening']);
    f.callbacks().onMessage({ role: 'user', message: 'Hi' });
    f.callbacks().onMessage({ role: 'agent', message: '<hello>' });
    f.callbacks().onMessage({ role: 'agent', message: ' ' });
    expect(f.onMessage.mock.calls).toEqual([['user', 'Hi'], ['assistant', '<hello>']]);
    expect(f.agent.level()).toBe(0.3);
    f.agent.toggleMute();
    expect(f.agent.level()).toBe(0);
    f.callbacks().onModeChange({ mode: 'speaking' });
    expect(f.states.at(-1)).toMatchObject({ phase: 'speaking', muted: true });
    expect(f.agent.level()).toBe(0.8);
    f.agent.toggleMute();
    expect(f.session.setMicMuted.mock.calls).toEqual([[true], [false]]);
    await f.agent.end();
    await f.agent.end();
    expect(f.session.endSession).toHaveBeenCalledOnce();
    expect(f.agent.level()).toBe(0);
  });

  it('releases late permission without starting the SDK', async () => {
    const f = fixture();
    const pending = f.agent.start();
    f.agent.end();
    await pending;
    expect(f.stop).toHaveBeenCalledOnce();
    expect(f.startSession).not.toHaveBeenCalled();
  });

  it('closes a late connection and ignores callbacks from a previous session', async () => {
    const f = fixture();
    const deferred = Promise.withResolvers();
    f.startSession.mockReturnValueOnce(deferred.promise);
    const pending = f.agent.start();
    await vi.waitFor(() => expect(f.startSession).toHaveBeenCalledOnce());
    f.agent.end();
    await f.agent.start();
    expect(f.startSession).toHaveBeenCalledOnce();
    deferred.resolve(f.session);
    await pending;
    expect(f.session.endSession).toHaveBeenCalledOnce();
    await f.agent.start();
    f.callbacks().onDisconnect({ reason: 'error' });
    f.callbacks().onMessage({ role: 'user', message: 'late' });
    expect(f.onMessage).not.toHaveBeenCalled();
    expect(f.states.at(-1).phase).toBe('listening');
  });

  it('reports failed setup without leaking raw errors and supports retry', async () => {
    const f = fixture();
    f.startSession.mockRejectedValueOnce(new Error('private details'));
    await f.agent.start();
    expect(f.states.at(-1).error).toContain('public agent ID');
    expect(f.states.at(-1).error).not.toContain('private details');
    await f.agent.start();
    expect(f.states.at(-1).phase).toBe('listening');
  });

  it('reports a stalled handshake until a late rejection releases the SDK', async () => {
    vi.useFakeTimers();
    try {
      const f = fixture();
      const deferred = Promise.withResolvers();
      f.startSession.mockReturnValueOnce(deferred.promise);
      const pending = f.agent.start();
      await vi.advanceTimersByTimeAsync(30001);
      expect(f.states.at(-1).error).toContain('timed out');
      expect(f.onCleanup).toHaveBeenLastCalledWith('pending');
      deferred.reject(new Error('late rejection'));
      await pending;
      expect(f.onCleanup).toHaveBeenLastCalledWith('done');
      await f.agent.start();
      expect(f.states.at(-1).phase).toBe('listening');
    } finally {
      vi.useRealTimers();
    }
  });

  it('reports teardown failure even if the conversation UI has been cleared', async () => {
    const f = fixture();
    await f.agent.start();
    f.session.endSession.mockRejectedValueOnce(new Error('close failed'));
    await f.agent.end();
    expect(f.onCleanup.mock.calls).toEqual([['pending'], ['failed']]);
  });

  it.each(['agent', 'error', 'onError'])('cleans up after %s', async reason => {
    const f = fixture();
    await f.agent.start();
    if (reason === 'onError') f.callbacks().onError('failure');
    f.callbacks().onDisconnect({ reason });
    expect(f.session.endSession).toHaveBeenCalledOnce();
    expect(f.states.at(-1).phase).toBe(reason === 'agent' ? 'ended' : 'error');
  });
});
