#!/usr/bin/env node
// Copyright 2026 Nopparuj Ananvoranich
// SPDX-License-Identifier: Apache-2.0

// Runs the conformance corpus in public/corpus against two layers of checking:
// the RELAX NG schema, via xmllint, and the rules that reach across a document
// and so cannot be expressed in a grammar.
//
//   node scripts/check-corpus.mjs
//
// Every file under valid/ must pass both layers. Every file under invalid/
// must be caught by at least one of them. Exits 1 when a file does not behave
// as its directory claims, so it can gate a commit or CI run.
//
// The rules implemented here are the "must" statements collected in
// https://thaimusicxml.anan.ovh/en/reference/conformance/
// Valid fixtures declare each expected warning with an EXPECT-WARNING XML
// comment containing a message fragment. Missing and unexpected warnings
// fail the run. Use --explain to show the expected warnings.

import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { DOMParser } from "@xmldom/xmldom";
import { NS, getVersionWarning, legacyEndingWarning } from "../renderer/src/parse.mjs";
import { INSTRUMENTS } from "../renderer/src/instruments.mjs";

const SCHEMA = "public/schema/thaimusicxml-1.x.rng";
// Every frozen release (thaimusicxml-1.0.rng, ...). The rolling 1.x grammar must
// accept everything each of them accepts.
const FROZEN_SCHEMAS = readdirSync("public/schema")
  .filter((f) => /^thaimusicxml-\d+\.\d+\.rng$/.test(f))
  .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
  .map((f) => `public/schema/${f}`);
const CORPUS = "public/corpus";

const RECOMMENDED_NATHAP = ["ปรบไก่", "สองไม้", "ลาว", "เขมร", "มอญ"];
const RECOMMENDED_TUNING = [
  "pi-phat-mai-khaeng",
  "khrueang-sai",
  "c-major",
  "bb-major",
];
const RECOMMENDED_INSTRUMENTS = INSTRUMENTS.map((i) => i.id);

const THAI_OCTAVE_MODIFIER = /[ํฺ]/;

// ---------------------------------------------------------------- DOM helpers

const els = (node) =>
  Array.from(node.childNodes ?? []).filter((n) => n.nodeType === 1 && n.namespaceURI === NS);
const kids = (node, name) => els(node).filter((n) => n.localName === name);
const kid = (node, name) => kids(node, name)[0];
const num = (el, name) => Number.parseInt(el.getAttribute(name), 10);

// Every descendant with this name, in document order, not descending into a
// match. Markers have no children, so this reaches the ones inside a <group>.
function inOrder(node, name) {
  const out = [];
  (function walk(n) {
    for (const c of els(n)) {
      if (c.localName === name) out.push(c);
      else walk(c);
    }
  })(node);
  return out;
}

function descendants(node, name) {
  const out = [];
  (function walk(n) {
    for (const c of els(n)) {
      if (c.localName === name) out.push(c);
      walk(c);
    }
  })(node);
  return out;
}

const BEAT_ELEMENTS = new Set(["note", "rest", "group"]);
const beats = (measure) => els(measure).filter((c) => BEAT_ELEMENTS.has(c.localName));

const typeOf = (part) => part?.getAttribute("type") || "pitched";

// The two part types whose measures hold text rather than beats. Both share
// the line and measure grid and neither takes part in the beat-count
// agreement - see part.md's "Text parts".
const isText = (type) => type === "lyric" || type === "chord";

const MEASURE_CHILDREN = {
  lyric: ["syllable", "rest"],
  chord: ["chord", "rest"],
  notated: ["note", "rest", "group", "bow", "parenthesis", "link"],
};

// Text directly inside an element, ignoring any <text> children.
const ownText = (el) =>
  Array.from(el.childNodes ?? [])
    .filter((n) => n.nodeType === 3)
    .map((n) => n.nodeValue)
    .join("");

// ------------------------------------------------------------------- context
//
// The lookups every rule below reads. Built once per document, purely - no
// validation happens here, only grouping - so a rule never has to re-derive
// what another rule already worked out, and a duplicate-id in the source
// document does not change which <part> or <section> a lookup here resolves
// to (first occurrence wins, silently), leaving duplicate detection itself to
// checkIdsAndReferences.

