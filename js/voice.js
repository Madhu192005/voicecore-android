import rawAudioProcessor from '@elevenlabs/client/worklets/rawAudioProcessor.js?url&no-inline';
import audioConcatProcessor from '@elevenlabs/client/worklets/audioConcatProcessor.js?url&no-inline';
import libsampleratePath from '@alexanderolsen/libsamplerate-js/dist/libsamplerate.worklet.js?url&no-inline';
import { createReferenceTurn } from './sources.js';
import { AGENT_ID, hasAgentId, sessionOptions } from './config.js';

export const setupMessage = import.meta.env?.MODE === 'android'
  ? 'Live Voice needs a public ElevenLabs agent ID. Open Agent settings to enter it.'
  : import.meta.env?.MODE === 'pages'
  ? 'Live Voice is unavailable. Use Local Demo, or ask the site owner to configure the public VITE_ELEVENLABS_AGENT_ID repository variable and rerun the Pages workflow.'
  : 'Set VITE_ELEVENLABS_AGENT_ID in .env.local beside package.json to a public ElevenLabs agent ID (agent_…) and restart Vite.';
const connectionError = 'Live Voice failed. Check your connection, public agent ID and agent access settings, then retry.';

const unclear = 'No clear transcript received. Try a short question again, or use Local Demo to type.';
const silence = 'No speech transcript yet. Check your microphone, speak clearly and pause for a reply.';

function explain(error, message = '') {
  if (/override|voice[_ ]id/i.test(message || error?.message)) {
    return 'Check the agent override permissions or try Agent Default and Auto.';
  }
  const languageError = /unsupported[ _-]language|language[ _-](?:is[ _-])?not[ _-]supported/i;
  if ([message, error?.message, error?.code, error?.closeReason].some(value => typeof value === 'string' && languageError.test(value))) {
    return 'The agent could not use that language. Try a configured language or select Local Demo for typed samples.';
  }
  if (['NotAllowedError', 'SecurityError'].includes(error?.name)) {
    return 'Microphone access was denied. Allow microphone access in your browser and retry.';
  }
  if (['NotFoundError', 'NotReadableError', 'OverconstrainedError', 'AbortError'].includes(error?.name)) {
    return 'Microphone unavailable. Check that a microphone is connected and free to use.';
  }
  return connectionError;
}

async function loadBrowserSDK() {
  const { Conversation } = await import('@elevenlabs/client');
  // Same-origin worklets keep the SDK's sample-rate fallback usable under CSP.
  return { Conversation, audioOptions: {
    workletPaths: { rawAudioProcessor, audioConcatProcessor },
    libsampleratePath,
  } };
}

