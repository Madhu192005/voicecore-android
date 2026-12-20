import { test, expect } from '@playwright/test';

test('mode switch cancels sample replies and replaces local privacy information', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/assistant.html');
  await page.locator('.suggestion').first().click();
  await page.locator('#live-mode').click();
  await expect(page.locator('#live-notice')).toContainText('sends audio and conversation data to ElevenLabs');
  await expect(page.locator('.privacy-note')).toBeHidden();
  await expect(page.locator('#message-form')).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.waitForTimeout(500);
  await expect(page.locator('.message')).toHaveCount(0);
  if (await page.locator('#session-button').isDisabled()) {
    await expect(page.locator('#voice-message')).toContainText('VITE_ELEVENLABS_AGENT_ID');
  }
  await page.locator('#local-mode').click();
  await expect(page.locator('#session-button')).toHaveText('Start demo');
  await expect(page.locator('.privacy-note')).toBeVisible();
});

test('installed SDK with simulated provider, transcripts, mute and track cleanup', async ({ page }) => {
  let socket;
  await page.route(/^https?:\/\/(?!127\.0\.0\.1:4173\/)/, route => route.abort());
  await page.routeWebSocket(/.*/, ws => {
    socket = ws;
    ws.onMessage(data => {
      if (JSON.parse(data).type === 'conversation_initiation_client_data') {
        ws.send(JSON.stringify({
          type: 'conversation_initiation_metadata',
          conversation_initiation_metadata_event: {
            conversation_id: 'conv_test', agent_output_audio_format: 'pcm_16000',
          },
        }));
      }
    });
  });
  await page.goto('/assistant.html');
  await page.locator('#live-mode').click();
  const start = page.locator('#session-button');
  test.skip(await start.isDisabled(), 'Build with a dummy public ID for the SDK scenario');
  await page.evaluate(() => {
    const capture = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    window.tracks = [];
    window.contexts = [];
    window.AudioContext = class extends AudioContext {
      constructor(...args) {
        super(...args);
        window.contexts.push(this);
      }
    };
    navigator.mediaDevices.getUserMedia = async constraints => {
      const stream = await capture(constraints);
      window.tracks.push(...stream.getTracks());
      return stream;
    };
  });
  await start.click();
  await expect(page.locator('#visual-label')).toHaveText('Listening', { timeout: 9000 });
  const draft = page.locator('#draft-open');
  await expect(draft).toBeHidden();
  const report = 'My laptop disconnects. I haven’t reset it.';
  socket.send(JSON.stringify({ type: 'user_transcript', user_transcription_event: { user_transcript: report } }));
  socket.send(JSON.stringify({ type: 'agent_response', agent_response_event: { agent_response: '<img src=x>', event_id: 1 } }));
  await expect(page.locator('.user .message-body')).toHaveText(report);
  await expect(page.locator('.assistant .message-body')).toHaveText('<img src=x>');
  await expect(page.locator('#transcript img')).toHaveCount(0);
  const tracksBefore = await page.evaluate(() => window.tracks.length);
  await draft.click();
  await expect(page.locator('#draft-statements select')).toHaveCount(2);
  await page.locator('#draft-statements select').last().selectOption('Current result');
  await expect(page.locator('#draft-text')).toHaveValue('Current result\nI haven’t reset it.');
  await expect(page.locator('#draft-conversation img')).toHaveCount(0);
  await page.locator('#draft-close').click();
  expect(await page.evaluate(() => window.tracks.length)).toBe(tracksBefore);
  await page.getByRole('button', { name: 'Mute', exact: true }).click();
  await expect(page.locator('#visual-label')).toHaveText('Microphone muted');
  await page.getByRole('button', { name: 'Unmute' }).click();
  await page.getByRole('button', { name: 'End conversation' }).click();
  await expect(page.locator('#connection-status')).toHaveText('Session ended');
  const released = () => page.waitForFunction(() =>
    window.tracks.length && window.tracks.every(t => t.readyState === 'ended') &&
    window.contexts.length >= 2 && window.contexts.every(c => c.state === 'closed'));
  await released();

  await start.click();
  await expect(page.locator('#visual-label')).toHaveText('Listening');
  await expect(draft).toBeHidden();
  await expect(page.locator('#draft-text')).toHaveValue('');
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide')));
  await released();
  await expect(page.locator('#connection-status')).toHaveText('Session ended');
});