function buildContext(score, structure, ensemble) {
  const partDatas = kids(score, "part-data");
  const parts = kids(ensemble, "part");
  const sections = descendants(structure, "section");

  const partById = new Map();
  for (const p of parts) {
    const id = p.getAttribute("id");
    if (!partById.has(id)) partById.set(id, p);
  }

  const dataByPart = new Map();
  for (const pd of partDatas) {
    const ref = pd.getAttribute("part");
    if (!dataByPart.has(ref)) dataByPart.set(ref, pd);
  }

  return {
    score,
    structure,
    ensemble,
    partDatas,
    parts,
    sections,
    partById,
    dataByPart,
    stacks: buildStacks(parts),
    passCount: buildPassCount(structure),
    exits: new Map(),
  };
}

// Parts sharing a <part> stack="", grouped by that name with each member's
// position in <ensemble> and its own row attribute alongside it.
function buildStacks(parts) {
  const stacks = new Map();
  parts.forEach((p, index) => {
    if (!p.hasAttribute("stack")) return;
    const name = p.getAttribute("stack");
    if (!stacks.has(name)) stacks.set(name, []);
    stacks.get(name).push({ part: p, index, row: num(p, "row") });
  });
  return stacks;
}

// The plays a <repeat> or <line-repeat> without times is worth. A repeat that
// played its content once would not be a repeat, so a bare one means twice.
const DEFAULT_TIMES = 2n;

function integer(value) {
  const trimmed = value.trim();
  return /^[+-]?[0-9]+$/.test(trimmed) ? BigInt(trimmed) : null;
}

// Every occurrence can play runs 1 through its nearest repeat's count.
function buildPassCount(structure) {
  const passCount = new Map();
  const walk = (node, count) => {
    for (const el of els(node)) {
      if (el.localName === "repeat") {
        const times = el.hasAttribute("times") ? integer(el.getAttribute("times")) : DEFAULT_TIMES;
        walk(el, times !== null && times > 0n ? times : 1n);
      } else if (el.localName === "section" || el.localName === "play") {
        const id = el.getAttribute(el.localName === "section" ? "id" : "section");
        if (count > (passCount.get(id) ?? 0n)) passCount.set(id, count);
      }
    }
  };
  walk(structure, 1n);
  return passCount;
}

function checkPassList(node, total, err) {
  const name = node.localName;
  const raw = node.getAttribute("pass");
  const passes = raw.split(",").map(integer);
  if (passes.some((pass, i) => i > 0 && pass !== null && pass <= passes[i - 1]))
    err(`<${name}> pass list "${raw}" is not ascending with no repeats`);
  for (const pass of passes)
    if (pass === null || pass < 1n || pass > total)
      err(`<${name}> pass ${pass} is outside the 1 to ${total} runs available to this section`);
  return passes.filter((pass) => pass !== null && pass >= 1n && pass <= total);
}

// ------------------------------------------------------------------ the rules
//
// Each rule is independent: given the shared context, it pushes its own
// errors and warnings and touches nothing another rule depends on. Order
// among them does not matter for correctness, only for the order failures
// print in - run in checkRules() below, in the same order the conformance
// page collects them.

