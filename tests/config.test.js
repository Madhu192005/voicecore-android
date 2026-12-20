import { describe, it, expect } from 'vitest';
import { hasAgentId } from '../js/config.js';
import { parseLanguage, readLanguage, saveLanguage } from '../js/storage.js';

describe('Public agent configuration', () => {
  it('recognizes an agent ID', () => expect(hasAgentId('agent_example123')).toBe(true));
  it('rejects blank values', () => expect(hasAgentId('')).toBe(false));
  it('rejects API key-like strings', () => expect(hasAgentId('sk_example123')).toBe(false));
});
describe('Language preference', () => {
  it('defaults to English', () => expect(parseLanguage(null)).toBe('en'));
  it('supports Tamil', () => expect(parseLanguage('ta')).toBe('ta'));
  it('supports Hinglish', () => expect(parseLanguage('hinglish')).toBe('hinglish'));
  it('saves and reads a valid preference', () => {
    const data = new Map();
    const storage = { setItem: (key, value) => data.set(key, value), getItem: key => data.get(key) };
    expect(saveLanguage('ta', storage)).toBe('ta');
    expect(readLanguage(storage)).toBe('ta');
  });
  it('recovers from storage errors', () => {
    const storage = { getItem: () => { throw new Error('Blocked'); }, setItem: () => { throw new Error('Blocked'); } };
    expect(readLanguage(storage)).toBe('en');
    expect(saveLanguage('ta', storage)).toBe('ta');
  });
});
