import { afterEach, expect, it, vi } from 'vitest';
import { MicrophonePreview } from '../js/visualizer.js';
import { createLiveAgent } from '../js/voice.js';
import { createSessionMetrics } from '../js/metrics.js';
import { transcriptText, validateSession } from '../js/history.js';

afterEach(() => vi.unstubAllGlobals());

it('releases preview resources immediately during resume and isolates a late failure from a restart', async () => {
  const pending = Promise.withResolvers();
  const ready = Promise.withResolvers();
  const tracks = [];
  const contexts = [];
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: async () => {
    const track = { stop: vi.fn() };
    tracks.push(track);
    return { getTracks: () => [track] };
  } } });
  vi.stubGlobal('AudioContext', class {
    constructor() { contexts.push(this); }
    resume() {
      ready.resolve();
      return contexts.length === 1 ? pending.promise : Promise.resolve();
    }
    createMediaStreamSource() { return { connect() {}, disconnect() {} }; }
    createAnalyser() { return {}; }
    close = vi.fn(async () => {});
  });
  const preview = new MicrophonePreview();
  const first = preview.start();
  await ready.promise;
  await preview.stop();
  expect(tracks[0].stop).toHaveBeenCalledOnce();
  expect(contexts[0].close).toHaveBeenCalledOnce();
  expect(await preview.start()).toBe(true);
  pending.reject(new Error('Cancelled'));
  expect(await first).toBe(false);
  expect(tracks[1].stop).not.toHaveBeenCalled();
  await preview.stop();
  await preview.stop();
  for (const track of tracks) expect(track.stop).toHaveBeenCalledOnce();
  for (const context of contexts) expect(context.close).toHaveBeenCalledOnce();
});

it('drops pending timing and source suggestions after a blank assistant response', async () => {
  const metrics = createSessionMetrics({ live: true, now: () => 0 });
  let events;
  const onMessage = vi.fn();
  const agent = createLiveAgent({
    agentId: 'agent_test', media: { getUserMedia: async () => ({ getTracks: () => [] }) },
    onState: vi.fn(), onMessage, onTiming: metrics.record, enableSourceSuggestions: true,
    loadSDK: async () => ({ Conversation: { startSession: async options => {
      events = options;
      return { endSession: vi.fn() };
    } } }),
  });
  await agent.start();
  events.onMessage({ role: 'user', message: 'My Wi-Fi?' });
  events.clientTools.suggest_source({ source_id: 'wifi' });
  events.onAgentChatResponsePart({ type: 'delta', text: 'partial' });
  events.onMessage({ role: 'agent', message: '  ' });
  events.onMessage({ role: 'agent', message: 'Still there?' });
  expect(onMessage).toHaveBeenLastCalledWith('assistant', 'Still there?', { ids: [], rejected: false });
  expect(metrics.summary().turns).toBe(0);
  events.onMessage({ role: 'user', message: 'Try again' });
  events.onMessage({ role: 'agent', message: 'Answer' });
  expect(metrics.summary().turns).toBe(1);
  await agent.end();
});

it('omits quoted credential fields from saved sessions and text exports', () => {
  const sample = { id: 'one', startedAt: 100, duration: 5, mode: 'local', language: 'hi',
    messages: ['{"api_key": "example value"}', '"access_token": "example value"', 'தமிழ் हिंदी']
      .map(text => ({ role: 'user', text })) };
  expect(validateSession(sample).messages.map(m => m.text)).toEqual([
    '[Sensitive content omitted]', '[Sensitive content omitted]', 'தமிழ் हिंदी',
  ]);
  expect(transcriptText(sample)).not.toContain('example value');
});