function checkIdsAndReferences(ctx, err) {
  const seenPartIds = new Set();
  for (const p of ctx.parts) {
    const id = p.getAttribute("id");
    if (seenPartIds.has(id)) err(`duplicate part id "${id}"`);
    seenPartIds.add(id);
  }

  const seenSectionIds = new Set();
  for (const s of ctx.sections) {
    const id = s.getAttribute("id");
    if (seenSectionIds.has(id)) err(`duplicate section id "${id}"`);
    seenSectionIds.add(id);
  }

  // line/measure/note/rest/group ids are optional and, like part/section
  // ids, each kind is its own independent set, unique document-wide.
  for (const kind of ["line", "measure", "note", "rest", "group"]) {
    const seen = new Set();
    for (const el of descendants(ctx.score, kind)) {
      const id = el.getAttribute("id");
      if (!id) continue;
      if (seen.has(id)) err(`duplicate ${kind} id "${id}"`);
      seen.add(id);
    }
  }

  const seenPartDataRefs = new Set();
  for (const pd of ctx.partDatas) {
    const ref = pd.getAttribute("part");
    if (!ctx.partById.has(ref)) err(`<part-data part="${ref}"> references no <part>`);
    if (seenPartDataRefs.has(ref)) err(`more than one <part-data> for part "${ref}"`);
    seenPartDataRefs.add(ref);
  }
  for (const id of ctx.partById.keys())
    if (!ctx.dataByPart.has(id)) err(`part "${id}" has no <part-data>`);

  for (const pd of ctx.partDatas) {
    const seen = new Set();
    for (const sr of kids(pd, "section-ref")) {
      const ref = sr.getAttribute("section");
      if (!seenSectionIds.has(ref))
        err(`<section-ref section="${ref}"> references no <section>`);
      if (seen.has(ref))
        err(`part "${pd.getAttribute("part")}" references section "${ref}" twice`);
      seen.add(ref);
    }
  }
}

function checkRepeatsHaveSections(ctx, err) {
  for (const rep of descendants(ctx.structure, "repeat"))
    if (descendants(rep, "section").length === 0 && descendants(rep, "play").length === 0)
      err("a <repeat> contains no <section> or <play>, so it has nothing to play");
}

// <play> names a section declared elsewhere in <structure>, and does not
// declare one itself: a section still has exactly one <section> element, so
// there is exactly one place its lines and line-repeats are described.
function checkPlays(ctx, err) {
  const declared = new Set(ctx.sections.map((s) => s.getAttribute("id")));
  for (const play of descendants(ctx.structure, "play")) {
    const ref = play.getAttribute("section");
    if (!declared.has(ref)) err(`<play section="${ref}"> names no <section>`);
  }
}

function checkDirections(ctx, err, warn) {
  for (const n of descendants(ctx.structure, "nathap")) {
    const v = n.getAttribute("value");
    if (!RECOMMENDED_NATHAP.includes(v))
      warn(`nathap value "${v}" is outside the recommended list`);
  }
  const tuning = descendants(ctx.score, "tuning")[0];
  if (tuning && !RECOMMENDED_TUNING.includes(tuning.getAttribute("reference")))
    warn(
      `tuning reference "${tuning.getAttribute("reference")}" is outside the recommended list`,
    );
}

function checkInstruments(ctx, err, warn) {
  for (const p of ctx.parts) {
    if (!p.hasAttribute("instrument")) continue;
    const value = p.getAttribute("instrument");
    if (isText(typeOf(p)))
      err(`part "${p.getAttribute("id")}" is a ${typeOf(p)} part and cannot carry instrument`);
    else if (!RECOMMENDED_INSTRUMENTS.includes(value))
      warn(`instrument "${value}" is outside the recommended list`);
  }
  for (const [name, members] of ctx.stacks)
    if (new Set(members.map((m) => m.part.getAttribute("instrument") || null)).size > 1)
      err(`stack "${name}" rows do not all carry the same instrument`);
}

function checkStacks(ctx, err) {
  for (const [name, members] of ctx.stacks) {
    // A stack is one instrument's own rows. A lyric or chord part is text
    // rather than a region of an instrument, so it sits beside a stack and
    // never joins one - which is also what leaves every row of a stack
    // notated, and so leaves a link span in one row with somewhere to reach.
    for (const m of members)
      if (isText(typeOf(m.part)))
        err(`part "${m.part.getAttribute("id")}" is a ${typeOf(m.part)} part and cannot carry stack`);

    if (members.length < 2)
      err(`stack "${name}" has one part; a single-row instrument carries neither stack nor row`);

    const rows = members.map((m) => m.row).sort((a, b) => a - b);
    const contiguous = rows.every((r, i) => r === i + 1);
    if (!contiguous)
      err(`stack "${name}" rows are ${rows.join(", ")}; they must run from 1 upward with no gaps or repeats`);

    const positions = members.map((m) => m.index);
    const span = Math.max(...positions) - Math.min(...positions) + 1;
    if (span !== members.length)
      err(`stack "${name}" parts are not adjacent in <ensemble>`);
    else {
      const byPosition = [...members].sort((a, b) => a.index - b.index);
      if (byPosition.some((m, i) => m.row !== i + 1))
        err(`stack "${name}" parts are not in ascending row order in <ensemble>`);
    }
  }
}

