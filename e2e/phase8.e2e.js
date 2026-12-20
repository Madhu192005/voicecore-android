import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { HISTORY_KEY } from '../js/history.js';

const saved = page => page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? '[]'), HISTORY_KEY);
async function demoTurn(page) {
  await page.locator('#message-input').fill('Bluetooth');
  await page.locator('#send-button').click();
  await expect(page.locator('.message-source')).toHaveText('Sample guide · Bluetooth');
}
async function download(page, button) {
  const pending = page.waitForEvent('download');
  await button.click();
  const file = await pending;
  expect(file.suggestedFilename()).toMatch(/\.txt$/);
  const bytes = await readFile(await file.path());
  return new TextDecoder('utf-8', {fatal:true}).decode(bytes);
}

test('local history requires prior consent and a completed session, then supports search and deletion', async ({page}) => {
  test.setTimeout(40000);
  await page.setViewportSize({width:360,height:800});
  await page.goto('/assistant.html');
  const opt = page.locator('#save-history');
  const end = page.locator('#session-button');
  await expect(opt).not.toBeChecked();
  await demoTurn(page);
  await end.click();
  expect(await saved(page)).toEqual([]);
  await page.locator('#clear-button').click();
  await opt.check();
  await demoTurn(page);
  expect(await saved(page)).toEqual([]);
  await page.locator('#clear-button').click();
  expect(await saved(page)).toEqual([]);
  await page.locator('#language').selectOption('hi');
  await demoTurn(page);
  await end.click();
  expect(await saved(page)).toHaveLength(1);
  await page.reload();
  await expect(opt).toBeChecked();
  await page.locator('#history-search').fill('missing');
  await expect(page.locator('#history-count')).toContainText('No matching');
  await page.locator('#history-search').fill('ब्लूटूथ');
  await page.locator('#history summary').click();
  await expect(page.locator('#history pre')).toContainText('ब्लूटूथ');
  await expect(page.locator('#empty-state')).toBeVisible();
  const text = await download(page, page.getByText('Download saved TXT'));
  expect(text).toContain('ब्लूटूथ');
  expect(text).toContain('Local Demo');
  expect(text).toContain('Fix Bluetooth problems');
  await page.getByText('Delete conversation').click();
  expect(await saved(page)).toEqual([]);
  await demoTurn(page);
  await end.click();
  await opt.uncheck();
  page.once('dialog', dialog => dialog.dismiss());
  await page.locator('#clear-history').click();
  expect(await saved(page)).toHaveLength(1);
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#clear-history').click();
  expect(await saved(page)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('malformed data, hostile stored text and quota errors do not break the workspace', async ({page}) => {
  await page.goto('/assistant.html');
  await page.evaluate(key => localStorage.setItem(key, '{'), HISTORY_KEY);
  await page.reload();
  await expect(page.locator('#history-count')).toContainText('unreadable');
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#clear-history').click();
  await page.evaluate(key => localStorage.setItem(key, JSON.stringify([{
    id:'test', mode:'live', language:'auto', startedAt:10000, duration:5,
    messages:[{role:'assistant',text:'<img src=x onerror=alert(1)>',ids:['__proto__','wifi']}],
  }])), HISTORY_KEY);
  await page.reload();
  await page.locator('#history summary').click();
  await expect(page.locator('#history pre')).toContainText('<img');
  await expect(page.locator('#history img')).toHaveCount(0);
  await expect(page.locator('#history pre')).not.toContainText('__proto__');
  await page.locator('#save-history').check();
  await page.evaluate(() => { Storage.prototype.setItem = () => {throw new DOMException('Full','QuotaExceededError');}; });
  await demoTurn(page);
  await page.locator('#session-button').click();
  await expect(page.locator('#history-status')).toContainText('not saved');
  await expect(page.locator('#export-current')).toBeEnabled();
  expect(await saved(page)).toHaveLength(1);
});

test('live options lock, mixed language, UTF-8 export and session isolation on the SDK wire', async ({page}) => {
  test.setTimeout(40000);
  const starts = [];
  let socket;
  await page.routeWebSocket(/.*/, ws => {
    socket = ws;
    ws.onMessage(raw => {
      const data = JSON.parse(raw);
      if (data.type === 'conversation_initiation_client_data') {
        starts.push(data);
        ws.send(JSON.stringify({ type:'conversation_initiation_metadata',
          conversation_initiation_metadata_event:{ conversation_id:'conv_' + starts.length, agent_output_audio_format:'pcm_16000' } }));
      }
    });
  });
  await page.goto('/assistant.html');
  await page.locator('#live-mode').click();
  const preset = page.locator('#live-voice');
  const lang = page.locator('#live-language');
  const start = page.locator('#session-button');
  await expect(preset).toHaveValue('default');
  await expect(lang).toHaveValue('auto');
  test.skip(await start.isDisabled(), 'Build with a mock public agent ID');
  await page.locator('#save-history').check();
  await lang.selectOption('ta');
  await start.click();
  await expect(lang).toBeDisabled();
  await expect(page.locator('#visual-label')).toHaveText('Listening', {timeout:9000});
  await expect(preset).toBeDisabled();
  expect(starts[0].conversation_config_override.agent.language).toBe('ta');
  const send = data => socket.send(JSON.stringify(data));
  send({type:'user_transcript', user_transcription_event:{user_transcript:'आवाज़ isolationMarker'}});
  send({type:'client_tool_call',client_tool_call:{tool_name:'suggest_source',tool_call_id:'call_1',event_id:1,parameters:{source_id:'audio'}}});
  send({type:'agent_response',agent_response_event:{agent_response:'ஒலி',event_id:2}});
  await expect(page.locator('.reply-references')).toContainText('Agent-suggested');
  expect(await saved(page)).toEqual([]);
  await start.click();
  await expect(lang).toBeEnabled();
  expect(await saved(page)).toHaveLength(1);
  const text = await download(page, page.locator('#export-current'));
  for (const value of ['आवाज़','ஒலி','Agent-suggested references','retrieval unverified','Fix sound or audio problems']) expect(text).toContain(value);
  await page.locator('#history summary').click();
  await expect(page.locator('#history pre')).toContainText('ஒலி');
  await lang.selectOption('hinglish');
  await start.click();
  await expect(page.locator('#visual-label')).toHaveText('Listening');
  expect(starts[1].dynamic_variables.voicecore_language).toContain('mixed Hindi and English');
  expect(starts[1].conversation_config_override?.agent?.language).toBeUndefined();
  expect(JSON.stringify(starts[1])).not.toContain('isolationMarker');
  await expect(page.locator('#transcript .message')).toHaveCount(0);
  send({type:'user_transcript', user_transcription_event:{user_transcript:'unsaved'}});
  await expect(page.locator('#transcript')).toContainText('unsaved');
  await page.locator('#local-mode').click();
  expect(await saved(page)).toHaveLength(1);
});

test('revoking opt-in mid-session prevents saving even after re-enabling', async ({ page }) => {
  await page.goto('/assistant.html');
  const opt = page.locator('#save-history');
  await opt.check();
  await demoTurn(page);
  await opt.uncheck();
  await opt.check();
  await page.locator('#session-button').click();
  expect(await saved(page)).toEqual([]);
});

test('blocked browser storage leaves the demo and manual download usable', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
    get() { throw new DOMException('Blocked', 'SecurityError'); },
  }));
  await page.goto('/assistant.html');
  await expect(page.locator('#history-count')).toContainText('unavailable');
  await page.locator('#save-history').click();
  await expect(page.locator('#save-history')).not.toBeChecked();
  await demoTurn(page);
  await page.locator('#session-button').click();
  expect(await download(page, page.locator('#export-current'))).toContain('Bluetooth');
});

