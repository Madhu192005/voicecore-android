const sections = ['Problem', 'What I tried', 'Current result'];

// Keep punctuation, model numbers and error codes intact. Never infer actions
// from a reply, or turn fragments of a correction into independent claims.
export function statements({ role, text }) {
  if (role !== 'user' || !text.trim()) return [];
  return text.trim().split(/(?<=[.!?।])\s+|\n+/u).filter(Boolean).map(wording => ({
    wording,
    review: /\b(?:sorry|correction|i meant|i mean|mera matlab)\b|मेरा मतलब|माफ़? कीजिए|மன்னிக்கவும்|அதாவது/iu.test(wording),
  }));
}

export function composeDraft(rows) {
  return sections.flatMap(section => {
    const lines = rows.filter(row => row.section === section && row.text.trim()).map(row => row.text);
    return lines.length ? [section + '\n' + lines.join('\n')] : [];
  }).join('\n\n');
}

async function shareText(text) {
  if (import.meta.env.MODE === 'android') {
    const { Share } = await import('@capacitor/share');
    return Share.share({ text });
  }
  return navigator.share({ text });
}

export function createSupportDraft(getMessages) {
  const byId = id => document.getElementById('draft-' + id);
  const dialog = document.getElementById('support-draft');
  const open = byId('open');
  const editor = byId('text');
  const status = byId('status');
  const list = byId('statements');
  const original = byId('conversation');
  const copy = byId('copy');
  const share = byId('share');
  const rows = [];
  let rendered = 0;
  let generated = '';
  let session = 0;

  function updateActions() {
    copy.disabled = share.disabled = !editor.value.trim();
    status.textContent = '';
  }

  function addStatement({ wording, review }) {
    const row = { text: review ? '' : wording, section: '' };
    rows.push(row);
    const item = document.createElement('div');
    item.className = 'draft-statement';
    const quote = document.createElement('p');
    quote.dir = 'auto';
    quote.textContent = wording;
    const select = document.createElement('select');
    select.setAttribute('aria-label', 'Section for “' + wording + '”');
    select.add(new Option('Leave out', ''));
    for (const section of sections) select.add(new Option(section, section));
    item.append(quote, select);

    function apply(text) {
      if (editor.value !== generated && editor.value.trim() &&
          !confirm('Replace your manual edits with the selected statements? Cancel to keep your edits.')) return false;
      row.section = select.value;
      row.text = text;
      editor.value = generated = composeDraft(rows);
      updateActions();
      return true;
    }

    if (review) {
      const label = document.createElement('label');
      label.textContent = /\bI restarted\b/i.test(wording)
        ? 'Which device did you restart? Write the confirmed step below.'
        : 'Check this correction. Write only the detail you want to include.';
      const input = document.createElement('textarea');
      input.rows = 2;
      input.dir = 'auto';
      input.autocomplete = 'off';
      input.spellcheck = false;
      select.disabled = true;
      input.addEventListener('input', () => {
        if (!row.section) {
          row.text = input.value;
          select.disabled = !row.text.trim();
        }
      });
      input.addEventListener('change', () => {
        if (row.section && !apply(input.value)) input.value = row.text;
        if (!input.value.trim()) row.section = select.value = '';
        select.disabled = !input.value.trim();
      });
      label.append(input);
      select.before(label);
    }
    select.addEventListener('change', () => {
      if (!apply(row.text)) select.value = row.section;
    });
    list.append(item);
  }

  // Only render the comparison while needed. New turns never regenerate edits.
  function refresh() {
    const messages = getMessages();
    for (; rendered < messages.length; rendered++) {
      const message = messages[rendered];
      const line = document.createElement('p');
      const speaker = document.createElement('strong');
      speaker.textContent = message.role === 'user' ? 'You' : 'Echo Base AI';
      const body = document.createElement('span');
      body.dir = 'auto';
      body.textContent = message.text;
      line.append(speaker, body);
      original.append(line);
      statements(message).forEach(addStatement);
    }
  }

  open.addEventListener('click', () => {
    refresh();
    updateActions();
    dialog.showModal();
  });
  byId('close').addEventListener('click', () => dialog.close());
  byId('edit').addEventListener('click', () => {
    editor.focus();
    editor.scrollIntoView({ block: 'center' });
  });
  editor.addEventListener('input', updateActions);
  copy.addEventListener('click', async () => {
    const current = session;
    try {
      await navigator.clipboard.writeText(editor.value);
      if (current === session) status.textContent = 'Copied.';
    } catch {
      if (current !== session) return;
      editor.focus();
      editor.select();
      status.textContent = 'Use the Copy command on the selected text.';
    }
  });
  share.addEventListener('click', async () => {
    const current = session;
    status.textContent = '';
    try { await shareText(editor.value); }
    catch (error) {
      if (current === session && error.name !== 'AbortError') status.textContent = 'Message not shared. Try Copy instead.';
    }
  });

  return {
    append(message) {
      if (message.role === 'user' && message.text.trim()) open.hidden = false;
      if (dialog.open) refresh();
    },
    clear() {
      session++;
      dialog.close();
      open.hidden = true;
      byId('original').open = false;
      rendered = rows.length = 0;
      list.replaceChildren();
      original.replaceChildren();
      editor.value = generated = '';
      updateActions();
    },
  };
}
