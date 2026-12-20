import { test, expect } from '@playwright/test';
import { getSource } from '../js/sources.js';

test('support library searches across scripts and launches only scripted samples', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto('/assistant.html');
  const library = page.locator('#knowledge');
  const search = page.getByRole('searchbox', { name: 'Search support topics' });
  await expect(library.locator('article')).toHaveCount(7);
  await page.locator('#language').selectOption('ta');
  await search.fill('ब्लूटूथ');
  await expect(library.locator('article')).toHaveCount(1);
  await expect(library.locator('article p')).toContainText('புளூடூத்');
  await expect(library.locator('a')).toHaveAttribute('href', getSource('bluetooth').url);
  await library.getByRole('button', { name: 'Try sample for Bluetooth' }).click();
  await expect(page.locator('.message-source')).toHaveText('Sample guide · Bluetooth');
  await expect(page.locator('.assistant').last()).toContainText('புளூடூத்தை');
  await search.fill('<img src=x>');
  await expect(page.locator('#topic-count')).toContainText('No matching topics');
  await expect(library.locator('img')).toHaveCount(0);
  await page.locator('#live-mode').click();
  await expect(library.locator('a')).toHaveCount(7);
  await expect(library.locator('button')).toHaveCount(0);
  await search.fill('windows update');
  await expect(library.locator('a')).toHaveAttribute('href', getSource('windows-update').url);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('installed SDK invokes the allowlisted tool and shows suggestions only on the intended turn', async ({ page }) => {
  let socket, calls = 0;
  const results = [];
  await page.routeWebSocket(/.*/, ws => {
    socket = ws;
    ws.onMessage(raw => {
      const data = JSON.parse(raw);
      if (data.type === 'conversation_initiation_client_data') ws.send(JSON.stringify({
        type:'conversation_initiation_metadata',
        conversation_initiation_metadata_event:{conversation_id:'conv_mock', agent_output_audio_format:'pcm_16000'},
      }));
      if (data.type === 'client_tool_result') results.push(data.result);
    });
  });
  await page.goto('/assistant.html');
  await page.locator('#live-mode').click();
  const start = page.locator('#session-button');
  test.skip(await start.isDisabled(), 'Build with a mock public ID to run the SDK scenario');
  await start.click();
  await expect(page.locator('#visual-label')).toHaveText('Listening', { timeout: 9000 });
  const send = data => socket.send(JSON.stringify(data));
  const ask = text => send({ type: 'user_transcript', user_transcription_event: { user_transcript: text } });
  const answer = id => send({ type: 'agent_response', agent_response_event: { event_id:id, agent_response:'बातचीत https://unknown.invalid/path <a href="javascript:alert(1)">test</a>' } });
  const tool = async parameters => {
    calls++;
    send({type:'client_tool_call', client_tool_call:{
      tool_name:'suggest_source', tool_call_id:'call_' + calls, event_id:calls, parameters,
    }});
    await expect.poll(() => results.length).toBe(calls);
  };
  const replies = page.locator('.assistant');
  ask('ब्लूटूथ कैसे जोड़ें?');
  await tool({source_id:'bluetooth'});
  await tool({source_id:'bluetooth'});
  answer(1);
  await expect(replies.first()).toContainText('Agent-suggested references');
  await expect(replies.first()).not.toContainText('unknown.invalid');
  await expect(replies.first()).not.toContainText('javascript:');
  await expect(replies.first().locator('a')).toHaveCount(1);
  await expect(replies.first().locator('a')).toHaveAttribute('href', getSource('bluetooth').url);
  ask('அடுத்து என்ன?');
  await tool({source_id:'__proto__'});
  await tool({source_id:'wifi', url:'javascript:alert(1)'});
  answer(2);
  await expect(replies.nth(1)).toContainText('Unrecognized reference omitted');
  await expect(replies.nth(1).locator('a')).toHaveCount(0);
  ask('Any other suggestions?');
  send({ type:'agent_response_metadata', agent_response_metadata_event:{event_id:3, metadata:{source_id:'wifi'}} });
  answer(3);
  await expect(replies.nth(2)).toContainText('No reference suggested');
  await expect(page.locator('#transcript a')).toHaveCount(1);
  await start.click();
});
