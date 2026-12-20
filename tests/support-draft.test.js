import { describe, expect, it } from 'vitest';
import { composeDraft, statements } from '../js/support-draft.js';

const user = text => statements({ role: 'user', text });

describe('support drafts', () => {
  it('has no selectable details from blanks or assistant advice', () => {
    expect(user('  ')).toEqual([]);
    expect(statements({ role: 'assistant', text: 'Try restarting your router too.' })).toEqual([]);
    expect(composeDraft([])).toBe('');
  });

  it.each([', sorry, ', '—sorry, '])('keeps the correction together for review (%s)', separator => {
    const correction = 'I restarted the router' + separator + 'the laptop.';
    const rows = user('My Wi-Fi keeps dropping. ' + correction + ' My phone stays connected.');
    expect(rows).toEqual([
      { wording: 'My Wi-Fi keeps dropping.', review: false },
      { wording: correction, review: true },
      { wording: 'My phone stays connected.', review: false },
    ]);
  });

  it('orders only confirmed sections and leaves out missing details', () => {
    expect(composeDraft([
      { section: 'Current result', text: 'It might still drop.' },
      { section: '', text: 'Should I restart?' },
      { section: 'Problem', text: 'Wi-Fi on my XPS 13 fails.' },
      { section: 'What I tried', text: ' ' },
    ])).toBe('Problem\nWi-Fi on my XPS 13 fails.\n\nCurrent result\nIt might still drop.');
  });

  it.each([
    'I haven’t reset it. Maybe error 0x80070005 on ThinkPad T14 Gen 2.',
    'Wi-Fi reset nahi kiya. Shayad 192.168.1.1 hai.',
    'मैंने रीसेट नहीं किया। शायद कोड 0x8024 है।',
    'என் Dell XPS 13 இணைக்கவில்லை. நான் ரீசெட் செய்யவில்லை.',
  ])('preserves uncertainty, negation and the original words in %s', text => {
    const rows = user(text).map(({ wording }) => ({ section: 'Problem', text: wording }));
    expect(composeDraft(rows).split('\n').slice(1).join(' ')).toBe(text);
  });
});
