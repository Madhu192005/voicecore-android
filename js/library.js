import { DEMO_TOPICS } from './demo.js';
import { SOURCES, getSource } from './sources.js';

const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[\s\p{Pd}]+/gu, '');
const entries = SOURCES.map(source => {
  const { prompt } = DEMO_TOPICS.find(topic => topic.id === source.id);
  const terms = [source.category, source.title, source.keywords, ...Object.values(prompt)];
  return { source, prompt, terms: terms.map(normalize) };
});

export function searchLibrary(query) {
  const term = normalize(query);
  return entries.filter(entry => entry.terms.some(value => value.includes(term)));
}

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function articleLink(source) {
  const link = element('a', source.title);
  link.href = source.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

// Keep the transcript as text and omit URL tokens from model-generated replies.
// Only articleLink can create navigation, using a local registry entry.
export function displayAgentText(text) {
  return text.replace(/(?:[a-z][a-z0-9+.-]{0,25}:\/\/|www\.|javascript:|data:|mailto:|\/\/)[^\s<>"'\]]+/giu, '[link omitted]');
}

export function renderReferences(item, { ids, rejected }) {
  const sources = ids.map(getSource).filter(Boolean);
  const block = document.createElement('div');
  block.className = 'reply-references';
  if (sources.length) {
    block.append(element('strong', 'Agent-suggested references'));
    for (const source of sources) block.append(articleLink(source));
  }
  if (rejected || ids.length !== sources.length) {
    block.append(element('p', 'Unrecognized reference omitted.'));
  } else if (!sources.length) {
    block.append(element('p', 'No reference suggested.'));
  }
  item.append(block);
}

export function createLibrary(onTry) {
  const search = document.getElementById('topic-search');
  const configured = document.getElementById('references');
  const other = document.getElementById('library-other');
  const count = document.getElementById('topic-count');
  let live, language;
  let busy = false;

  function card({ source, prompt }) {
    const item = document.createElement('article');
    const question = element('p', prompt[language]);
    question.lang = language === 'hinglish' ? 'hi-Latn' : language;
    question.dir = 'auto';
    item.append(element(live ? 'h4' : 'h3', source.category), articleLink(source), question);
    if (!live) {
      const button = element('button', 'Try sample');
      button.type = 'button';
      button.disabled = busy;
      button.className = 'inline-button';
      button.setAttribute('aria-label', 'Try sample for ' + source.category);
      button.addEventListener('click', () => onTry(prompt[language]));
      item.append(button);
    }
    return item;
  }

  function render() {
    const results = searchLibrary(search.value);
    const confirmed = live ? results.filter(entry => entry.source.configured) : [];
    const remaining = live ? results.filter(entry => !entry.source.configured) : results;
    for (const [group, matches] of [[configured, confirmed], [other, remaining]]) {
      group.hidden = matches.length === 0;
      group.querySelector('.source-grid').replaceChildren(...matches.map(card));
    }
    count.textContent = results.length
      ? results.length + (results.length === 1 ? ' topic' : ' topics') + ' · Microsoft Support'
      : 'No matching topics. Try another term or clear the search.';
  }

  search.addEventListener('input', render);
  function update(isLive, lang) {
    live = isLive;
    language = lang;
    search.value = '';
    other.querySelector('h3').hidden = !live;
    document.getElementById('library-hint').textContent = live
      ? 'Try asking these questions aloud. Agent suggestions do not confirm retrieval.'
      : 'Try a scripted sample or open the original article. Local Demo does not retrieve documents.';
    render();
  }
  function setBusy(value) {
    busy = value;
    for (const button of other.querySelectorAll('button')) button.disabled = busy;
  }
  return { update, setBusy };
}