export function createLiveAgent({
  agentId = AGENT_ID,
  media = globalThis.navigator?.mediaDevices,
  loadSDK = loadBrowserSDK,
  enableSourceSuggestions = false,
  onTiming = () => {},
  onState, onMessage, onHint = () => {}, onCleanup = () => {},
}) {
  let current = null;
  const configured = hasAgentId(agentId);

  function publish(phase, error = '') {
    onState({ phase, error, muted: current?.muted ?? false });
  }

  // The SDK holds a preliminary microphone stream until its handshake settles.
  // Track teardown separately so a mode switch cannot hide a pending release.
  let releasing = false;
  function releaseComplete(failed = false) {
    releasing = failed;
    onCleanup(failed ? 'failed' : 'done');
  }

  async function close(session) {
    try {
      await session.endSession();
      releaseComplete();
    } catch {
      releaseComplete(true);
    }
  }

  function end(error = '') {
    const attempt = current;
    if (!attempt) return;
    current = null;
    attempt.references?.reset();
    clearTimeout(attempt.timeout);
    clearTimeout(attempt.hintTimer);
    onHint('');
    if (attempt.connecting || attempt.session) {
      releasing = true;
      onCleanup('pending');
    }
    publish(error ? 'error' : 'ended', error);
    if (attempt.session) return close(attempt.session);
  }

  async function start(preferences) {
    if (current || releasing) return;
    if (!configured) return publish('error', setupMessage);
    let options;
    try { options = sessionOptions(preferences); }
    catch (error) { return publish('error', error.message); }
    if (!media?.getUserMedia) {
      return publish('error', 'Microphone access requires a supported browser on HTTPS or localhost.');
    }
    const attempt = { muted: false, mode: 'listening' };
    const references = enableSourceSuggestions ? createReferenceTurn() : null;
    attempt.references = references;
    current = attempt;
    const isCurrent = () => current === attempt;
    // The provider owns turn boundaries. These hints never submit text,
    // split audio, start a new conversation or claim a language was detected.
    function hint(text = '', delay = 0) {
      clearTimeout(attempt.hintTimer);
      if (attempt.hint !== text) {
        attempt.hint = text;
        onHint(text);
      }
      if (delay) {
        attempt.hintTimer = setTimeout(() => {
          if (isCurrent()) hint(text ? unclear : silence);
        }, delay);
      }
    }
    attempt.listen = () => hint('', !attempt.muted && attempt.mode === 'listening' ? 15000 : 0);
    publish('permission');
    try {
      // Resolve permission before the SDK starts so a cancelled prompt cannot open a session.
      const stream = await media.getUserMedia({ audio: true });
      stream.getTracks().forEach(track => track.stop());
      if (!isCurrent()) return;
      publish('connecting');
      attempt.timeout = setTimeout(() => {
        if (isCurrent()) end('Connection timed out. Check your network and retry.');
      }, 30000);
      const { Conversation, audioOptions } = await loadSDK();
      if (!isCurrent()) return;
      attempt.connecting = true;
      const session = await Conversation.startSession({
        agentId,
        ...options,
        connectionType: 'websocket',
        ...audioOptions,
        clientTools: references ? {
          suggest_source(params) {
            if (!isCurrent()) return 'Session ended.';
            return references.suggest(params);
          },
        } : undefined,
        onInterruption() {
          if (!isCurrent()) return;
          references?.reset();
          onTiming('interrupt');
        },
        onAgentChatResponsePart({ type, text, response_id, event_id }) {
          if (!isCurrent() || !['start', 'delta'].includes(type) || typeof text !== 'string' || !text.trim()) return;
          onTiming('part', performance.now(), response_id ?? event_id);
        },
        onConnect() {
          if (isCurrent()) publish('connected');
        },
        onModeChange({ mode }) {
          if (!isCurrent() || !['speaking', 'listening'].includes(mode)) return;
          if (mode !== attempt.mode) onTiming(mode, performance.now());
          attempt.mode = mode;
          if (attempt.session) {
            attempt.listen();
            publish(mode);
          }
        },
        onVadScore({ vadScore }) {
          if (!isCurrent() || !attempt.session || attempt.muted || attempt.mode !== 'listening') return;
          if (vadScore >= 0.6) hint('Speech detected', 6000);
        },
        onMessage({ role, source, message, event_id, response_id }) {
          const at = performance.now();
          if (!isCurrent() || typeof message !== 'string') return;
          const speaker = role ?? source;
          if (speaker === 'user' || !message.trim()) references?.reset();
          if (speaker === 'user' && (!/[\p{L}\p{N}]/u.test(message) || /^\s*\[(?:inaudible|unclear|silence|noise)\]\s*$/i.test(message))) {
            onTiming('unclear', at, event_id);
            if (!attempt.muted) hint(unclear);
            return;
          }
          if (!message.trim()) {
            if (speaker === 'agent' || speaker === 'ai') {
              onTiming('empty', at, response_id ?? event_id);
              hint('No text reply received. Try rephrasing or check the reference articles.');
            }
            return;
          }
          if (speaker === 'user') {
            onTiming('user', at, event_id);
            hint();
            references?.begin();
            onMessage('user', message);
          } else if (speaker === 'agent' || speaker === 'ai') {
            onTiming('reply', at, response_id ?? event_id);
            attempt.listen();
            if (references) onMessage('assistant', message, references.take());
            else onMessage('assistant', message);
          }
        },
        onDisconnect(details) {
          if (isCurrent()) end(details?.reason === 'error' ? explain(details) : '');
        },
        onError(_message, context) {
          if (isCurrent()) end(explain(context, _message));
        },
      });
      // startSession has no abort handle. Dispose any session that resolved after End.
      if (!isCurrent()) return close(session);
      clearTimeout(attempt.timeout);
      attempt.connecting = false;
      attempt.session = session;
      attempt.listen();
      publish(attempt.mode);
    } catch (error) {
      if (isCurrent()) {
        attempt.connecting = false;
        end(explain(error));
      } else if (attempt.connecting) {
        releaseComplete();
      }
    }
  }

  function toggleMute() {
    const attempt = current;
    if (!attempt?.session) return;
    try {
      attempt.session.setMicMuted(!attempt.muted);
      attempt.muted = !attempt.muted;
      if (current === attempt) {
        attempt.listen();
        publish(attempt.mode);
      }
    } catch {
      end('Could not change microphone mute. The session has been stopped.');
    }
  }

  function level() {
    if (!current?.session) return 0;
    if (current.mode === 'speaking') return current.session.getOutputVolume();
    return current.muted ? 0 : current.session.getInputVolume();
  }

  return { configured, start, end, toggleMute, level };
}
