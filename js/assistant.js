import '@fontsource/noto-sans-devanagari/devanagari-400.css';
import '@fontsource-variable/manrope';
import '@fontsource/noto-sans-tamil/tamil-400.css';
import { createLibrary, displayAgentText, renderReferences } from './library.js';
import { VOICES, validVoiceId } from './config.js';
import { createHistoryPanel } from './history-panel.js';
import { createSupportDraft } from './support-draft.js';
import { createSessionMetrics } from './metrics.js';
import { createLiveAgent, setupMessage } from './voice.js';
import { readLanguage, saveLanguage } from './storage.js';
import { createVisualizer, MicrophonePreview } from './visualizer.js';
import { demoWelcome, demoPrompts, demoReply, initialContext } from './demo.js';

const $ = id => document.getElementById(id);
const language = $('language');
const preset = $('live-voice');
const liveLanguage = $('live-language');
const historyPanel = createHistoryPanel();
for (const option of preset.options) {
  if (option.value !== 'default') option.disabled = !validVoiceId(VOICES[option.value]);
}
preset.value = 'default';
liveLanguage.value = 'auto';
const transcript = $('transcript');
const emptyState = $('empty-state');
const sessionButton = $('session-button');
const micButton = $('mic-button');
const input = $('message-input');
const send = $('send-button');
const clear = $('clear-button');
const repeat = $('repeat-button');
const suggestions = $('suggestions');
const timer = $('timer');
const connection = $('connection-status');
const visualArea = $('visual-area');
const visualLabel = $('visual-label');
const micHelp = $('mic-help');
const voiceMessage = $('voice-message');
const playbackMessage = $('playback-message');

let active = false;
let thinking = false;
let micState = 'off';
let messages = [];
const supportDraft = createSupportDraft(() => messages);
let context = initialContext();
let metrics = null;
let sessionInfo = null;
let completedLive = null;
let sessionConsent = null;
let discarded = false;

function snapshot() {
  const duration = metrics?.duration() ?? 0;
  return { duration, ...sessionInfo, messages: messages.slice() };
}

function finishSession(completed) {
  if (!sessionInfo || sessionInfo.duration !== undefined) return;
  metrics.finish(discarded || (live && !completed));
  sessionInfo.duration = metrics.duration();
  renderPerformance();
  clearInterval(timerHandle);
  updateTimer();
  if (!completed || discarded || !messages.some(row => row.role === 'user')) return;
  if (sessionConsent === null) return;
  if (live && cleanup === 'pending') completedLive = { session: snapshot(), consent: sessionConsent };
  else historyPanel.complete(snapshot(), sessionConsent);
}
let timerHandle = null;
let replyHandle = null;
let generation = 0;
let micGeneration = 0;
let speechGeneration = 0;
const mic = new MicrophonePreview();

let live = false;
let phase = 'idle';
let cleanup = 'done';
const library = createLibrary(question => {
  if (live || thinking) return;
  submit(question);
  transcript.focus();
});
const liveAgent = createLiveAgent({
  enableSourceSuggestions: true,
  onTiming(kind, at, id) {
    if (!live || !active || !metrics) return;
    metrics.record(kind, at, id);
    if (kind !== 'part' && kind !== 'listening') renderPerformance();
  },
  onHint(text) {
    if (live) setVoiceMessage(text);
  },
  onCleanup(status) {
    cleanup = status;
    if (status === 'failed' && live) {
      metrics = null;
      renderPerformance();
    }
    if (status !== 'pending' && completedLive) {
      if (status === 'done') historyPanel.complete(completedLive.session, completedLive.consent);
      completedLive = null;
    }
    const notice = $('cleanup');
    notice.hidden = status === 'done';
    notice.textContent = status === 'pending'
      ? 'Closing Live Voice. The microphone may still be in use. Reload this page if it stays on.'
      : status === 'failed' ? 'Could not confirm microphone release. Reload this page before restarting Live Voice.' : '';
    updateUI();
  },
  onState(state) {
    if (!live) return;
    phase = state.phase;
    const connected = ['connected', 'listening', 'speaking'].includes(phase);
    if (connected && !active) startTimer();
    if (!connected && active) finishSession(phase === 'ended');
    active = connected;
    if (!active) clearInterval(timerHandle);
    micState = state.muted ? 'muted' : 'off';
    setVoiceMessage(state.error);
    updateUI();
  },
  onMessage(role, text, references) {
    appendMessage(role, role === 'assistant' ? displayAgentText(text) : text, null, null, references);
    updateUI();
  },
});

