// Copyright 2026 Nopparuj Ananvoranich
// SPDX-License-Identifier: Apache-2.0

// Structural resolution shared by every converter target: pass counts, line
// order (line-repeat expanded), ending substitution, and rest folding. See
// reference/conversion in the docs for the policy this implements.
//
// renderer/src/parse.mjs already reads header/parts/music (lines, beats,
// slots, bow and parenthesis spans) well and is reused as-is. What it
// deliberately does not do is unroll <repeat>, since the static page
// renderer draws a section once regardless of how many times it plays. This
// module adds that layer on top rather than duplicating parse.mjs's XML walk.

import { NS, parseDocument } from "../../renderer/src/parse.mjs";
import { isTextPart } from "../../renderer/src/parts.mjs";
import { frac, add, subtract, compare, mul, ZERO } from "./fraction.mjs";

const els = (node, name) =>
  Array.from(node.getElementsByTagNameNS(NS, name)).filter((el) => el.parentNode === node);

/**
 * Runs `fn`, rethrowing anything it throws with `context` prepended. Applied
 * at nested granularities (part, then section+pass, then line) so an
 * otherwise-opaque crash deep in resolution - an undefined access, a bad
 * assumption about document shape - comes out naming exactly which part,
 * section, pass, and line it happened in, layer by layer, instead of a bare
 * "Cannot read properties of undefined" with no way to find the offending
 * XML.
 */
function withContext(context, fn) {
  try {
    return fn();
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`${context}: ${message}`, { cause: err });
  }
}

// The plays a <repeat> or <line-repeat> without times is worth. See <repeat>.
const DEFAULT_TIMES = 2;
const MAX_EXPANSION = 100_000;

function checkExpansion(count) {
  if (count > MAX_EXPANSION)
    throw new Error(`playback expansion exceeds ${MAX_EXPANSION} visits`);
}

/** Expand the form in playback order. Each invocation of a repeat starts at run 1. */
function playOrder(structureEl) {
  const out = [];
  let nextRepeat = 0;
  let visits = 0;
  const walk = (node, path = []) => {
    checkExpansion(++visits);
    const { pass, totalPasses } = path.at(-1) ?? { pass: 1, totalPasses: 1 };
    for (const child of Array.from(node.childNodes)) {
      if (child.namespaceURI !== NS) continue;
      if (child.localName === "repeat") {
        const times = child.hasAttribute("times") ? Number(child.getAttribute("times")) : DEFAULT_TIMES;
        checkExpansion(times);
        if (!Number.isSafeInteger(times) || times < 2) throw new Error("invalid or unrepresentable repeat count");
        const invocation = nextRepeat++;
        for (let run = 1; run <= times; run++)
          walk(child, [...path, { invocation, pass: run, totalPasses: times }]);
      } else if (child.localName === "section" || child.localName === "play") {
        const id = child.getAttribute(child.localName === "section" ? "id" : "section");
        out.push({ kind: "section", id, pass, totalPasses, repeatPath: path });
      } else if (child.localName === "direction") {
        const chanEl = els(child, "chan")[0];
        const bpmEl = els(child, "bpm")[0];
        out.push({
          kind: "direction",
          chan: chanEl ? chanEl.getAttribute("value") : null,
          bpm: bpmEl ? Number(bpmEl.textContent.trim()) : null,
        });
      } else if (child.localName === "annotation" || child.localName === "br") {
        out.push({ kind: child.localName });
      }
    }
  };
  walk(structureEl);
  return out;
}

/**
 * <line-repeat> ranges as a forest: a range's children are the ranges
 * properly nested directly inside it. Ranges are guaranteed nested or
 * disjoint, never partially overlapping, so a first-ascending sort plus a
 * containment stack is enough to build it. See <line-repeat>'s Conformance.
 */
