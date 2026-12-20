import { describe, expect, it } from 'vitest';
import { demoReply, demoPrompts, demoWelcome, initialContext } from '../js/demo.js';

describe('Deterministic local sample conversations', () => {
  for (const lang of ['en', 'ta', 'hinglish']) {
    it('maintains three turns for '+lang, () => {
      const first = demoReply(demoPrompts(lang, initialContext())[0], lang);
      expect(first.source).toBe('Sample guide · Wi-Fi');
      const next = demoPrompts(lang, first.context).at(-1);
      const second = demoReply(next, lang, first.context);
      const third = demoReply(next, lang, second.context);
      expect(second.context.step).toBe(1);
      expect(third.context.step).toBe(2);
      expect(new Set([first.text, second.text, third.text]).size).toBe(3);
      const exhausted = demoReply(next, lang, third.context);
      expect(exhausted.context.topic).toBeNull();
      expect(exhausted.source).toBeNull();
    });
    it('covers all three sample topics in '+lang, () => {
      for (const [index, label] of ['Wi-Fi','Battery','Performance'].entries()) {
        expect(demoReply(demoPrompts(lang, initialContext())[index], lang).source).toBe('Sample guide · '+label);
      }
      expect(demoWelcome(lang)).toBeTruthy();
    });
  }
  it('does not attribute unsupported questions to a source', () => {
    const r = demoReply('What is my current bank balance?', 'en', { topic: 'wifi', step: 1 });
    expect(r.source).toBeNull();
    expect(r.context.topic).toBeNull();
  });
  it('recognizes copy-pasted nonbreaking Wi-Fi hyphen', () => {
    expect(demoReply('Wi‑Fi issue', 'en').source).toBe('Sample guide · Wi-Fi');
  });
  it('escalates physical hazards rather than matching battery usage', () => {
    expect(demoReply('My battery is smoking', 'en').source).toBeNull();
    expect(demoReply('My battery is smoking', 'en').text).toContain('qualified support');
  });
  it('switches topics and resets the follow-up step', () => {
    const r = demoReply('Battery usage', 'en', { topic: 'wifi', step: 2 });
    expect(r.context).toEqual({ topic: 'battery', step: 0 });
  });
});