const localOnly = document.querySelectorAll('.language-control, #local-notice, .panel-divider, .topic-section, .composer-area, .privacy-note');
const localHint = emptyState.querySelector('p').textContent;
function selectMode(useLive) {
  if (useLive === live) return;
  clearSession();
  live = useLive;
  renderPerformance();
  for (const element of localOnly) element.hidden = live;
  $('live-preferences').hidden = !live;
  $('live-notice').hidden = !live;
  refreshLibrary();
  $('local-mode').setAttribute('aria-pressed', String(!live));
  $('live-mode').setAttribute('aria-pressed', String(live));
  $('mode-label').textContent = live ? 'Live Voice' : 'Local Demo';
  emptyState.querySelector('p').textContent = live ? 'Start Live Voice and speak to see your conversation here.' : localHint;
  setVoiceMessage(live && !liveAgent.configured ? setupMessage : '');
  updateUI();
}

language.value = readLanguage();
const visualState = () => live ? phase : thinking ? 'processing' : micState === 'on' ? 'preview' : active ? 'ready' : 'idle';
const dispose = createVisualizer($('voice-canvas'), { getState: visualState, getLevel: () => live ? liveAgent.level() : mic.level() });

function setVoiceMessage(text = '') {
  voiceMessage.textContent = text;
  voiceMessage.hidden = !text;
}
function setPlaybackMessage(text = '') {
  playbackMessage.textContent = text;
  playbackMessage.hidden = !text;
}
function refreshLibrary() {
  const lang = live ? liveLanguage.value : language.value;
  library.update(live, lang === 'auto' ? 'en' : lang);
}

function renderPerformance() {
  const result = metrics?.summary();
  $('metric-mode').textContent = live ? 'Live Voice' : 'Local Demo';
  $('metric-turns').textContent = result?.turns ?? 0;
  $('metric-duration').textContent = timer.textContent;
  $('latencies').hidden = !live;
  $('metric-note').textContent = live
    ? 'From final transcript to the first text or speaking signal. Excludes speech recognition and device playback.'
    : 'AI latency unavailable. Local Demo uses scripted replies.';
  for (const channel of ['text', 'speech']) {
    const stats = result?.[channel];
    $(channel + '-count').textContent = stats?.count ?? 0;
    for (const name of ['latest', 'average', 'median']) {
      const ms = stats?.[name];
      $(channel + '-' + name).textContent = ms == null ? 'Unavailable' : ms < 1 ? '<1 ms' : Math.round(ms) + ' ms';
    }
  }
}