function checkLineRepeats(ctx, err) {
  const lineCountFor = new Map();
  for (const pd of ctx.partDatas)
    for (const sr of kids(pd, "section-ref")) {
      const ref = sr.getAttribute("section");
      if (!lineCountFor.has(ref)) lineCountFor.set(ref, kids(sr, "line").length);
    }

  for (const section of ctx.sections) {
    const id = section.getAttribute("id");
    const ranges = kids(section, "line-repeat").map((lr) => ({
      first: num(lr, "first"),
      last: num(lr, "last"),
    }));

    for (const r of ranges) {
      if (r.first > r.last)
        err(`<line-repeat first="${r.first}" last="${r.last}"> in section "${id}": first is after last`);
      const lines = lineCountFor.get(id);
      // A section no part references has no line count to check against.
      if (lines !== undefined && r.last > lines)
        err(`<line-repeat last="${r.last}"> in section "${id}" exceeds its ${lines} line(s)`);
    }

    for (let i = 0; i < ranges.length; i++)
      for (let j = i + 1; j < ranges.length; j++) {
        const a = ranges[i];
        const b = ranges[j];
        if (a.first === b.first && a.last === b.last) {
          err(`two <line-repeat> elements in section "${id}" cover the identical range ${a.first}-${a.last}; combine them into one with a higher times`);
          continue;
        }
        const disjoint = a.last < b.first || b.last < a.first;
        const nested =
          (a.first <= b.first && b.last <= a.last) ||
          (b.first <= a.first && a.last <= b.last);
        if (!disjoint && !nested)
          err(`<line-repeat> ranges ${a.first}-${a.last} and ${b.first}-${b.last} in section "${id}" partially overlap`);
      }
  }
}

function checkAlignedText(ctx, err, warn) {
  for (const name of ["annotation", "composer", "lyricist", "arranger"])
    for (const parent of descendants(ctx.score, name)) {
      const runs = kids(parent, "text");
      const seen = new Set();
      for (const t of runs) {
        const align = t.getAttribute("align");
        if (seen.has(align))
          err(`<${name}> has more than one <text align="${align}">`);
        seen.add(align);
      }
      if (runs.length && ownText(parent).trim())
        warn(`<${name}> has <text> children, so its sibling text is discarded`);
    }
}

// Lines, measures, and what a measure may hold - the shape a text part's data
// and a notated part's data each have to have.
function checkPartDataShape(ctx, err, warn) {
  for (const pd of ctx.partDatas) {
    const part = ctx.partById.get(pd.getAttribute("part"));
    const type = typeOf(part);
    const text = isText(type);
    const allowed = MEASURE_CHILDREN[text ? type : "notated"];

    for (const sr of kids(pd, "section-ref")) {
      kids(sr, "line").forEach((line, i) => {
        if (num(line, "number") !== i + 1)
          err(`line number ${line.getAttribute("number")} does not match its position ${i + 1}`);
      });

      for (const line of descendants(sr, "line")) {
        kids(line, "measure").forEach((measure, j) => {
          if (line.parentNode.localName !== "variation" && num(measure, "number") !== j + 1)
            err(`measure number ${measure.getAttribute("number")} does not match its position ${j + 1}`);

          for (const child of els(measure))
            if (!allowed.includes(child.localName))
              err(`<${child.localName}> is not valid in a measure of a ${type} part`);

          const inherits = ["ending", "variation"].includes(line.parentNode.localName) && els(measure).length === 0;
          if (!text && !inherits && beats(measure).length === 0)
            err("a measure in a pitched or unpitched part holds no beats");
        });
      }

      // Notes
      for (const note of descendants(sr, "note")) {
        const pitch = note.getAttribute("pitch");
        if (type === "pitched" && note.hasAttribute("sound"))
          err(`note in pitched part "${pd.getAttribute("part")}" carries sound instead of pitch`);
        if (type === "unpitched" && note.hasAttribute("pitch"))
          err(`note in unpitched part "${pd.getAttribute("part")}" carries pitch instead of sound`);
        if (note.hasAttribute("octave")) {
          if (note.hasAttribute("sound"))
            warn("octave on a note that uses sound has no effect and is discarded");
          else if (pitch && THAI_OCTAVE_MODIFIER.test(pitch))
            warn(`octave alongside the Thai modifier in pitch="${pitch}" is redundant and ignored`);
        }
      }

    }
  }
}

