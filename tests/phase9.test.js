import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { createSessionMetrics, summarize } from '../js/metrics.js';
import { createLiveAgent } from '../js/voice.js';
import { scoreReport } from '../scripts/score-evaluation.mjs';

const liveMetrics = () => createSessionMetrics({ live: true, now: () => 0 });

describe('session performance', () => {
  it('computes numeric medians, the mean and the latest valid sample in arrival order', () => {
    const values = [100, 2, 20, 10, NaN, -1, 0, null, Infinity, '12'];
    expect(summarize(values)).toEqual({count:4, latest:10, average:33, median:15});
    expect(values[0]).toBe(100);
    expect(summarize([5, 3, 1])).toEqual({count:3, latest:1, average:3, median:3});
    expect(summarize([])).toEqual({count:0, latest:null, average:null, median:null});
  });

  it('pairs first text and first speaking onset in either order, after a full reply', () => {
    const m = liveMetrics();
    m.record('user', 10);
    m.record('speaking', 20);
    m.record('part', 25, 'a');
    m.record('part', 33, 'a');
    expect(m.summary().turns).toBe(0);
    m.record('reply', 40, 'a');
    m.record('listening', 50);
    m.record('user', 100);
    m.record('reply', 120, 'b');
    m.record('reply', 123, 'b');
    m.record('speaking', 130);
    m.record('speaking', 145);
    expect(m.summary()).toEqual({
      turns:2,
      text:{count:2, latest:20, average:17.5, median:17.5},
      speech:{count:2, latest:30, average:20, median:20},
    });
  });

  it('ignores greetings, duplicate identifiers, incomplete and superseded questions', () => {
    const m = liveMetrics();
    m.record('reply', 1, 'hello');
    m.record('user', 10, 1);
    m.record('part', 12, 'discard');
    m.record('user', 20, 2);
    m.record('user', 22, 2);
    m.record('reply', 24, 'discard');
    m.record('reply', 25, 'hello');
    m.record('reply', 30, 'valid');
    m.record('user', 40);
    m.record('unclear', 44);
    m.record('reply', 52);
    m.record('user', 60);
    m.record('part', 70);
    m.finish();
    expect(m.summary().turns).toBe(1);
    expect(m.summary().text.latest).toBe(10);
    expect(m.summary().speech.count).toBe(0);
  });

  it('drops invalid measurements without substituting later events', () => {
    const m = liveMetrics();
    for (const [start, end] of [[1, 1], [5, 4], [NaN, 5], [9, Infinity], [-1, 23]]) {
      m.record('user', start);
      m.record('reply', end);
    }
    m.record('user', 60);
    m.record('part', 70, 'wrong');
    m.record('reply', 72, 'right');
    expect(m.summary().turns).toBe(6);
    expect(m.summary().text.count).toBe(0);
  });

  it('removes interrupted samples before and after a reply and freezes after End', () => {
    const m = liveMetrics();
    m.record('user', 10);
    m.record('reply', 15);
    m.record('user', 20);
    m.record('interrupt', 22);
    m.record('reply', 23);
    m.record('user', 30);
    m.record('reply', 34);
    m.record('speaking', 35);
    expect(m.summary().turns).toBe(2);
    m.record('interrupt', 36);
    m.record('user', 40);
    m.record('reply', 49);
    m.record('speaking', 50);
    m.finish();
    m.record('user', 60);
    m.record('reply', 70);
    expect(m.summary().turns).toBe(1);
    expect(m.summary().text.latest).toBe(5);
    expect(m.summary().speech.count).toBe(0);
  });

  it('discards cancelled results and never reports demo latency', () => {
    const m = liveMetrics();
    m.record('user', 10);
    m.record('reply', 11);
    m.finish(true);
    expect(m.summary().text.count).toBe(0);
    let clock = 900;
    const local = createSessionMetrics({live:false, now:() => clock});
    local.record('user', 1100);
    local.record('reply', 1400);
    clock = 3050;
    local.finish();
    clock = 10000;
    expect(local.duration()).toBe(2);
    expect(local.summary().turns).toBe(1);
    expect(local.summary().text.count).toBe(0);
  });

  it('isolates stale SDK message, stream, mode and interruption callbacks', async () => {
    let events;
    const onTiming = vi.fn();
    const agent = createLiveAgent({
      agentId:'agent_test', onState:vi.fn(), onMessage:vi.fn(), onTiming,
      media:{ getUserMedia:async () => ({ getTracks:() => [] }) },
      loadSDK:async () => ({ Conversation:{ startSession:async options => {
        events = options;
        return { endSession:vi.fn() };
      } } }),
    });
    await agent.start();
    const old = events;
    await agent.end();
    await agent.start();
    events.onMessage({role:'user',message:'New question'});
    old.onMessage({role:'agent',message:'Old answer'});
    old.onAgentChatResponsePart({type:'delta',text:'late'});
    old.onModeChange({mode:'speaking'});
    old.onInterruption();
    expect(onTiming).toHaveBeenCalledOnce();
    expect(onTiming.mock.calls[0][0]).toBe('user');
    await agent.end();
  });
});

describe('manual evaluation accounting', () => {
  const template = readFileSync('docs/PHASE_9_AI_EVALUATION.md', 'utf8');
  it('keeps the blank checklist unscored', () => {
    expect(scoreReport(template)).toEqual({completed:0, passed:0, failed:0, excluded:20, passRate:null});
  });
  it('counts only documented completed rows in a synthetic scoring fixture', () => {
    const filled = template.replace('| | PENDING | |', '| test observation | PASS | fixture-a |')
      .replace('| | PENDING | |', '| test observation | FAIL | fixture-b |')
      .replace('PENDING', 'BLOCKED');
    expect(scoreReport(filled)).toEqual({completed:2,passed:1,failed:1,excluded:18,passRate:50});
  });
  it('rejects unsupported pass claims and duplicate IDs', () => {
    expect(() => scoreReport(template.replace('PENDING', 'PASS'))).toThrow(/Missing/);
    expect(() => scoreReport(template.replace('ASR-02', 'ASR-01'))).toThrow(/repeated/);
  });
});