function updateTimer() {
  if (!active) return;
  const seconds = metrics.duration();
  timer.textContent = [Math.floor(seconds/60), seconds%60].map(n => String(n).padStart(2,'0')).join(':');
  $('metric-duration').textContent = timer.textContent;
}
function updateLiveUI() {
  const pending = phase === 'permission' || phase === 'connecting';
  const muted = micState === 'muted';
  const labels = {
    idle: liveAgent.configured ? 'Ready to start' : 'Setup required',
    permission: 'Waiting for microphone permission',
    connecting: 'Connecting...',
    connected: 'Connected',
    listening: muted ? 'Microphone muted' : 'Listening',
    speaking: 'Speaking',
    ended: 'Session ended',
    error: 'Live Voice error',
  };
  visualLabel.setAttribute('aria-live', active ? 'polite' : 'off');
  if (visualLabel.textContent !== labels[phase]) visualLabel.textContent = labels[phase];
  connection.textContent = cleanup === 'pending' ? 'Closing Live Voice' : active ? 'Connected to ElevenLabs' : labels[phase];
  sessionButton.disabled = !liveAgent.configured || cleanup !== 'done';
  sessionButton.textContent = pending ? 'Cancel' : active ? 'End conversation' : 'Start Live Voice';
  sessionButton.classList.toggle('button-outline', active || pending);
  sessionButton.classList.toggle('button-primary', !active && !pending);
  micButton.disabled = !active || phase === 'connected';
  micButton.textContent = muted ? 'Unmute' : 'Mute';
  micHelp.textContent = active
    ? (muted ? 'Your microphone is muted.' : 'Microphone on. Speak naturally and pause for a reply.')
    : phase === 'ended' ? 'Session ended. Starting again opens a new conversation.' : 'Live Voice requires microphone access.';
  clear.disabled = !messages.length && !active && !pending && phase !== 'error';
}

