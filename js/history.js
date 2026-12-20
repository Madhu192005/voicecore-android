import { LANGUAGE_NAMES } from './config.js';
import { getSource } from './sources.js';

export const HISTORY_KEY = 'voicecore.sessions.v1';
export const CONSENT_KEY = 'voicecore.saveHistory';
const MODES = { local: 'Local Demo', live: 'Live Voice' };
const LIMIT = 20;

// Drop credential-shaped content rather than persisting or exporting the line.
// Free text can still contain private information that no pattern can identify.
function cleanText(text) {
  if (/(?:\b(?:sk[-_]|gh[pousr]_|github_pat_|AIza|AKIA)[\w-]{8,}|\b[a-f\d]{32,}\b|\b(?:(?:xi[-_])?api[-_ ]?key|access[-_ ]?token|client[-_ ]?secret|password)["']?\s*[:=]|\bbearer\s+\S+|data:audio\/|-----BEGIN .*PRIVATE KEY)/i.test(text)) {
    return '[Sensitive content omitted]';
  }
  return text;
}

// Reconstruct an allowlisted copy on both write and read, including nested rows.
export function validateSession(value) {
  if (!value || typeof value.id !== 'string' || !/^[a-z0-9-]{1,64}$/i.test(value.id)
      || !Number.isSafeInteger(value.startedAt) || value.startedAt <= 0 || value.startedAt > 8640000000000000
      || !Number.isSafeInteger(value.duration) || value.duration < 0
      || typeof value.language !== 'string' || !Object.hasOwn(LANGUAGE_NAMES, value.language)
      || typeof value.mode !== 'string' || !Object.hasOwn(MODES, value.mode)
      || !Array.isArray(value.messages) || !value.messages.length || value.messages.length > 2000) return null;
  const { id, startedAt, duration, language, mode } = value;
  const messages = [];
  for (const row of value.messages) {
    if (!row || !['user', 'assistant'].includes(row.role) || typeof row.text !== 'string'
        || !row.text.trim() || row.text.length > 32000) return null;
    const ids = row.role === 'assistant' && Array.isArray(row.ids)
      ? [...new Set(row.ids.filter(id => getSource(id)))] : [];
    messages.push({ role: row.role, text: cleanText(row.text), ids });
  }
  return { id, startedAt, duration, language, mode, messages };
}

export function createHistoryStore(storage) {
  const device = () => storage ?? globalThis.localStorage;
  const enabled = () => device().getItem(CONSENT_KEY) === 'yes';
  function optIn(allow) {
    if (allow) device().setItem(CONSENT_KEY, 'yes');
    else device().removeItem(CONSENT_KEY);
  }
  function load() {
    const raw = device().getItem(HISTORY_KEY);
    if (raw === null) return { sessions: [], damaged: false };
    let rows;
    try { rows = JSON.parse(raw); } catch { rows = null; }
    if (!Array.isArray(rows)) return { sessions: [], damaged: true };
    const sessions = [];
    const seen = new Set();
    for (const row of rows) {
      const session = validateSession(row);
      if (session && !seen.has(session.id)) {
        seen.add(session.id);
        sessions.push(session);
        if (sessions.length === LIMIT) break;
      }
    }
    return { sessions, damaged: rows.length !== sessions.length };
  }
  function save(value) {
    if (!enabled()) return false;
    const session = validateSession(value);
    if (!session) throw new Error('Invalid session');
    const { sessions, damaged } = load();
    if (damaged) throw new Error('Unreadable history');
    const next = [session, ...sessions.filter(row => row.id !== session.id)].slice(0, LIMIT);
    device().setItem(HISTORY_KEY, JSON.stringify(next));
    return true;
  }
  function remove(id) {
    const { sessions, damaged } = load();
    if (damaged) throw new Error('Unreadable history');
    device().setItem(HISTORY_KEY, JSON.stringify(sessions.filter(item => item.id !== id)));
  }
  return { enabled, optIn, load, save, remove, clear: () => device().removeItem(HISTORY_KEY) };
}

export function sessionDetails(session) {
  const { startedAt, duration, mode, language } = session;
  const time = [Math.floor(duration / 60), duration % 60].map(n => String(n).padStart(2, '0')).join(':');
  return [new Date(startedAt).toLocaleString(), MODES[mode], LANGUAGE_NAMES[language], time].join(' · ');
}

export function transcriptText(value) {
  const session = validateSession(value);
  if (!session) throw new Error('Invalid session');
  const lines = ['Echo Base AI', sessionDetails(session), 'Duration in minutes and seconds · Language preference at start'];
  const live = session.mode === 'live';
  for (const { role, text, ids } of session.messages) {
    const label = role === 'user' ? 'You' : live ? 'Echo Base AI (Live)' : 'Echo Base AI (Sample)';
    lines.push('', label + ' — ' + text.replace(/\r?\n/g, '\n  '));
    if (ids.length) {
      lines.push(live ? 'Agent-suggested references (retrieval unverified)' : 'Related reading for this scripted sample');
      for (const id of ids) {
        const source = getSource(id);
        lines.push(source.title + ' — ' + source.url);
      }
    }
  }
  return lines.join('\n') + '\n';
}

export function downloadTranscript(session) {
  const file = new Blob(['\uFEFF', transcriptText(session)], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.download = 'echo-base-ai-' + new Date(session.startedAt).toISOString().replace(/[:.]/g, '-') + '.txt';
  link.href = url;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