function checkExits(ctx, err, warn) {
  const lineCounts = new Map();
  for (const pd of ctx.partDatas)
    for (const sr of kids(pd, "section-ref"))
      lineCounts.set(sr.getAttribute("section"), kids(sr, "line").length);

  for (const section of ctx.sections) {
    const id = section.getAttribute("id");
    const lineCount = lineCounts.get(id) ?? 0;
    const exits = new Map();
    for (const exit of kids(section, "exit")) {
      const afterLine = num(exit, "after-line");
      if (afterLine < 1 || afterLine >= lineCount)
        err(`section "${id}": exit must name a line before the last line`);
      if (!kid(exit, "annotation")?.textContent.trim()) err(`section "${id}": exit needs a printed cue`);
      const repeats = kids(section, "line-repeat");
      if (repeats.some((r) => num(r, "first") <= afterLine && afterLine < num(r, "last")))
        err(`section "${id}": exit after line ${afterLine} is inside a line repeat`);
      else if (repeats.some((r) => num(r, "last") === afterLine))
        warn(`section "${id}": cue after line ${afterLine} applies after the line repeat finishes`);
      for (const pass of checkPassList(exit, ctx.passCount.get(id) ?? 1n, err)) {
        if (exits.has(pass)) err(`section "${id}" has multiple exits on run ${pass}`);
        exits.set(pass, afterLine);
      }
    }
    ctx.exits.set(id, exits);
  }
}

