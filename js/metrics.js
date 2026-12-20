// Only monotonic times and event identifiers live here. No transcript or SDK payloads.
export function summarize(samples) {
  const valid = samples.filter(n => Number.isFinite(n) && n > 0);
  const count = valid.length;
  if (!count) return { count, latest: null, average: null, median: null };
  const sorted = [...valid].sort((a, b) => a - b);
  const mid = Math.floor(count / 2);
  return {
    count,
    latest: valid.at(-1),
    average: valid.reduce((sum, n) => sum + n, 0) / count,
    median: count % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2,
  };
}

export function createSessionMetrics({ live, now = () => performance.now() }) {
  const start = now();
  const completed = [];
  const users = new Set();
  const replies = new Set();
  let turn = null;
  let speaking = false;
  let stopped = false;
  let elapsed = 0;

  function duration() {
    return stopped ? elapsed : Math.max(0, Math.floor((now() - start) / 1000));
  }

  function interrupt() {
    // Text can arrive before the interruption. Retract the entire current pair.
    if (turn?.partId != null) replies.add(turn.partId);
    if (turn && completed.at(-1) === turn) completed.pop();
    turn = null;
  }

  function record(kind, at = now(), id) {
    if (stopped) return;
    if (kind === 'empty') {
      if (id != null) replies.add(id);
      if (turn && turn !== completed.at(-1)) interrupt();
      return;
    }
    if (kind === 'interrupt') {
      speaking = false;
      return interrupt();
    }
    if (kind === 'listening') {
      speaking = false;
      return;
    }
    if (kind === 'user' || kind === 'unclear') {
      if (id != null && users.has(id)) return;
      if (id != null) users.add(id);
      if (speaking || turn !== completed.at(-1)) interrupt();
      turn = kind === 'user' ? { start: at } : null;
      return;
    }
    if (kind === 'speaking') {
      if (speaking) return;
      speaking = true;
      if (turn && turn.speech === undefined) turn.speech = delay(at);
      return;
    }
    if (kind !== 'part' && kind !== 'reply') return;
    if (id != null && replies.has(id)) return;
    if (id != null && (kind === 'reply' || !turn)) replies.add(id);
    if (!turn || turn === completed.at(-1)) return;
    if (turn.text === undefined) {
      turn.text = delay(at);
      turn.partId = id;
    }
    if (kind === 'reply') {
      // Never attribute a streamed fragment of a different response to this reply.
      if (turn.partId != null && id != null && turn.partId !== id) turn.text = null;
      completed.push(turn);
    }
  }

  function delay(at) {
    if (!live || !Number.isFinite(at) || !Number.isFinite(turn.start) || turn.start < start || at <= turn.start) return null;
    return at - turn.start;
  }

  function finish(cancelled = false) {
    if (stopped) return;
    elapsed = duration();
    stopped = true;
    if (cancelled) completed.length = 0;
    else if (speaking) interrupt();
    turn = null;
    users.clear();
    replies.clear();
  }

  function summary() {
    return {
      turns: completed.length,
      text: summarize(completed.map(row => row.text)),
      speech: summarize(completed.map(row => row.speech)),
    };
  }
  return { record, finish, duration, summary };
}
