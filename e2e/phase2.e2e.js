import { expect, test } from '@playwright/test';

test('landing, mobile layout and navigation', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/index.html');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Talk to yourknowledge\.|Talk to your\s+knowledge\./);
  await page.waitForFunction(() => {
    const c = document.querySelector('#hero-canvas');
    const rect = c.getBoundingClientRect();
    return rect.height <= 350 && c.height <= 700 && c.width <= 1500;
  });
  await page.getByRole('link', { name: 'Try the demo' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Assistant workspace');
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.locator('#voice-canvas')).toBeVisible();
  await page.getByRole('link', { name: 'Home', exact: true }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('three-turn demo, language switching, persistence and reset', async ({ page }) => {
  const externalRequests = [];
  page.on('request', r => { if (!r.url().startsWith('http://127.0.0.1:4173')) externalRequests.push(r.url()); });
  await page.goto('/assistant.html');
  await page.getByRole('button', { name: 'Start demo' }).click();
  await page.getByRole('button', { name: 'How do I check Wi-Fi?' }).click();
  await expect(page.locator('#transcript')).toContainText('Sample guide · Wi-Fi');
  await page.getByRole('button', { name: 'What next?' }).click();
  await expect(page.locator('#transcript')).toContainText('network name and connection status');
  await page.getByLabel('Demo reply language').selectOption('ta');
  await page.getByRole('button', { name: 'அடுத்து என்ன?' }).click();
  await expect(page.locator('.message.assistant [lang="ta"]')).toContainText('அதிகாரப்பூர்வ');
  await page.getByRole('button', { name: 'End demo' }).click();
  await expect(page.locator('#connection-status')).toHaveText('Session ended');
  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  await expect(page.locator('#empty-state')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Demo reply language')).toHaveValue('ta');
  expect(externalRequests).toEqual([]);
});

test('escape markup and prevent late replies after reset', async ({ page }) => {
  await page.goto('/assistant.html');
  await page.getByLabel('Your question').fill('<img src=x onerror=alert(1)>');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.locator('#transcript')).toContainText('<img src=x onerror=alert(1)>');
  await expect(page.locator('#transcript img')).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  await page.waitForTimeout(550);
  await expect(page.locator('#empty-state')).toBeVisible();
  await expect(page.locator('.message')).toHaveCount(0);
});

test('microphone preview lifecycle and denial handling', async ({ page, context }) => {
  await context.grantPermissions(['microphone']);
  await page.goto('/assistant.html');
  await page.evaluate(() => {
    const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', { configurable: true, value: async (...args) => {
      const stream = await original(...args);
      window.__previewTracks = stream.getTracks();
      return stream;
    } });
  });
  await page.getByRole('button', { name: 'Start demo' }).click();
  await page.getByRole('button', { name: 'Test microphone' }).click();
  await expect(page.getByRole('button', { name: 'Stop mic preview' })).toBeVisible({ timeout: 7000 });
  await page.getByRole('button', { name: 'End demo' }).click();
  await expect(page.getByRole('button', { name: 'Test microphone' })).toBeDisabled();
  await page.waitForFunction(() => window.__previewTracks?.length > 0 && window.__previewTracks.every(t => t.readyState === 'ended'));
  await page.getByRole('button', { name: 'Start demo' }).click();
  await page.evaluate(() => {
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', { configurable: true, value: () => Promise.reject(new DOMException('Denied', 'NotAllowedError')) });
  });
  await page.getByRole('button', { name: 'Test microphone' }).click();
  await expect(page.locator('#voice-message')).toContainText('access was denied');
  await page.getByLabel('Your question').fill('Battery usage');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.locator('#transcript')).toContainText('Sample guide · Battery');
});