function checkEndingsAndSpans(ctx, err, warn) {
  for (const pd of ctx.partDatas)
    for (const sr of kids(pd, "section-ref")) {
      const text = isText(typeOf(ctx.partById.get(pd.getAttribute("part"))));
      const id = sr.getAttribute("section");
      const total = ctx.passCount.get(id) ?? 1n;
      const lines = kids(sr, "line");
      const byNumber = new Map(lines.map((line) => [num(line, "number"), line]));
      const exits = ctx.exits.get(id) ?? new Map();
      const overridesByPass = new Map(Array.from(exits.keys(), (pass) => [pass, new Map()]));

      for (const variation of els(sr).filter((node) => ["ending", "variation"].includes(node.localName))) {
        const legacy = variation.localName === "ending";
        const passes = checkPassList(variation, total, err);
        if (legacy && total <= 1n) err(`<ending> in section "${id}", which has only one run`);
        const replacements = kids(variation, "line");
        const numbers = replacements.map((line) => num(line, "number"));
        if (numbers.some((n, i) => i > 0 && (legacy ? n !== numbers[i - 1] + 1 : n <= numbers[i - 1])))
          err(`<${variation.localName}> lines must have ascending original numbers without repeats`);
        if (legacy && numbers.at(-1) !== lines.length)
          err("<ending> must end on the last line");
        for (const line of replacements) {
          const number = num(line, "number");
          const original = byNumber.get(number);
          if (!original) {
            err(`<${variation.localName}> refers to missing line ${number}`);
            continue;
          }
          const baseMeasures = kids(original, "measure");
          const measures = kids(line, "measure");
          if (legacy && measures.length !== baseMeasures.length) err(`<ending> line ${number} has the wrong measure count`);
          let previous = 0;
          for (const measure of measures) {
            const index = num(measure, "number");
            if (index <= previous || index > baseMeasures.length)
              err(`<${variation.localName}> line ${number} has out-of-order or missing measure ${index}`);
            previous = index;
            const base = baseMeasures[index - 1];
            if (!text && base && els(measure).length && beats(measure).length !== beats(base).length)
              err(`<${variation.localName}> line ${number} measure ${index} has the wrong beat count`);
            for (const pass of passes) {
              if (number > (exits.get(pass) ?? Infinity))
                err(`section "${id}" run ${pass}: replacement at line ${number} is after the exit`);
              if (!overridesByPass.has(pass)) overridesByPass.set(pass, new Map());
              const overrides = overridesByPass.get(pass);
              const key = `${number}:${index}`;
              if (overrides.has(key)) err(`two variations cover line ${number} measure ${index} on run ${pass}`);
              if (els(measure).length || (legacy && text)) overrides.set(key, measure);
              else if (!overrides.has(key)) overrides.set(key, base);
            }
          }
        }
      }

      let basePass = 1n;
      while (overridesByPass.has(basePass)) basePass++;
      if (basePass <= total) overridesByPass.set(basePass, new Map());
      for (const [pass, override] of overridesByPass) {
        const afterLine = exits.get(pass) ?? lines.length;
        const effectiveMeasures = (line) => kids(line, "measure")
          .map((measure) => override.get(`${num(line, "number")}:${num(measure, "number")}`) ?? measure);
        const played = lines.slice(0, afterLine).flatMap(effectiveMeasures);
        const skipped = lines.slice(afterLine).flatMap(effectiveMeasures);
        for (const kind of ["bow", "parenthesis", "link"]) {
          let open = false;
          for (const measure of played)
            for (const marker of inOrder(measure, kind)) {
              if (marker.getAttribute("type") === "start") {
                if (open) err(`a ${kind} span opens on run ${pass} while another is still open`);
                open = true;
              } else {
                if (!open) err(`a ${kind} stop on run ${pass} closes no open span`);
                open = false;
              }
            }
          if (open) {
            const next = skipped.flatMap((measure) => inOrder(measure, kind))[0];
            if (next?.getAttribute("type") === "stop")
              warn(`section "${id}" run ${pass}: early exit shortens a ${kind} span`);
            else err(`a ${kind} span is left open at the end of run ${pass} of section "${id}"`);
          }
        }
      }
    }
}

function checkCrossPartAgreement(ctx, err) {
  const bySection = new Map();
  for (const pd of ctx.partDatas) {
    const part = ctx.partById.get(pd.getAttribute("part"));
    const text = isText(typeOf(part));
    for (const sr of kids(pd, "section-ref")) {
      const id = sr.getAttribute("section");
      if (!bySection.has(id)) bySection.set(id, []);
      bySection.get(id).push({ sr, text, part: pd.getAttribute("part") });
    }
  }

  for (const [id, refs] of bySection) {
    if (refs.length < 2) continue;
    // Text rows share line and measure counts but cannot establish beat counts.
    const first = refs.find((ref) => !ref.text) ?? refs[0];
    const firstLines = kids(first.sr, "line");

    for (const other of refs) {
      if (other === first) continue;
      const otherLines = kids(other.sr, "line");
      if (otherLines.length !== firstLines.length) {
        err(`section "${id}": part "${other.part}" has ${otherLines.length} line(s) where part "${first.part}" has ${firstLines.length}`);
        continue;
      }
      firstLines.forEach((line, i) => {
        const a = kids(line, "measure");
        const b = kids(otherLines[i], "measure");
        if (a.length !== b.length) {
          err(`section "${id}" line ${i + 1}: part "${other.part}" has ${b.length} measure(s) where part "${first.part}" has ${a.length}`);
          return;
        }
        // A text part's measures hold items rather than beats, so neither
        // kind takes part in the beat-count comparison on either side.
        if (first.text || other.text) return;
        a.forEach((measure, j) => {
          if (beats(measure).length !== beats(b[j]).length)
            err(`section "${id}" line ${i + 1} measure ${j + 1}: part "${other.part}" has ${beats(b[j]).length} beat(s) where part "${first.part}" has ${beats(measure).length}`);
        });
      });
    }
  }
}

