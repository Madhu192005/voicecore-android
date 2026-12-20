import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { preview } from 'vite';

for (const live of [false, true]) {
  test('Pages project path with ' + (live ? 'intercepted Live Voice' : 'no public IDs'), async ({ page }, info) => {
    test.setTimeout(45000);
    const outDir = info.outputPath('pages');
    const env = { ...process.env };
    for (const key of Object.keys(env)) if (key.startsWith('VITE_')) delete env[key];
    if (live) env.VITE_ELEVENLABS_AGENT_ID = 'agent_mock123';
    execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--mode', 'pages', '--outDir', outDir], { env });
    const server = await preview({
      mode: 'pages', build: { outDir }, preview: { host: '127.0.0.1', port: 4281, strictPort: true },
    });
    const root = 'http://127.0.0.1:4281/voice-core/';
    const failures = [];
    page.on('pageerror', () => failures.push('page error'));
    page.on('console', m => { if (m.type() === 'error') failures.push('console error'); });
    page.on('response', r => { if (r.status() >= 400) failures.push(r.status()); });
    page.on('requestfailed', r => { if (r.failure()?.errorText !== 'net::ERR_ABORTED') failures.push('failed request'); });
    try {
      await page.route('**/*', route => {
        if (route.request().url().startsWith(root)) return route.continue();
        failures.push('request outside project');
        return route.abort();
      });
      await page.routeWebSocket(/.*/, ws => {
        if (!live) failures.push('unexpected connection');
        ws.onMessage(raw => {
          if (JSON.parse(raw).type === 'conversation_initiation_client_data') {
            ws.send(JSON.stringify({ type: 'conversation_initiation_metadata',
              conversation_initiation_metadata_event: { conversation_id: 'conv_test', agent_output_audio_format: 'pcm_16000' } }));
          }
        });
      });
      const home = await page.goto(root);
      expect(home.headers()['content-security-policy']).toBeUndefined();
      await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute('content', /wss:\/\/api.elevenlabs.io/);
      await expect(page.locator('#hero-canvas')).toBeVisible();
      await page.getByRole('link', { name: 'Try the demo' }).click();
      await expect(page).toHaveURL(root + 'assistant.html');
      await page.reload();
      await page.evaluate(() => document.fonts.ready);
      const icon = await page.locator('link[rel=icon]').evaluate(link => link.href);
      expect(icon).toContain(root + 'assets/');
      expect((await page.request.get(icon)).ok()).toBe(true);
      await expect(page.locator('#voice-canvas')).toBeVisible();
      await page.locator('.suggestion').first().click();
      await expect(page.locator('.message-source')).toBeVisible();
      await page.locator('#live-mode').click();
      const start = page.locator('#session-button');
      if (live) {
        await page.evaluate(() => {
          const constraints = navigator.mediaDevices.getSupportedConstraints();
          delete constraints.sampleRate;
          navigator.mediaDevices.getSupportedConstraints = () => constraints;
          const add = Worklet.prototype.addModule;
          window.modules = [];
          Worklet.prototype.addModule = async function (url, ...args) {
            await add.call(this, url, ...args);
            window.modules.push(new URL(url, location.href).href);
          };
        });
        await start.click();
        await expect(page.locator('#visual-label')).toHaveText('Listening', { timeout: 10000 });
        const modules = await page.evaluate(() => window.modules);
        for (const name of ['rawAudioProcessor', 'audioConcatProcessor', 'libsamplerate.worklet']) {
          expect(modules.some(url => url.startsWith(root + 'assets/' + name + '-'))).toBe(true);
        }
        await start.click();
        await expect(page.locator('#connection-status')).toHaveText('Session ended');
      } else {
        await expect(start).toBeDisabled();
        await expect(page.locator('#voice-message')).toContainText('repository variable');
      }
      await page.getByRole('link', { name: 'Home', exact: true }).click();
      await expect(page).toHaveURL(root + 'index.html');
      expect(failures).toEqual([]);
    } finally {
      await server.close();
    }
  });
}
