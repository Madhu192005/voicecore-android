import { test, expect } from '@playwright/test';

test('page links, responsive widths, keyboard focus and reference visibility', async ({ page }) => {
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.type()); });
  page.on('pageerror', () => errors.push('page error'));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status()); });
  for (const path of ['/index.html', '/assistant.html']) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const anchors = await page.locator('a').evaluateAll(list => list.every(a =>
      a.hash ? !!document.getElementById(a.hash.slice(1)) :
        a.origin !== location.origin || ['/index.html', '/assistant.html'].includes(a.pathname)));
    expect(anchors).toBe(true);
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 820 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path + ' at ' + width).toBeLessThanOrEqual(width);
    }
    await page.keyboard.press('Tab');
    await expect(page.locator('.skip-link')).toBeFocused();
    await expect(page.locator('.skip-link')).toHaveCSS('outline-style', 'solid');
  }
  await expect(page.locator('#references')).toBeHidden();
  await page.locator('#local-mode').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#live-mode')).toBeFocused();
  await expect(page.locator('#live-mode')).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Enter');
  await expect(page.locator('#references a:visible')).toHaveCount(3);
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Space');
  await expect(page.locator('#local-notice')).toBeVisible();
  await page.locator('.suggestion').first().focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#message-input')).toBeFocused();
  await expect(page.locator('.message-source')).toBeVisible();
  expect(errors).toEqual([]);
});

test('live permission denial, failed handshake, cancel, disconnect and switching modes', async ({ page }) => {
  test.setTimeout(45000);
  const errors = [];
  page.on('pageerror', () => errors.push('page error'));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.type()); });
  let socket;
  let handshakes = 0;
  const accept = () => socket.send(JSON.stringify({
    type: 'conversation_initiation_metadata',
    conversation_initiation_metadata_event: { conversation_id: 'conv_test', agent_output_audio_format: 'pcm_16000' },
  }));
  await page.routeWebSocket(/.*/, ws => {
    socket = ws;
    ws.onMessage(data => {
      if (JSON.parse(data).type === 'conversation_initiation_client_data') handshakes++;
    });
  });
  await page.goto('/assistant.html');
  await page.locator('#live-mode').click();
  const start = page.locator('#session-button');
  test.skip(await start.isDisabled(), 'Requires a configured or dummy agent ID');
  await page.evaluate(() => {
    const capture = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    window.tracks = [];
    window.deny = true;
    navigator.mediaDevices.getUserMedia = async constraints => {
      if (window.deny) throw new DOMException('Denied', 'NotAllowedError');
      const stream = await capture(constraints);
      window.tracks.push(...stream.getTracks());
      return stream;
    };
  });
  const released = async () => {
    await page.waitForFunction(() => window.tracks.length && window.tracks.every(t => t.readyState === 'ended'));
    await expect(page.locator('#cleanup')).toBeHidden();
  };
  const connect = async n => {
    await start.click();
    await expect.poll(() => handshakes).toBe(n);
    await expect(start).toHaveText('Cancel');
  };
  await start.click();
  await expect(page.locator('#voice-message')).toContainText('denied');
  expect(handshakes).toBe(0);
  await page.evaluate(() => { window.deny = false; });
  await connect(1);
  await socket.close({ code: 4010 });
  await expect(page.locator('#voice-message')).toContainText('public agent ID');
  await released();

  await connect(2);
  await start.click();
  await expect(page.locator('#cleanup')).toBeVisible();
  await expect(start).toBeDisabled();
  accept();
  await released();
  await expect(page.locator('#connection-status')).toHaveText('Session ended');

  await connect(3);
  accept();
  await expect(page.locator('#visual-label')).toHaveText('Listening');
  await socket.close({ code: 4011 });
  await expect(page.locator('#connection-status')).toHaveText('Live Voice error');
  await released();

  await connect(4);
  accept();
  await expect(page.locator('#visual-label')).toHaveText('Listening');
  await page.locator('#local-mode').click();
  await released();
  await expect(start).toHaveText('Start demo');
  await expect(page.locator('#empty-state')).toBeVisible();
  expect(errors).toEqual([]);
});