test('public voice presets use only configured IDs on the intercepted SDK connection', async ({page}) => {
  // Use the same validated build inputs as Vite, including any environment overrides.
  const { loadEnv } = await import('vite');
  const env = loadEnv('production', process.cwd(), 'VITE_ELEVENLABS_');
  const starts = [];
  await page.routeWebSocket(/.*/, ws => ws.onMessage(raw => {
    const data = JSON.parse(raw);
    if (data.type !== 'conversation_initiation_client_data') return;
    starts.push(data);
    ws.send(JSON.stringify({type:'conversation_initiation_metadata',
      conversation_initiation_metadata_event:{conversation_id:'conv_voice',agent_output_audio_format:'pcm_16000'}}));
  }));
  await page.goto('/assistant.html');
  await page.locator('#live-mode').click();
  const start = page.locator('#session-button');
  for (const choice of ['male','female']) {
    const id = env['VITE_ELEVENLABS_INDIAN_' + choice.toUpperCase() + '_VOICE_ID']?.trim();
    const enabled = /^[a-zA-Z0-9]{20}$/.test(id ?? '');
    expect(await page.locator('#live-voice option[value=' + choice + ']').isDisabled()).toBe(!enabled);
    if (!enabled || await start.isDisabled()) continue;
    await page.locator('#live-voice').selectOption(choice);
    await start.click();
    await expect(page.locator('#visual-label')).toHaveText('Listening');
    expect(starts.at(-1).conversation_config_override.tts.voice_id === id).toBe(true);
    await start.click();
    await expect(start).toBeEnabled();
  }
});