function buildRangeForest(ranges) {
  const sorted = [...ranges].sort((a, b) => a.first - b.first || b.last - a.last);
  const forest = [];
  const stack = [];
  for (const r of sorted) {
    const node = { ...r, children: [] };
    while (stack.length && stack[stack.length - 1].last < r.first) stack.pop();
    if (stack.length) stack[stack.length - 1].children.push(node);
    else forest.push(node);
    stack.push(node);
  }
  return forest;
}

/** Written lines in the order they play, with the enclosing line repeat runs. */
function lineOrder(lineCount, ranges) {
  const order = [];
  let nextRepeat = 0;
  const walk = (first, last, children, path) => {
    const byFirst = new Map(children.map((child) => [child.first, child]));
    for (let number = first; number <= last;) {
      const child = byFirst.get(number);
      if (child) {
        const invocation = nextRepeat++;
        const totalPasses = child.times || DEFAULT_TIMES;
        checkExpansion(totalPasses);
        for (let pass = 1; pass <= totalPasses; pass++)
          walk(child.first, child.last, child.children, [...path, { invocation, pass, totalPasses }]);
        number = child.last + 1;
      } else {
        checkExpansion(order.length + 1);
        order.push({ number, path });
        number++;
      }
    }
  };
  walk(1, lineCount, buildRangeForest(ranges), []);
  return order;
}

/** Overlay the measures named by variations on the original line. */
function effectiveLine(sectionMusic, number, pass) {
  const base = sectionMusic.lines.find((line) => line.number === number);
  if (!base) throw new Error(`line ${number} is referenced but this part's section has no such line notated`);
  const changes = new Map();
  for (const variation of sectionMusic.endings) {
    if (!variation.pass.includes(pass)) continue;
    const line = variation.lines.find((line) => line.number === number);
    for (const measure of line?.measures ?? []) {
      // In legacy lyric and chord endings, an empty measure keeps its
      // literal meaning. In a variation it inherits for every part type.
      if ((measure.beats?.length ?? (variation.sparse ? measure.items.length : 1)) === 0) continue;
      changes.set(measure.number, measure);
    }
  }
  return { ...base, measures: base.measures.map((measure) => changes.get(measure.number) ?? measure) };
}

/**
 * Every slot in one measure, flattened across beats and <group> members,
 * each landing at the position group.md and the renderer's arrivals() both
 * use: a beat or group arrives on its last slot, so a k-way split's final
 * member coincides with where a plain note at that beat would fall, and the
 * earlier members run up to it from before. Beat i (0-based) holds k slots
 * at onset i-(k-1-j)/k for member j - the k=1 case reduces to onset i, a
 * plain beat's own position, unchanged.
 */
function flattenBeats(beats) {
  const flat = [];
  beats.forEach((beat, i) => {
    const k = beat.slots.length;
    beat.slots.forEach((slot, j) => {
      flat.push({ onset: frac(i * k - (k - 1 - j), k), slot });
    });
  });
  return flat;
}

/**
 * One measure's slots folded into resolved notes: a <rest> extends the
 * previous note's duration rather than sounding as silence, capped at this
 * measure's own boundary. See reference/conversion's "Rests". Every kept
 * event's duration reaches to the next kept event's onset, not to a fixed
 * share of its own beat: a <group> member's next attack may be its own
 * sibling a fraction of a beat away, or, for a group's last member, nothing
 * closer than the next beat entirely - and the same reach applies to a rest
 * with nothing sounding yet before it, which a following group's early
 * members can cut short by attacking before its beat would otherwise end.
 *
 * `siblingAttacks` are onsets, local to this same measure, of every note in
 * a sibling row of the same <ensemble> stack. A stack is one physical
 * instrument (see link.md), so a note's decay stops mattering the
 * moment *any* row of it strikes again, not only its own. This only ever
 * shortens a note whose own row left its length undetermined - a rest was
 * absorbed after it, or its row simply has nothing more written this
 * measure - never one whose own row's next note follows it with no gap,
 * which is an explicit choice a sibling's activity shouldn't override (that
 * would flatten deliberate interlocking, one hand holding while the other
 * moves, into a single shared grain).
 *
 * A note that reaches this measure's own end with nothing - not even a
 * sibling - left to cap it is marked `openEnded`. Its `duration` still stops
 * at the end of its authored measure before applying the timing projection.
 * `openEnded` records where the notation left the release unspecified.
 */
