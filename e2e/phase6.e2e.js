import { test, expect } from '@playwright/test';

test('small screen Hindi demo, script fonts, preference and honest fallback', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/assistant.html');
  await page.locator('#language').selectOption('hi');
  await page.reload();
  await expect(page.locator('#language')).toHaveValue('hi');
  await page.locator('.suggestion').first().click();
  await expect(page.locator('.assistant [lang="hi"]').last()).toContainText('नेटवर्क');
  await page.locator('#message-input').fill('What is my Wi-Fi password?');
  await page.locator('#send-button').click();
  await expect(page.locator('.assistant').last()).toContainText('पक्का जवाब');
  await expect(page.locator('.assistant').last().locator('.message-source')).toHaveCount(0);
  await page.locator('#message-input').fill('   ');
  await page.locator('#send-button').click();
  await expect(page.locator('#playback-message')).toContainText('Type a question');
  await page.locator('#language').selectOption('ta');
  await expect(page.locator('.suggestion').first()).toContainText('வைஃபை');
  expect(await page.evaluate(async () => {
    await document.fonts.ready;
    return ['Noto Sans Devanagari', 'Noto Sans Tamil'].every(name =>
      [...document.fonts].some(font => font.family.includes(name) && font.status === 'loaded'));
  })).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('simulated SDK speech events, three turns on one socket and a clean restart', async ({ page }) => {
  let socket, opens = 0;
  await page.routeWebSocket(/.*/, ws => {
    socket = ws;
    opens++;
    ws.onMessage(raw => {
      if (JSON.parse(raw).type !== 'conversation_initiation_client_data') return;
      ws.send(JSON.stringify({
        type: 'conversation_initiation_metadata',
        conversation_initiation_metadata_event: { conversation_id: 'conv_' + opens, agent_output_audio_format: 'pcm_16000' },
      }));
    });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/assistant.html');
  await page.locator('#live-mode').click();
  const start = page.locator('#session-button');
  test.skip(await start.isDisabled(), 'Build with a dummy public ID for simulated voice');
  const status = page.locator('#visual-label');
  const hint = page.locator('#voice-message');
  const send = (type, data) => socket.send(JSON.stringify({ type, ...data }));
  const speak = text => send('user_transcript', { user_transcription_event: { user_transcript: text } });
  await start.click();
  await expect(status).toHaveText('Listening', { timeout: 9000 });
  send('vad_score', { vad_score_event: { vad_score: 0.95 } });
  await expect(hint).toHaveText('Speech detected');
  speak('...');
  await expect(hint).toContainText('No clear');
  await expect(page.locator('.message')).toHaveCount(0);
  const turns = [['मेरा लैपटॉप धीमा है', 'क्या आप Windows इस्तेमाल करते हैं?'], ['Haan, Windows 11', 'Check the running apps.'], ['அடுத்து என்ன?', 'நினைவகப் பயன்பாட்டைப் பாருங்கள்.']];
  for (const [index, [question, reply]] of turns.entries()) {
    speak(question);
    send('agent_response', { agent_response_event: { agent_response: reply, event_id: index + 1 } });
    await expect(page.locator('.user .message-body').last()).toHaveText(question);
    await expect(page.locator('.assistant .message-body').last()).toHaveText(reply);
  }
  await expect(hint).toBeHidden();
  await expect(page.locator('.message')).toHaveCount(6);
  await expect(page.locator('.message-source')).toHaveCount(0);
  await expect(page.locator('.message-body[lang="ta"]')).toHaveCount(2);
  await expect(page.locator('.message-body[lang="hi"]')).toHaveCount(2);
  expect(opens).toBe(1);
  // Silent PCM exercises the playback pipeline without a real voice or TTS call.
  send('audio', { audio_event: { audio_base_64: Buffer.alloc(32000).toString('base64'), event_id: 4 } });
  await expect(status).toHaveText('Speaking');
  await expect(status).toHaveText('Listening');
  await start.click();
  await expect(start).toBeEnabled();
  await start.click();
  await expect(status).toHaveText('Listening');
  expect(opens).toBe(2);
  await expect(page.locator('.message')).toHaveCount(0);
  await start.click();
});
