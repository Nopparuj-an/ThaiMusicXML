// Copyright 2026 Nopparuj Ananvoranich
// SPDX-License-Identifier: Apache-2.0

const forward = '<repeat direction="forward"/>';
const backward = (times) => `<repeat direction="backward"${times > 2 ? ` times="${times}"` : ""}/>`;
const ending = (number, type) => `<ending number="${number}" type="${type}"/>`;

function repeatRanges(paths) {
  const groups = new Map();
  for (const [index, path] of paths.entries()) {
    for (const { invocation, pass, totalPasses } of path) {
      if (!groups.has(invocation)) groups.set(invocation, { totalPasses, runs: [] });
      const { runs } = groups.get(invocation);
      const run = runs.at(-1);
      if (run?.pass === pass) run.end = index + 1;
      else runs.push({ pass, start: index, end: index + 1 });
    }
  }
  const starts = new Map();
  for (const { totalPasses, runs } of groups.values()) {
    if (runs.length !== totalPasses || runs.some((run, i) =>
      run.pass !== i + 1 || (i > 0 && runs[i - 1].end !== run.start),
    )) continue;
    const start = runs[0].start;
    if (!starts.has(start)) starts.set(start, []);
    starts.get(start).push(runs);
  }
  for (const candidates of starts.values()) candidates.sort((a, b) => b.at(-1).end - a.at(-1).end);
  return starts;
}

/** Compare the finished measures across all parts, after Western alignment.
 * A repeat is safe only if playing the emitted bars gives the same material.
 */
export function planMusicXmlRepeats(parts, paths) {
  const count = parts[0]?.length ?? 0;
  const starts = repeatRanges(paths);
  const signatures = Array.from({ length: count }, (_, index) =>
    JSON.stringify(parts.map((bars) => bars[index])),
  );
  const plan = [];
  const bar = (index) => ({ index, left: "", right: "" });
  const hasTieAt = (index) => parts.some((bars) =>
    bars[index - 1]?.includes('<tie type="start"/>') || bars[index]?.includes('<tie type="stop"/>'),
  );
  const noTies = (seams) => seams.every((index) => !hasTieAt(index));

  function compact(runs) {
    const [first, ...others] = runs;
    const length = first.end - first.start;
    const prefix = others.map((run) => {
      let n = 0;
      while (n < length && run.start + n < run.end &&
        signatures[first.start + n] === signatures[run.start + n]) n++;
      return n;
    });
    if (prefix.every((n, i) => n === length && others[i].end - others[i].start === length)) {
      if (!noTies([first.start, ...runs.map((run) => run.end)])) return null;
      const result = Array.from({ length }, (_, i) => bar(first.start + i));
      result[0].left = forward;
      result.at(-1).right = backward(runs.length);
      return result;
    }

    if (runs.length !== 2 || prefix[0] === 0) return null;
    const [second] = others;
    const common = prefix[0];
    const firstBranch = first.start + common;
    const secondBranch = second.start + common;
    if (!noTies([first.start, firstBranch, first.end, secondBranch, second.end])) return null;

    const result = Array.from({ length }, (_, i) => bar(first.start + i));
    result[0].left = forward;
    const hasFirstEnding = firstBranch < first.end;
    if (hasFirstEnding) {
      result[common].left = ending(1, "start");
      result.at(-1).right = ending(1, "stop");
    }
    result.at(-1).right += backward(2);
    if (secondBranch < second.end) {
      const next = Array.from({ length: second.end - secondBranch }, (_, i) => bar(secondBranch + i));
      if (hasFirstEnding) {
        next[0].left = ending(2, "start");
        next.at(-1).right = ending(2, "discontinue");
      }
      result.push(...next);
    }
    return result;
  }

  for (let index = 0; index < count;) {
    const matches = starts.get(index) ?? [];
    let selected = null;
    for (const runs of matches) {
      const bars = compact(runs);
      if (bars) {
        selected = { bars, end: runs.at(-1).end };
        break;
      }
    }
    if (selected) {
      plan.push(...selected.bars);
      index = selected.end;
    } else {
      plan.push({ ...bar(index), expanded: true });
      index++;
    }
  }
  return plan;
}