function foldMeasure(beats, siblingAttacks, mutedSlots) {
  const flat = flattenBeats(beats);
  const kept = [];
  let sounding = false;
  flat.forEach(({ onset, slot }, flatIndex) => {
    if (slot.kind === "note") {
      const note = { onset, flatIndex, pitch: slot.pitch, sound: slot.sound, octave: slot.octave };
      if (slot.accidental) note.accidental = slot.accidental;
      if (slot.duration) note.authoredDuration = slot.duration;
      if (mutedSlots.has(slot)) note.muted = true;
      kept.push(note);
      sounding = true;
    } else if (!sounding) {
      kept.push({ onset, flatIndex, rest: true });
    }
  });
  kept.forEach((note, idx) => {
    const end = idx + 1 < kept.length ? kept[idx + 1].onset : frac(beats.length);
    const nextFlat = flat[note.flatIndex + 1];
    const explicit = nextFlat?.slot.kind === "note";
    let cappedEnd = end;
    if (!note.rest && !explicit) {
      for (const attack of siblingAttacks) {
        if (compare(attack, note.onset) > 0 && compare(attack, cappedEnd) < 0) cappedEnd = attack;
      }
    }
    note.duration = subtract(cappedEnd, note.onset);
    if (!note.rest && idx === kept.length - 1 && compare(cappedEnd, end) === 0) note.openEnded = true;
    delete note.flatIndex;
  });
  return kept;
}

/**
 * One lyric measure's items (syllable.md's counting rule) as syllable events
 * with a within-measure onset: item i of n lands at `beatCount * i / n`,
 * which reduces to the exact beat position when n equals beatCount (the
 * "match the beat count" case) and spreads evenly across the measure
 * otherwise (the "centered in the cell" case, given a definite time for
 * export purposes rather than the purely visual grouping the renderer uses).
 * `<rest>` items still occupy a slot in that spacing - see "Rests count as
 * items" - but are dropped from the output, since a rest means no new
 * syllable begins there.
 */
function foldLyricMeasure(items, beatCount) {
  const n = items.length;
  if (n === 0) return [];
  const out = [];
  items.forEach((item, i) => {
    if (item.kind !== "syllable") return;
    out.push({ onset: frac(beatCount * i, n), text: item.text });
  });
  return out;
}

/**
 * One pass of a lyric part's syllables over the section, using the paired
 * target part's own line/measure/beat structure for both the beat-grid a
 * measure's items align against and the cursor advance - the two must agree
 * exactly with what `resolveSectionPass` computes for that same target part,
 * since a syllable's onset only means anything alongside the target's own
 * resolved notes. `lyricSectionMusic` is null when the lyric part has no
 * content for this section; the cursor still advances by the target's own
 * length so later sections stay aligned.
 */
function resolveLyricSectionPass(lyricSectionMusic, targetSectionMusic, ranges, pass, lineCount, timing) {
  const order = lineOrder(lineCount, ranges);
  const syllables = [];
  let cursor = ZERO;
  for (const { number } of order) {
    const targetLine = effectiveLine(targetSectionMusic, number, pass);
    const lyricLine = lyricSectionMusic ? effectiveLine(lyricSectionMusic, number, pass) : null;
    targetLine.measures.forEach((measure, measureIndex) => {
      withContext(`line ${number} measure ${measure.number}`, () => {
        const beatCount = measure.beats.length;
        const lyricMeasure = lyricLine?.measures[measureIndex];
        if (lyricMeasure) {
          for (const { onset, text } of foldLyricMeasure(lyricMeasure.items, beatCount)) {
            const position = timing === "written" ? onset : mul(add(onset, frac(timing === "arrival" ? 1 : 0)), frac(4, beatCount));
            syllables.push({ onset: add(cursor, position), text, line: number, measure: measure.number });
          }
        }
        cursor = add(cursor, frac(timing === "written" ? beatCount : 4));
      });
    });
  }
  return { syllables, length: cursor };
}