function updateUI() {
  const state = visualState();
  preset.disabled = liveLanguage.disabled = active || phase === 'permission' || phase === 'connecting' || cleanup !== 'done';
  $('export-current').disabled = !sessionInfo || !messages.length;
  visualArea.dataset.state = state;
  $('message-count').textContent = messages.length ? messages.length + (messages.length === 1 ? ' message' : ' messages') : 'No messages yet';
  if (live) return updateLiveUI();
  sessionButton.disabled = false;
  visualLabel.setAttribute('aria-live', 'off');
  visualLabel.textContent = thinking ? 'Preparing sample reply…' : micState === 'on' ? 'Local mic preview' : active ? 'Demo ready' : 'Standby';
  connection.textContent = micState === 'pending' ? 'Waiting for microphone permission' : micState === 'on' ? 'Microphone preview active' : thinking ? 'Preparing built-in reply' : active ? 'Local session active' : messages.length ? 'Session ended' : 'Ready to start';
  sessionButton.textContent = active ? 'End demo' : 'Start demo';
  sessionButton.classList.toggle('button-outline', active);
  sessionButton.classList.toggle('button-primary', !active);
  micButton.disabled = !active || micState === 'pending';
  micButton.textContent = micState === 'pending' ? 'Requesting access…' : micState === 'on' ? 'Stop mic preview' : 'Test microphone';
  micHelp.textContent = micState === 'on' ? 'Audio level preview only. Your speech is not transcribed.' : active ? 'Optional: test how the visualization responds to your microphone.' : 'Start a demo session to preview microphone audio.';
  clear.disabled = !messages.length && !active;
  send.disabled = thinking;
  repeat.disabled = !messages.some(m => m.role === 'assistant') || thinking;
  input.setAttribute('aria-busy', String(thinking));
  library.setBusy(thinking);
  for (const button of suggestions.querySelectorAll('button')) button.disabled = thinking;
}
function renderSuggestions() {
  suggestions.replaceChildren();
  for (const question of demoPrompts(language.value, context)) {
    const button = document.createElement('button');
    button.className = 'suggestion';
    button.type = 'button';
    button.lang = language.value === 'hinglish' ? 'hi-Latn' : language.value;
    button.textContent = question;
    button.addEventListener('click', () => submit(question));
    suggestions.append(button);
  }
}
function appendMessage(role, text, source = null, lang = language.value, references = null) {
  emptyState.remove();
  const ids = references?.ids ?? (source && context.topic ? [context.topic] : []);
  const message = { role, text, source, lang, ids };
  messages.push(message);
  supportDraft.append(message);
  const item = document.createElement('article');
  item.className = 'message ' + role;
  const label = document.createElement('p');
  label.className = 'message-meta';
  label.textContent = role === 'user' ? 'You' : live ? 'Echo Base AI (Live)' : 'Echo Base AI · Sample';
  const body = document.createElement('p');
  body.className = 'message-body';
  body.textContent = text;
  body.dir = 'auto';
  if (!live && role === 'assistant') body.lang = lang === 'hinglish' ? 'hi-Latn' : lang;
  else if (/\p{Script=Tamil}/u.test(text)) body.lang = 'ta';
  else if (/\p{Script=Devanagari}/u.test(text)) body.lang = 'hi';
  item.append(label, body);
  if (source) {
    const ref = document.createElement('p');
    ref.className = 'message-source';
    ref.textContent = source;
    item.append(ref);
  }
  if (references) renderReferences(item, references);
  transcript.append(item);
  transcript.scrollTop = transcript.scrollHeight;
}
function startTimer() {
  metrics = createSessionMetrics({ live });
  const startedAt = Date.now();
  sessionInfo = {
    id: globalThis.crypto?.randomUUID?.() ?? startedAt + '-' + Math.random().toString(36).slice(2),
    startedAt, mode: live ? 'live' : 'local',
    language: live ? liveLanguage.value : language.value,
  };
  timer.textContent = '00:00';
  renderPerformance();
  clearInterval(timerHandle);
  timerHandle = setInterval(updateTimer, 1000);
}
function resetTranscript() {
  messages = [];
  transcript.replaceChildren(emptyState);
  supportDraft.clear();
}
function startSession() {
  if (active) return;
  if (messages.length) resetTranscript();
  context = initialContext();
  discarded = false;
  sessionConsent = historyPanel.begin();
  active = true;
  startTimer();
  setVoiceMessage();
  setPlaybackMessage();
  appendMessage('assistant', demoWelcome(language.value));
  renderSuggestions();
  updateUI();
}
function cancelSpeech() {
  speechGeneration++;
  try { globalThis.speechSynthesis?.cancel(); } catch { /* Optional browser feature. */ }
}
async function stopMicrophone() {
  micGeneration++;
  micState = 'off';
  updateUI();
  await mic.stop();
}
function endSession(discard = false) {
  discarded = discard;
  if (live) { void liveAgent.end(); return; }
  if (active) finishSession(!thinking);
  generation++;
  clearTimeout(replyHandle);
  thinking = false;
  active = false;
  clearInterval(timerHandle);
  timerHandle = null;
  cancelSpeech();
  void stopMicrophone();
  context = initialContext();
  renderSuggestions();
  updateUI();
}
function clearSession() {
  endSession(true);
  sessionInfo = null;
  metrics = null;
  phase = 'idle';
  resetTranscript();
  context = initialContext();
  timer.textContent = '00:00';
  renderPerformance();
  input.value = '';
  setVoiceMessage();
  setPlaybackMessage();
  renderSuggestions();
  updateUI();
}
function submit(question) {
  const text = String(question).trim().slice(0, 500);
  if (live || thinking) return;
  if (!text) {
    setPlaybackMessage('Type a question or choose a suggestion.');
    input.focus();
    return;
  }
  if (document.activeElement.matches(':focus-visible') && (suggestions.contains(document.activeElement) || document.activeElement === send)) input.focus();
  if (!active) startSession();
  cancelSpeech();
  setPlaybackMessage();
  metrics.record('user');
  appendMessage('user', text);
  input.value = '';
  thinking = true;
  const t = ++generation;
  const chosenLanguage = language.value;
  updateUI();
  replyHandle = setTimeout(() => {
    if (!active || t !== generation) return;
    const answer = demoReply(text, chosenLanguage, context);
    context = answer.context;
    metrics.record('reply');
    renderPerformance();
    appendMessage('assistant', answer.text, answer.source, chosenLanguage);
    thinking = false;
    replyHandle = null;
    renderSuggestions();
    updateUI();
  }, 380);
}
async function toggleMicrophone() {
  if (!active || micState === 'pending') return;
  if (micState === 'on') {
    setVoiceMessage();
    await stopMicrophone();
    return;
  }
  setVoiceMessage();
  const attempt = ++micGeneration;
  micState = 'pending';
  updateUI();
  try {
    const connected = await mic.start();
    if (attempt !== micGeneration) return;
    if (!active || !connected) { await stopMicrophone(); return; }
    micState = 'on';
  } catch (error) {
    if (attempt !== micGeneration) return;
    micState = 'off';
    const note = error?.name === 'NotAllowedError'
      ? 'Microphone access was denied. You can continue typing questions.'
      : 'Microphone preview could not start. Check your browser and microphone permissions, or continue typing.';
    setVoiceMessage(note);
  }
  updateUI();
}
function readLastReply() {
  const last = messages.findLast(m => m.role === 'assistant');
  if (!last || thinking) return;
  cancelSpeech();
  const token = speechGeneration;
  const speech = globalThis.speechSynthesis;
  if (!speech || typeof SpeechSynthesisUtterance !== 'function') {
    setPlaybackMessage('This browser does not support speech playback.');
    return;
  }
  const lang = last.lang === 'hinglish' ? 'hi' : last.lang;
  const voices = speech.getVoices().filter(v => v.localService && v.lang.toLowerCase().startsWith(lang));
  const voice = voices.find(v => v.lang.toLowerCase().includes('in')) || voices[0];
  if (!voice) {
    setPlaybackMessage('No matching local voice is available yet. Read the sample reply in the transcript.');
    return;
  }
  const utterance = new SpeechSynthesisUtterance(last.text);
  utterance.voice = voice;
  utterance.lang = voice.lang;
  utterance.onend = () => { if (token === speechGeneration) setPlaybackMessage('Playback finished.'); };
  utterance.onerror = () => { if (token === speechGeneration) setPlaybackMessage('Local speech playback was unavailable.'); };
  try { speech.speak(utterance); setPlaybackMessage('Reading sample reply using a local browser voice…'); }
  catch { setPlaybackMessage('Local speech playback was unavailable.'); }
}
$('export-current').addEventListener('click', () => historyPanel.download(snapshot()));
liveLanguage.addEventListener('change', refreshLibrary);
language.addEventListener('change', () => {
  saveLanguage(language.value);
  library.update(live, language.value);
  cancelSpeech();
  setPlaybackMessage();
  renderSuggestions();
  updateUI();
});
$('local-mode').addEventListener('click', () => selectMode(false));
$('live-mode').addEventListener('click', () => selectMode(true));
sessionButton.addEventListener('click', () => {
  if (!live) return active ? endSession() : startSession();
  if (active || phase === 'permission' || phase === 'connecting') return endSession();
  clearSession();
  discarded = false;
  sessionConsent = historyPanel.begin();
  void liveAgent.start({ voice: preset.value, language: liveLanguage.value });
});
micButton.addEventListener('click', () => live ? liveAgent.toggleMute() : void toggleMicrophone());
clear.addEventListener('click', clearSession);
repeat.addEventListener('click', readLastReply);
$('message-form').addEventListener('submit', event => { event.preventDefault(); submit(input.value); });
addEventListener('pagehide', () => {
  endSession(true);
  dispose();
}, { once: true });
library.update(live, language.value);
renderPerformance();
renderSuggestions();
updateUI();
addEventListener('pageshow', event => { if (event.persisted) location.reload(); });

if (import.meta.env.MODE === 'android') {
  void import('./android.js').then(({ installAndroidControls }) => {
    installAndroidControls(() => {
      if (live && (active || phase === 'connecting')) endSession(true);
      else if (!live && micState === 'on') void stopMicrophone();
    }, () => !active && cleanup === 'done' && !['permission', 'connecting'].includes(phase));
  });
}
