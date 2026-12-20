import { LANGUAGES } from './config.js';

const LANGUAGE_KEY = 'voicecore.language';
export function parseLanguage(value) {
  return LANGUAGES.includes(value) ? value : 'en';
}
export function readLanguage(storage) {
  try { return parseLanguage((storage ?? globalThis.localStorage)?.getItem(LANGUAGE_KEY)); }
  catch { return 'en'; }
}
export function saveLanguage(value, storage) {
  const language = parseLanguage(value);
  try { (storage ?? globalThis.localStorage)?.setItem(LANGUAGE_KEY, language); }
  catch { /* Preferences remain usable when storage is unavailable. */ }
  return language;
}
