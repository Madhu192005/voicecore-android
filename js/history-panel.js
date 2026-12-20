import { createHistoryStore, sessionDetails, transcriptText, downloadTranscript, HISTORY_KEY, CONSENT_KEY } from './history.js';

export function createHistoryPanel() {
  const store = createHistoryStore();
  const byId = id => document.getElementById(id);
  const checkbox = byId('save-history');
  const search = byId('history-search');
  const count = byId('history-count');
  const list = byId('history-list');
  const status = byId('history-status');
  const clear = byId('clear-history');
  let consentVersion = 0;
  let sessions = [];
  let damaged = false;

  function report(text) {
    status.hidden = !text;
    status.textContent = text;
  }

  async function download(session) {
    try {
      if (import.meta.env.MODE === 'android') {
        const { Share } = await import('@capacitor/share');
        await Share.share({ title: 'Echo Base AI transcript', text: transcriptText(session) });
      } else downloadTranscript(session);
    }
    catch { report('Unable to export this transcript. Check the session and browser download settings.'); }
  }

  function action(title, handle) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'button button-quiet';
    button.textContent = title;
    button.addEventListener('click', handle);
    return button;
  }

  function render() {
    const query = search.value.trim().normalize().toLowerCase();
    const matches = sessions.filter(session => !query || transcriptText(session).normalize().toLowerCase().includes(query));
    count.textContent = damaged ? 'Some history is unreadable. Download readable copies before clearing history to resume saving.'
      : !sessions.length ? 'No conversations saved on this device.'
      : !matches.length ? 'No matching conversations.' : matches.length + ' of ' + sessions.length + ' saved conversations';
    list.replaceChildren();
    for (const session of matches) {
      const details = document.createElement('details');
      const summary = document.createElement('summary');
      const first = session.messages.find(m => m.role === 'user') ?? session.messages[0];
      summary.textContent = sessionDetails(session) + ' · ' + first.text.slice(0, 90);
      const text = document.createElement('pre');
      text.tabIndex = 0;
      text.dir = 'auto';
      details.addEventListener('toggle', () => { text.textContent = details.open ? transcriptText(session) : ''; });
      const actions = document.createElement('div');
      actions.className = 'history-actions';
      const remove = action('Delete conversation', () => {
        try {
          store.remove(session.id);
          refresh();
          search.focus();
          count.textContent = 'Conversation deleted. ' + count.textContent;
        } catch { count.textContent = 'Could not delete this conversation. Check browser storage permissions.'; }
      });
      remove.disabled = damaged;
      actions.append(action(import.meta.env.MODE === 'android' ? 'Share saved transcript' : 'Download saved TXT', () => download(session)), remove);
      details.append(summary, actions, text);
      list.append(details);
    }
  }

  function refresh() {
    try {
      checkbox.checked = store.enabled();
      if (!checkbox.checked) consentVersion++;
      ({ sessions, damaged } = store.load());
      clear.disabled = !sessions.length && !damaged;
      render();
    } catch {
      checkbox.checked = false;
      consentVersion++;
      sessions = [];
      list.replaceChildren();
      clear.disabled = true;
      count.textContent = 'Device history is unavailable. Allow browser storage to use this feature.';
    }
  }

  checkbox.addEventListener('change', () => {
    if (!checkbox.checked) consentVersion++;
    try {
      store.optIn(checkbox.checked);
      report(checkbox.checked ? 'Saving enabled for sessions started from now on.' : 'Saving off. Existing copies remain in history.');
    } catch {
      checkbox.checked = false;
      consentVersion++;
      report('Could not update browser storage. Saving is off for this page. Check storage settings before reloading.');
    }
  });
  search.addEventListener('input', render);
  clear.addEventListener('click', () => {
    if (!confirm('Delete all saved Echo Base AI conversations from this browser? This cannot be undone.')) return;
    try {
      store.clear();
      search.value = '';
      refresh();
      search.focus();
      report('');
    } catch { count.textContent = 'Could not clear device history. Check browser storage permissions.'; }
  });
  window.addEventListener('storage', event => {
    if (event.key === null || (event.key === CONSENT_KEY && event.newValue !== 'yes')) consentVersion++;
    if ([null, HISTORY_KEY, CONSENT_KEY].includes(event.key)) refresh();
  });
  refresh();
  return {
    download,
    begin() {
      report('');
      return checkbox.checked ? consentVersion : null;
    },
    complete(session, consent) {
      if (consent !== consentVersion || !checkbox.checked) return;
      try {
        if (store.save(session)) {
          refresh();
          report('Conversation saved on this device.');
        }
      } catch {
        report('Conversation not saved. Check available storage and history for unreadable data. You can still download the transcript.');
      }
    },
  };
}