// Every chord item claims a beat, so a chord measure may hold no more items
// than the notated parts give that measure. Below that ceiling a chord part is
// as free of the beat grid as a lyric part - see chord.md's "Counting against
// the music". A section no notated part references has no beat count to read,
// and nothing to check against.
function checkChordCounts(ctx, err) {
  const chordParts = new Set(
    ctx.parts.filter((p) => typeOf(p) === "chord").map((p) => p.getAttribute("id")),
  );
  if (chordParts.size === 0) return;

  // section id -> per line, per measure, the beat count. section-ref's own
  // agreement rule makes any one notated part as good a source as another,
  // and an <ending> has to match the line it replaces on beat count too, so
  // the base lines settle it for every pass.
  const beatGrid = new Map();
  for (const pd of ctx.partDatas) {
    if (isText(typeOf(ctx.partById.get(pd.getAttribute("part"))))) continue;
    for (const sr of kids(pd, "section-ref")) {
      const id = sr.getAttribute("section");
      if (beatGrid.has(id)) continue;
      beatGrid.set(
        id,
        kids(sr, "line").map((line) => kids(line, "measure").map((m) => beats(m).length)),
      );
    }
  }

  for (const pd of ctx.partDatas) {
    const partId = pd.getAttribute("part");
    if (!chordParts.has(partId)) continue;
    for (const sr of kids(pd, "section-ref")) {
      const id = sr.getAttribute("section");
      const grid = beatGrid.get(id);
      if (!grid) continue;

      const check = (line, where) => {
        const row = grid[num(line, "number") - 1];
        if (!row) return;
        kids(line, "measure").forEach((measure) => {
          const i = num(measure, "number") - 1;
          const beatCount = row[i];
          const items = els(measure).length;
          if (beatCount !== undefined && items > beatCount)
            err(`section "${id}" ${where} measure ${i + 1}: chord part "${partId}" has ${items} item(s) where the measure has ${beatCount} beat(s)`);
        });
      };

      for (const line of kids(sr, "line")) check(line, `line ${line.getAttribute("number")}`);
      for (const ending of els(sr).filter((node) => ["ending", "variation"].includes(node.localName)))
        for (const line of kids(ending, "line"))
          check(line, `<ending> line ${line.getAttribute("number")}`);
    }
  }
}

// Independent of one another - each reads only ctx and its own local state -
// so this list is the whole of what a document is checked against, run in
// the order the conformance page collects them.
const RULES = [
  checkIdsAndReferences,
  checkRepeatsHaveSections,
  checkPlays,
  checkDirections,
  checkInstruments,
  checkStacks,
  checkLineRepeats,
  checkAlignedText,
  checkPartDataShape,
  checkExits,
  checkEndingsAndSpans,
  checkCrossPartAgreement,
  checkChordCounts,
];

function checkRules(doc) {
  const errors = [];
  const warnings = [];
  const err = (m) => errors.push(m);
  const warn = (m) => warnings.push(m);

  const score = doc.documentElement;
  if (!score || score.namespaceURI !== NS) {
    err(`root is not a <thai-score> in ${NS}`);
    return { errors, warnings };
  }

  const versionWarning = getVersionWarning(score.getAttribute("version"));
  if (versionWarning) warn(versionWarning);

  const structure = kid(score, "structure");
  const ensemble = kid(score, "ensemble");
  if (!structure || !ensemble) return { errors, warnings };

  const ctx = buildContext(score, structure, ensemble);
  if (descendants(score, "ending").length) warn(legacyEndingWarning);
  for (const rule of RULES) rule(ctx, err, warn);

  return { errors, warnings };
}

// ------------------------------------------------------------------ the runner

function schemaCheck(file, schema = SCHEMA) {
  try {
    execFileSync("xmllint", ["--noout", "--relaxng", schema, file], {
      stdio: ["ignore", "ignore", "pipe"],
    });
    return null;
  } catch (e) {
    const out = (e.stderr?.toString() ?? "").trim();
    return out.split("\n").find((l) => l.includes("Relax-NG") || l.includes(file)) ?? "does not validate";
  }
}

