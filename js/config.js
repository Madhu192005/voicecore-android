function androidAgentId() {
  if (import.meta.env?.MODE !== 'android') return '';
  try {
    const value = localStorage.getItem('voicecore.android.agent') || '';
    return /^agent_[a-zA-Z0-9]{1,120}$/.test(value) ? value : '';
  } catch { return ''; }
}
export const AGENT_ID = androidAgentId() || String(import.meta.env?.VITE_ELEVENLABS_AGENT_ID ?? '').trim();
export const LANGUAGES = Object.freeze(['en', 'hi', 'ta', 'hinglish']);
export const hasAgentId = (value = AGENT_ID) => /^agent_[a-zA-Z0-9]+$/.test(value);

export const LANGUAGE_NAMES = Object.freeze({
  auto: 'Auto', en: 'English', hi: 'Hindi', hinglish: 'Hinglish', ta: 'Tamil',
});
export const validVoiceId = id => typeof id === 'string' && /^[a-zA-Z0-9]{20}$/.test(id);
export const VOICES = Object.freeze({
  male: import.meta.env?.VITE_ELEVENLABS_INDIAN_MALE_VOICE_ID,
  female: import.meta.env?.VITE_ELEVENLABS_INDIAN_FEMALE_VOICE_ID,
});

// Build fresh options from a closed set of UI choices. No stored session data enters the SDK.
export function sessionOptions(preferences, voices = VOICES) {
  const { voice = 'default', language = 'auto' } = preferences ?? {};
  const options = {};
  const overrides = {};
  if (voice !== 'default') {
    if (!['male', 'female'].includes(voice) || !validVoiceId(voices[voice])) {
      throw new Error('This voice is unavailable. Choose Agent Default.');
    }
    overrides.tts = { voiceId: voices[voice] };
  }
  if (!['auto', ...LANGUAGES].includes(language)) throw new Error('Choose an available language.');
  if (['en', 'hi', 'ta'].includes(language)) overrides.agent = { language };
  if (Object.keys(overrides).length) options.overrides = overrides;
  // Supply the variable for every workspace call so the agent can safely use it in its prompt.
  if (preferences) {
    options.dynamicVariables = {
      voicecore_language: language === 'hinglish' ? 'Hinglish (mixed Hindi and English)' : LANGUAGE_NAMES[language],
    };
  }
  return options;
}
