import { test, expect } from '@playwright/test';

test('static pages enforce deployment headers and defer voice downloads until live start', async ({ page }) => {
  const errors = [];
  const scripts = [];
  page.on('pageerror', () => errors.push('page error'));
  page.on('console', entry => { if (entry.type() === 'error') errors.push('console error'); });
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.protocol.startsWith('http') && url.hostname !== '127.0.0.1') errors.push('external request');
    if (url.pathname.endsWith('.js')) scripts.push(url.pathname);
  });
  for (const path of ['/', '/index.html', '/assistant.html']) {
    const response = await page.goto(path);
    expect(response.status()).toBe(200);
    const headers = response.headers();
    expect(headers['permissions-policy']).toContain('microphone=(self)');
    expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(headers['content-security-policy']).toContain("connect-src 'self' wss://api.elevenlabs.io");
    expect(headers['content-security-policy']).not.toMatch(/'unsafe-(inline|eval)'/);
    expect(headers['x-content-type-options']).toBe('nosniff');
    await expect(page.getByRole('link', { name: 'VoiceCore AI home' })).toBeVisible();
  }
  await expect(page.getByRole('heading', { name: 'Wi-Fi', level: 3 })).toBeVisible();
  await page.locator('#live-mode').click();
  await expect(page.getByRole('heading', { name: 'Wi-Fi', level: 4 })).toBeVisible();
  expect(scripts.some(url => /\/(web-|.*Processor-|libsamplerate)/.test(url))).toBe(false);
  expect(errors).toEqual([]);
});

test('SDK audio worklets and resampling fallback run under CSP without a CDN', async ({ page }) => {
  const errors = [];
  page.on('pageerror', () => errors.push('page error'));
  page.on('console', entry => { if (entry.type() === 'error') errors.push('console error'); });
  await page.route(/^https?:\/\/(?!127\.0\.0\.1:4173\/)/, route => {
    errors.push('external HTTP');
    return route.abort();
  });
  await page.routeWebSocket(/.*/, ws => {
    ws.onMessage(data => {
      if (JSON.parse(data).type === 'conversation_initiation_client_data') {
        ws.send(JSON.stringify({
          type: 'conversation_initiation_metadata',
          conversation_initiation_metadata_event: { conversation_id: 'conv_test', agent_output_audio_format: 'pcm_16000' },
        }));
      }
    });
  });
  await page.goto('/assistant.html');
  await page.locator('#live-mode').click();
  const start = page.locator('#session-button');
  test.skip(await start.isDisabled(), 'Build with a dummy public agent ID for the intercepted SDK scenario');
  await page.evaluate(() => {
    // AudioWorklet requests can bypass Playwright's page response events.
    const addModule = Worklet.prototype.addModule;
    window.loadedModules = [];
    Worklet.prototype.addModule = async function (url, ...args) {
      await addModule.call(this, url, ...args);
      const asset = new URL(url, location.href);
      window.loadedModules.push(asset.origin === location.origin ? asset.pathname : 'external');
    };
    const devices = navigator.mediaDevices;
    const constraints = devices.getSupportedConstraints();
    delete constraints.sampleRate;
    devices.getSupportedConstraints = () => constraints;
  });
  await start.click();
  await expect(page.locator('#visual-label')).toHaveText('Listening', { timeout: 10000 });
  await start.click();
  await expect(page.locator('#connection-status')).toHaveText('Session ended');
  const worklets = await page.evaluate(() => window.loadedModules);
  expect(worklets).not.toContain('external');
  for (const name of ['libsamplerate.worklet', 'audioConcatProcessor', 'rawAudioProcessor']) {
    expect(worklets.some(path => path.startsWith('/assets/' + name + '-'))).toBe(true);
  }
  expect(errors).toEqual([]);
});

test('canvas placeholders fit a 320px screen before styles and scripts initialize', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.route('**/*.css', route => route.fulfill({ contentType: 'text/css', body: '' }));
  await page.route('**/*.js', route => route.fulfill({ contentType: 'text/javascript', body: '' }));
  for (const path of ['/index.html', '/assistant.html']) {
    await page.goto(path);
    await expect(page.locator('canvas')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }
});