/** Onsets, local to one measure, of every note (not rest) a stack's sibling row plays there. */
function siblingAttackOnsets(siblingMeasures) {
  const onsets = [];
  for (const measure of siblingMeasures) {
    if (!measure) continue;
    for (const { onset, slot } of flattenBeats(measure.beats)) {
      if (slot.kind === "note") onsets.push(onset);
    }
  }
  return onsets;
}

// Pair markers in written order after resolving the ending, before a
// line-repeat duplicates any notes. An inherited measure keeps its markers.
function findMutedSlots(lines, cut) {
  const mutedSlots = new Set();
  let span = null;
  for (const line of lines) {
    for (const measure of line.measures) {
      const markers = measure.markers.filter(({ kind }) => kind === "parenthesis");
      if (!span && markers.length === 0) continue;
      const slots = measure.beats.flatMap((beat) => beat.slots);
      let offset = 0;
      for (const marker of markers) {
        if (span) {
          for (const slot of slots.slice(offset, marker.offset)) span.add(slot);
          if (!marker.start) {
            for (const slot of span) mutedSlots.add(slot);
          }
        }
        span = marker.start && marker.mute ? new Set() : null;
        offset = marker.offset;
      }
      if (span) for (const slot of slots.slice(offset)) span.add(slot);
    }
  }
  if (cut && span) for (const slot of span) mutedSlots.add(slot);
  return mutedSlots;
}

function resolveSectionPass(sectionMusic, ranges, pass, siblingSectionMusics, afterLine, timing) {
  const lineCount = afterLine ?? sectionMusic.lines.length;
  const order = lineOrder(lineCount, ranges);
  const lines = new Map(sectionMusic.lines.slice(0, lineCount).map((line) =>
    [line.number, effectiveLine(sectionMusic, line.number, pass)],
  ));
  const mutedSlots = findMutedSlots(lines.values(), lineCount < sectionMusic.lines.length);
  const notes = [];
  const measureBoundaries = [];
  const measurePaths = [];
  let cursor = ZERO;
  for (const { number, path } of order) {
    const line = lines.get(number);
    if (!line) throw new Error(`line ${number} is referenced but this part's section has no such line notated`);
    const siblingLines = siblingSectionMusics.map((sm) => effectiveLine(sm, number, pass));
    line.measures.forEach((measure, measureIndex) => {
      withContext(`line ${number} measure ${measure.number}`, () => {
        const siblingAttacks = siblingAttackOnsets(siblingLines.map((sl) => sl.measures[measureIndex]));
        const folded = foldMeasure(measure.beats, siblingAttacks, mutedSlots);
        const scale = timing === "written" ? frac(1) : frac(4, measure.beats.length);
        const pickup = folded[0]?.onset ?? ZERO;
        const offset = timing === "arrival" ? frac(1)
          : timing === "comparison" && compare(pickup, ZERO) < 0 ? subtract(ZERO, pickup) : ZERO;
        for (const note of folded) {
          const onset = add(cursor, mul(add(note.onset, offset), scale));
          const duration = mul(note.duration, scale);
          const { authoredDuration, ...event } = note;
          notes.push({
            ...event, onset, duration, line: number, measure: measure.number,
            ...(authoredDuration ? { authoredDuration, durationScale: scale } : {}),
          });
        }
        cursor = add(cursor, frac(timing === "written" ? measure.beats.length : 4));
        measureBoundaries.push(cursor);
        measurePaths.push(path);
      });
    });
  }
  return { notes, length: cursor, measureBoundaries, measurePaths };
}