// The description each invalid file carries, so a failure report says what the
// file was meant to demonstrate.
function purpose(source) {
  return source.match(/<!--\s*INVALID:\s*([\s\S]*?)-->/)?.[1].replace(/\s+/g, " ").trim();
}

if (!existsSync(SCHEMA) || FROZEN_SCHEMAS.length === 0 || !existsSync(CORPUS)) {
  console.error("Run this from the repository root.");
  process.exit(1);
}

try {
  execFileSync("xmllint", ["--version"], { stdio: "ignore" });
} catch {
  console.error("xmllint is not on PATH. It ships with macOS and comes from libxml2-utils on Debian and Ubuntu.");
  process.exit(1);
}

// --explain shows expected warnings and explains why invalid fixtures were rejected.
const explain = process.argv.includes("--explain");

const parser = new DOMParser({
  onError: () => {}, // well-formedness surfaces through xmllint instead
});
const failures = [];
let checked = 0;
let warned = 0;

for (const expectation of ["valid", "invalid"]) {
  const dir = join(CORPUS, expectation);
  if (!existsSync(dir)) continue;

  for (const name of readdirSync(dir).filter((n) => n.endsWith(".txml")).sort()) {
    const file = join(dir, name);
    const source = readFileSync(file, "utf8");
    checked++;

    const schemaError = schemaCheck(file);
    // Rolling-schema guarantee: a document a frozen grammar accepts is never
    // rejected by 1.x, valid or invalid. Rules outside the grammar are checked
    // separately.
    if (schemaError) {
      for (const frozen of FROZEN_SCHEMAS) {
        if (!schemaCheck(file, frozen)) {
          failures.push({
            file,
            reason: `schema: accepted by the frozen ${frozen.match(/-(\d+\.\d+)\.rng$/)[1]} grammar but rejected by 1.x (${schemaError})`,
          });
        }
      }
    }
    const doc = parser.parseFromString(source, "text/xml");
    const { errors, warnings } = doc?.documentElement
      ? checkRules(doc)
      : { errors: ["not well-formed XML"], warnings: [] };

    if (expectation === "valid") {
      if (schemaError) failures.push({ file, reason: `schema: ${schemaError}` });
      for (const e of errors) failures.push({ file, reason: `rules: ${e}` });
      const expectedWarnings = Array.from(
        source.matchAll(/<!--\s*EXPECT-WARNING:\s*(\S.*?)\s*-->/g),
        ([, fragment]) => fragment,
      );
      for (const warning of warnings) {
        const index = expectedWarnings.findIndex((fragment) => warning.includes(fragment));
        if (index === -1) {
          failures.push({ file, reason: `unexpected warning: ${warning}` });
          continue;
        }
        expectedWarnings.splice(index, 1);
        warned++;
        if (explain) console.log(`  expected warning  ${name}: ${warning}`);
      }
      for (const fragment of expectedWarnings) {
        failures.push({ file, reason: `missing expected warning: ${fragment}` });
      }
    } else if (!schemaError && errors.length === 0) {
      failures.push({
        file,
        reason: `expected to be rejected, but both layers accepted it — ${purpose(source) ?? "no description"}`,
      });
    } else if (explain) {
      const layer = schemaError ? "schema" : "rules ";
      console.log(`  ${layer}  ${name}`);
      console.log(`           want: ${purpose(source) ?? "no description"}`);
      console.log(`           got:  ${schemaError ?? errors[0]}`);
      if (errors.length > 1) console.log(`           (+${errors.length - 1} more)`);
    }
  }
}

if (failures.length === 0) {
  console.log(
    `${checked} corpus file(s) behaved as expected${warned ? `, ${warned} expected warning(s)` : ""}.`,
  );
  process.exit(0);
}

let current = null;
for (const { file, reason } of failures) {
  if (file !== current) console.error(`\n${(current = file)}`);
  console.error(`  ${reason}`);
}
console.error(`\n${failures.length} corpus failure(s).`);
process.exit(1);