function readDuration(value) {
  // Keep the decimal and fraction forms exact on the resolver's rational grid.
  if (!/^(?:[0-9]*[1-9][0-9]*(?:\.[0-9]+|\/[0-9]*[1-9][0-9]*)?|0+\.[0-9]*[1-9][0-9]*)$/.test(value))
    throw new Error(`Invalid note duration "${value}"`);
  const [whole, decimal] = value.split(".");
  const [numerator, denominator = "1"] = decimal === undefined
    ? whole.split("/")
    : [whole + decimal, "1" + "0".repeat(decimal.length)];
  const n = Number(numerator);
  const d = Number(denominator);
  if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d))
    throw new Error(`Note duration "${value}" exceeds the converter's numeric precision`);
  return frac(n, d);
}

export function resolve(source, { warn = () => {} } = {}) {
  const { root, parsed } = parseDocument(source, { warn });
  const structureEl = els(root, "structure")[0];
  const order = playOrder(structureEl);
  const sections = new Map(parsed.sections.map((section) => [section.id, section]));
  const warnedRoutes = new Set();

  function route(sectionId, pass, lineCount) {
    const section = sections.get(sectionId);
    const matching = section?.exits.filter((exit) => exit.pass.includes(pass)) ?? [];
    if (matching.length > 1) throw new Error(`section "${sectionId}" has multiple exits on run ${pass}`);
    const afterLine = matching[0]?.afterLine ?? lineCount;
    if (!Number.isSafeInteger(afterLine) || afterLine < 1 || (matching.length && afterLine >= lineCount))
      throw new Error(`section "${sectionId}" must exit on a line before the end`);
    const ranges = section?.lineRepeats ?? [];
    if (ranges.some(({ first, last }) => first <= afterLine && afterLine < last))
      throw new Error(`section "${sectionId}" exits inside a line repeat on run ${pass}`);
    const key = JSON.stringify([sectionId, pass]);
    if (matching.length && !warnedRoutes.has(key)) {
      for (const part of parsed.parts) {
        const variations = parsed.music[part.id]?.[sectionId]?.endings ?? [];
        if (variations.some((variation) =>
          variation.pass.includes(pass) && variation.lines.some((line) => line.number > afterLine),
        )) throw new Error(`part "${part.id}" section "${sectionId}" run ${pass}: replacement is after the exit`);
      }
      if (ranges.some(({ last }) => last === afterLine))
        warn(`section "${sectionId}" run ${pass}: the exit cue applies after the line repeat finishes`);
      warnedRoutes.add(key);
    }
    return { afterLine, ranges: ranges.filter(({ last }) => last <= afterLine) };
  }

  const exitWarnings = new Set();
  function warnAboutExit(partId, sectionId, pass, music, afterLine) {
    const key = JSON.stringify([partId, sectionId, pass]);
    if (afterLine >= music.lines.length || exitWarnings.has(key)) return;
    exitWarnings.add(key);
    const allMarkers = (lines) => lines.flatMap((line) => effectiveLine(music, line.number, pass).measures
      .flatMap((measure) => measure.markers));
    const open = new Set();
    for (const marker of allMarkers(music.lines.slice(0, afterLine))) {
      if (marker.start) open.add(marker.kind);
      else open.delete(marker.kind);
    }
    const skipped = allMarkers(music.lines.slice(afterLine));
    for (const kind of open) {
      if (skipped.find((marker) => marker.kind === kind)?.start === false)
        warn(`part "${partId}" section "${sectionId}" run ${pass}: early exit shortens a ${kind} span`);
    }
  }

  /** Other notated rows of the same <ensemble> stack - a text row has no beats to strike, so it's excluded, per link.md. */
  function siblingIdsOf(partId) {
    const part = parsed.parts.find((p) => p.id === partId);
    if (!part?.stack) return [];
    return parsed.parts
      .filter((p) => p.stack === part.stack && p.id !== partId && !isTextPart(p.type))
      .map((p) => p.id);
  }

  const resolutionCache = new Map();
  function sectionPass(partId, sectionId, pass, timing = "written") {
    const sectionMusic = parsed.music[partId]?.[sectionId];
    if (!sectionMusic) return null;
    const key = JSON.stringify([partId, sectionId, pass, timing]);
    if (resolutionCache.has(key)) return resolutionCache.get(key);
    const siblings = siblingIdsOf(partId).map((id) => parsed.music[id]?.[sectionId]).filter(Boolean);
    const { ranges, afterLine } = route(sectionId, pass, sectionMusic.lines.length);
    warnAboutExit(partId, sectionId, pass, sectionMusic, afterLine);
    const result = withContext(`part "${partId}" section "${sectionId}" run ${pass}`, () =>
      resolveSectionPass(sectionMusic, ranges, pass, siblings, afterLine, timing),
    );
    resolutionCache.set(key, result);
    return result;
  }

  function resolveSection(partId, sectionId, totalPasses) {
    if (!parsed.music[partId]?.[sectionId]) return null;
    const passes = Array.from({ length: totalPasses }, (_, i) => ({
      pass: i + 1, ...sectionPass(partId, sectionId, i + 1),
    }));
    return { sectionId, totalPasses, passes };
  }

  function referenceSectionPass(sectionId, pass, timing) {
    const candidate = parsed.parts.find(
      (p) => !isTextPart(p.type) && parsed.music[p.id]?.[sectionId],
    );
    return candidate ? sectionPass(candidate.id, sectionId, pass, timing) : null;
  }

  /**
   * Every part's notes, concatenated in true playback order across the whole
   * piece. A section this part leaves out entirely (no `<section-ref>`, a
   * valid way to sit out - see section-ref.md) contributes no notes of its
   * own, but the cursor and measure grid still have to advance by that
   * section's real length so this part's later sections stay aligned with
   * every other part's - `referenceSectionPass` borrows another part's
   * resolution of the same section for that shape alone.
   */
  function unroll(partId, { timing = "written", playback = false } = {}) {
    const notes = [];
    const measureBoundaries = [];
    let cursor = ZERO;
    const measureVisits = [];
    let bpm = null;
    const tempoChanges = [];
    const chanChanges = [];
    for (const [visit, item] of order.entries()) {
      if (item.kind === "direction") {
        if (item.bpm) bpm = item.bpm;
        if (bpm !== null) tempoChanges.push({ onset: cursor, bpm });
        if (item.chan) chanChanges.push({ onset: cursor, chan: item.chan });
        continue;
      }
      if (item.kind !== "section") continue;
      const own = sectionPass(partId, item.id, item.pass, timing);
      const resolved = own ?? referenceSectionPass(item.id, item.pass, timing);
      if (!resolved) continue;
      const { notes: passNotes, length, measureBoundaries: passBoundaries, measurePaths } = resolved;
      if (own)
        for (const note of passNotes)
          notes.push({ ...note, onset: add(cursor, note.onset), section: item.id });
      for (const [index, boundary] of passBoundaries.entries()) {
        checkExpansion(measureBoundaries.length + 1);
        measureBoundaries.push(add(cursor, boundary));
        const local = measurePaths[index].map((repeat) => ({ ...repeat, invocation: `line:${visit}:${repeat.invocation}` }));
        measureVisits.push([...item.repeatPath, ...local]);
      }
      cursor = add(cursor, length);
    }
    if (timing !== "written") {
      for (let i = 0; i + 1 < notes.length; i++) {
        const note = notes[i];
        const available = subtract(notes[i + 1].onset, note.onset);
        if (compare(available, note.duration) < 0) note.duration = available;
      }
    }
    let nextAttack = null;
    for (let i = notes.length - 1; i >= 0; i--) {
      const note = notes[i];
      const { authoredDuration, durationScale } = note;
      if (!playback) delete note.authoredDuration;
      delete note.durationScale;
      if (note.rest) continue;
      if (playback && authoredDuration) {
        const requested = mul(readDuration(authoredDuration), durationScale);
        const available = nextAttack && subtract(nextAttack, note.onset);
        note.duration = available && compare(available, requested) < 0 ? available : requested;
        delete note.openEnded;
      }
      nextAttack = note.onset;
    }
    return { notes, tempoChanges, chanChanges, measureBoundaries, measureVisits };
  }

  /**
   * A lyric part's syllables, paired to `targetPartId` for the beat-grid
   * each measure aligns against, concatenated across the whole piece in the
   * same playback order and cursor units as `unroll(targetPartId)` - see
   * resolveLyricSectionPass. A section the target leaves out entirely has no
   * beat-grid for a syllable to align against there, so no syllables come
   * from it, but the cursor still has to advance by the section's real
   * length (via `referenceSectionPass`, the same fallback `unroll`
   * uses) so later sections stay aligned with `unroll(targetPartId)`'s own,
   * now-corrected units.
   */
  function unrollLyrics(lyricPartId, targetPartId, { timing = "written" } = {}) {
    const syllables = [];
    let cursor = ZERO;
    for (const item of order) {
      if (item.kind !== "section") continue;
      const targetSectionMusic = parsed.music[targetPartId]?.[item.id];
      if (!targetSectionMusic) {
        const thisPass = referenceSectionPass(item.id, item.pass, timing);
        if (thisPass) cursor = add(cursor, thisPass.length);
        continue;
      }
      const lyricSectionMusic = parsed.music[lyricPartId]?.[item.id] ?? null;
      const { afterLine, ranges } = route(item.id, item.pass, targetSectionMusic.lines.length);
      const { syllables: passSyllables, length } = withContext(
        `lyric part "${lyricPartId}" (paired to "${targetPartId}") section "${item.id}" pass ${item.pass}`,
        () => resolveLyricSectionPass(lyricSectionMusic, targetSectionMusic, ranges, item.pass, afterLine, timing),
      );
      for (const s of passSyllables) syllables.push({ ...s, onset: add(cursor, s.onset) });
      cursor = add(cursor, length);
    }
    return syllables;
  }

  function unrollChords({ timing, warn }) {
    const parts = parsed.parts.filter((part) => part.type === "chord");
    const symbols = [];
    let cursor = ZERO;
    for (const item of order) {
      if (item.kind !== "section") continue;
      const reference = parsed.parts.find((part) =>
        !isTextPart(part.type) && parsed.music[part.id]?.[item.id],
      );
      if (!reference) {
        if (parts.some((part) => parsed.music[part.id]?.[item.id]))
          warn(`section "${item.id}" has no instrumental beat grid for its chord symbols`);
        continue;
      }
      const music = parsed.music[reference.id][item.id];
      const { afterLine, ranges } = route(item.id, item.pass, music.lines.length);
      const chordRows = parts.map((part) => parsed.music[part.id]?.[item.id]).filter(Boolean);
      for (const { number } of lineOrder(afterLine, ranges)) {
        const line = effectiveLine(music, number, item.pass);
        const rows = chordRows.map((row) => effectiveLine(row, number, item.pass));
        for (const [index, measure] of line.measures.entries()) {
          const beats = measure.beats.length;
          for (const row of rows) {
            const items = row.measures[index].items;
            if (items.length > beats)
              throw new Error(`section "${item.id}" line ${number} measure ${measure.number} has more chord items than beats`);
            for (const [i, chord] of items.entries()) {
              if (chord.kind !== "chord" || !chord.text) continue;
              const beat = beats - items.length + i + (timing === "arrival" ? 1 : 0);
              symbols.push({ onset: add(cursor, frac(4 * beat, beats)), text: chord.text });
            }
          }
          cursor = add(cursor, frac(4));
        }
      }
    }
    return symbols.sort((a, b) => compare(a.onset, b.onset));
  }

  return { ...parsed, playOrder: order, resolveSection, unroll, unrollLyrics, unrollChords };
}
