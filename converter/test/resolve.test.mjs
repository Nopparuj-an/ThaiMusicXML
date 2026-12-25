// Copyright 2026 Nopparuj Ananvoranich
// SPDX-License-Identifier: Apache-2.0

// Structural resolution: pass counts, line-repeat expansion, ending
// substitution, and rest folding. See reference/conversion in the docs for
// the policy under test.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolve } from "../src/resolve.mjs";
import { NS, VERSION } from "../../renderer/src/parse.mjs";

const corpus = (name) =>
  readFileSync(
    path.join(path.dirname(fileURLToPath(import.meta.url)), "../../public/corpus/valid", name),
    "utf8",
  );

const score = (body, { partAttrs = "", structure = `<section id="s1" name="s1"/>` } = {}) =>
  `<?xml version="1.0" encoding="UTF-8"?>
<thai-score xmlns="${NS}" version="1.0">
  <header><title>ทดสอบ</title></header>
  <structure>${structure}</structure>
  <ensemble><part id="P1"${partAttrs}/></ensemble>
  <part-data part="P1">
    <section-ref section="s1">${body}</section-ref>
  </part-data>
</thai-score>`;

const num = (f) => f.n / f.d;
const pitches = (notes) => notes.map((n) => n.rest ? "-" : n.pitch);

test("conversion uses the same best-effort reading for playback order and notes", () => {
  const warnings = [];
  const futureVersion = `1.${Number(VERSION.split(".")[1]) + 1}`;
  const source = score('<line number="1"><measure number="1"><note pitch="ด"/></measure></line>', {
    structure: '<direction><bpm>90<future-mark>120</future-mark></bpm></direction><section id="s1"/>',
  }).replace(`${NS}" version="1.0"`, `${NS}" version="${futureVersion}"`);
  const doc = resolve(source, { warn: (m) => warnings.push(m) });

  assert.equal(doc.playOrder[0].bpm, 90);
  assert.deepEqual(pitches(doc.unroll("P1").notes), ["ด"]);
  assert.deepEqual(warnings.map((warning) => warning.split(";")[0]), [
    `ThaiMusicXML version "${futureVersion}" is newer than supported version "${VERSION}"`,
    "skipping unsupported <future-mark> inside <bpm>",
  ]);
});

test("line-repeat ranges expand nested, in document order", () => {
  const doc = resolve(corpus("line-repeats.txml"));
  const [item] = doc.playOrder.filter((i) => i.kind === "section");
  assert.equal(item.totalPasses, 1);

  const { passes } = doc.resolveSection("P1", "s1", item.totalPasses);
  const order = pitches(passes[0].notes).filter((_, i) => i % 2 === 0); // one pitch per line is enough to see the order
  assert.deepEqual(order, [
    "ด", "ม", "ล", "ม", "ล", "ม", "ล", "ดํ", // first pass of the outer [1,4] range
    "ด", "ม", "ล", "ม", "ล", "ม", "ล", "ดํ", // second pass of the outer range
    "ซ", "ซ", // the disjoint [5,5] range, twice
  ]);
});

test("nested <repeat> restarts local run counting", () => {
  const doc = resolve(corpus("repeats-and-endings.txml"));
  const items = doc.playOrder.filter((i) => i.kind === "section");
  assert.deepEqual(items.map((i) => i.pass), [1, 2, 1, 2]);
  assert.ok(items.every((i) => i.totalPasses === 2));
});

test("a <repeat> around two sections plays them A B A B, not A A B B", () => {
  // <repeat>'s own page: "Wrapping two sections repeats the pair together, so
  // A B A B". playOrder expands the repeat rather than carrying a multiplier,
  // which is the only way to say that.
  const doc = resolve(`<?xml version="1.0" encoding="UTF-8"?>
<thai-score xmlns="https://thaimusicxml.anan.ovh/ns/1" version="1.0">
  <header><title>ทดสอบ</title></header>
  <structure><repeat times="2"><section id="s1"/><section id="s2"/></repeat></structure>
  <ensemble><part id="P1"/></ensemble>
  <part-data part="P1">
    <section-ref section="s1"><line number="1"><measure number="1"><note pitch="ด"/></measure></line></section-ref>
    <section-ref section="s2"><line number="1"><measure number="1"><note pitch="ร"/></measure></line></section-ref>
  </part-data>
</thai-score>`);

  const sections = doc.playOrder.filter((i) => i.kind === "section");
  assert.deepEqual(
    sections.map((i) => `${i.id}:${i.pass}`),
    ["s1:1", "s2:1", "s1:2", "s2:2"],
    "the pair repeats together, both sections use the enclosing repeat's runs",
  );
  assert.deepEqual(pitches(doc.unroll("P1").notes), ["ด", "ร", "ด", "ร"]);
});

test("<play> plays a section again without a second copy of its music", () => {
  // ABA form: s1 is declared once, played once where it is declared and once
  // more through <play>, and both written occurrences use run 1.
  const doc = resolve(`<?xml version="1.0" encoding="UTF-8"?>
<thai-score xmlns="https://thaimusicxml.anan.ovh/ns/1" version="1.0">
  <header><title>ทดสอบ</title></header>
  <structure><section id="s1"/><section id="s2"/><play section="s1"/></structure>
  <ensemble><part id="P1"/></ensemble>
  <part-data part="P1">
    <section-ref section="s1"><line number="1"><measure number="1"><note pitch="ด"/></measure></line></section-ref>
    <section-ref section="s2"><line number="1"><measure number="1"><note pitch="ร"/></measure></line></section-ref>
  </part-data>
</thai-score>`);

  const sections = doc.playOrder.filter((i) => i.kind === "section");
  assert.deepEqual(sections.map((i) => `${i.id}:${i.pass}`), ["s1:1", "s2:1", "s1:1"]);
  assert.equal(sections[0].totalPasses, 1, "the return has a separate run count");
  assert.deepEqual(pitches(doc.unroll("P1").notes), ["ด", "ร", "ด"]);
});

test("a variation applies on the same local run each time the inner repeat re-enters", () => {
  const doc = resolve(corpus("repeats-and-endings.txml"));
  const { notes } = doc.unroll("P1");
  const closings = [4, 12, 20, 28].map((i) => pitches(notes.slice(i, i + 4)));
  assert.deepEqual(closings, [
    ["ล", "ซ", "ม", "ร"], ["ล", "ม", "ร", "ด"],
    ["ล", "ซ", "ม", "ร"], ["ล", "ม", "ร", "ด"],
  ]);
});

test("a sparse variation inherits its neighbours and an exit advances every part together", () => {
  const doc = resolve(corpus("variation-and-exit.txml"));
  const { notes, measureBoundaries } = doc.unroll("P1", { timing: "arrival" });
  const spare = doc.unroll("P2", { timing: "arrival" });
  assert.deepEqual(measureBoundaries, spare.measureBoundaries);
  assert.equal(measureBoundaries.length, 9);
  assert.deepEqual(pitches(notes.filter((note) => !note.rest)),
    ["ด", "ร", "ม", "ซ", "ล", "ท", "ด", "ร", "ดํ", "ด", "ร", "ม", "ซ", "ล", "ท"]);
  assert.equal(num(spare.notes[0].onset), 21);
});

test("a repeated return uses its own run-2 variation", () => {
  const source = corpus("variation-and-exit.txml").replace(
    '<play section="A"/>', '<repeat><play section="A"/></repeat>',
  );
  const doc = resolve(source);
  const runs = doc.playOrder.filter((item) => item.id === "A").map((item) => item.pass);
  assert.deepEqual(runs, [1, 2, 1, 2]);
  assert.equal(doc.unroll("P1").measureBoundaries.length, 11);
});

test("an exit closes a mute span whose written stop is in the skipped tail", () => {
  const source = corpus("variation-and-exit.txml")
    .replace('<measure number="1"><note pitch="ด"/>', '<measure number="1"><parenthesis type="start" mute="true"/><note pitch="ด"/>')
    .replace('<measure number="1"><note pitch="ล"/><rest/><note pitch="ท"/><rest/>',
      '<measure number="1"><parenthesis type="stop"/><note pitch="ล"/><rest/><note pitch="ท"/><rest/>');
  const warnings = [];
  const doc = resolve(source, { warn: (warning) => warnings.push(warning) });
  const { passes } = doc.resolveSection("P1", "A", 2);
  assert.deepEqual(pitches(passes[0].notes.filter((note) => !note.rest && !note.muted)), ["ล", "ท"]);
  assert.deepEqual(pitches(passes[1].notes.filter((note) => !note.rest && !note.muted)), []);
  assert.match(warnings.join("\n"), /run 2: early exit shortens a parenthesis span/);
});

test("an empty measure in a notated part's <ending> inherits the base line's own measure", () => {
  // ending-inherits-empty-measure.txml: line 2 has two measures (ม ซ / ล ท).
  // Pass 2's ending leaves measure 1 empty (unchanged - inherits ม ซ from the
  // base line) and only overrides measure 2 (ล ดํ instead of ล ท).
  const doc = resolve(corpus("ending-inherits-empty-measure.txml"));
  const { passes } = doc.resolveSection("P1", "s1", 2);
  assert.deepEqual(pitches(passes[0].notes).slice(2), ["ม", "ซ", "ล", "ท"]); // pass 1: base line 2 unchanged
  assert.deepEqual(pitches(passes[1].notes).slice(2), ["ม", "ซ", "ล", "ดํ"]); // pass 2: measure 1 inherited, measure 2 overridden
});

test("unroll() concatenates every pass in playback order", () => {
  const doc = resolve(corpus("repeats-and-endings.txml"));
  const { notes } = doc.unroll("P1");
  assert.equal(notes.length, 4 * 8); // 4 passes, 2 lines of 4 notes each
  assert.equal(num(notes[0].onset), 0);
  assert.equal(num(notes[8].onset), 8); // second pass starts right after the first
});

test("unroll() advances a part's cursor through a section it leaves out entirely, staying aligned with the parts that do play it", () => {
  // section-omitted-by-part.txml: P2 (ฆ้องวงใหญ่) has no <section-ref> for
  // s2 - it sits out ท่อน 2 entirely, a documented-valid way to be silent for
  // a whole section (see section-ref.md). Before this was fixed, P2's cursor
  // simply didn't advance for s2, so its own s1 content (the only thing it
  // plays) looked fine in isolation, but a hypothetical part with content
  // *after* s2 would land its notes a whole section too early. Pin the
  // cursor/measure-boundary math itself instead, since P1 (which does have
  // both sections) is the reference this alignment is checked against.
  const doc = resolve(corpus("section-omitted-by-part.txml"));
  const p1 = doc.unroll("P1");
  const p2 = doc.unroll("P2");
  // P1 plays s1 (measure 1) then s2 (measure 2); P2 plays only s1's measure,
  // so it must end up with the same two-measure grid as P1, silent in s2's.
  assert.deepEqual(
    p1.measureBoundaries.map(num),
    p2.measureBoundaries.map(num),
  );
  // P2 contributes no notes for s2's span - it's a real silence, left for
  // to-musicxml.mjs's recut() to fill as a rest, not a note this layer
  // fabricates.
  assert.equal(p2.notes.length, 2);
  assert.ok(p2.notes.every((n) => num(n.onset) < num(p1.measureBoundaries[0])));
});

test("a <rest> extends the previous note rather than sounding as silence", () => {
  const doc = resolve(
    score(`<line number="1"><measure number="1">
      <note pitch="ด"/><rest/><rest/><note pitch="ร"/>
    </measure></line>`),
  );
  const { passes } = doc.resolveSection("P1", "s1", 1);
  const notes = passes[0].notes;
  assert.equal(notes.length, 2);
  assert.equal(notes[0].pitch, "ด");
  assert.equal(num(notes[0].duration), 3); // one slot of its own plus two absorbed rests
  assert.equal(notes[1].pitch, "ร");
  assert.equal(num(notes[1].duration), 1);
});

test("a rest before any note in its measure is a real silence", () => {
  const doc = resolve(
    score(`<line number="1"><measure number="1"><rest/><note pitch="ด"/></measure></line>`),
  );
  const notes = doc.resolveSection("P1", "s1", 1).passes[0].notes;
  assert.equal(notes[0].rest, true);
  assert.equal(notes[1].pitch, "ด");
});

test("note extension does not cross a measure boundary", () => {
  const doc = resolve(
    score(
      `<line number="1">
        <measure number="1"><note pitch="ด"/><rest/><rest/><rest/></measure>
        <measure number="2"><rest/><note pitch="ร"/></measure>
      </line>`,
    ),
  );
  const notes = doc.resolveSection("P1", "s1", 1).passes[0].notes;
  assert.equal(notes[0].pitch, "ด");
  assert.equal(num(notes[0].duration), 4); // capped at the end of measure 1
  assert.equal(notes[1].rest, true); // measure 2's leading rest does not tie back to it
  assert.equal(num(notes[1].duration), 1);
  assert.equal(notes[2].pitch, "ร");
});

test("a note is marked openEnded only when nothing - not even a sibling - capped it short of its own measure's end", () => {
  const doc = resolve(
    score(
      `<line number="1"><measure number="1">
        <note pitch="ด"/><note pitch="ร"/><rest/><rest/>
      </measure></line>`,
    ),
  );
  const notes = doc.resolveSection("P1", "s1", 1).passes[0].notes;
  // ด's own row closes it immediately (ร follows with no gap) - not open-ended,
  // regardless of what resolve.mjs's own duration math says about it.
  assert.equal(notes[0].pitch, "ด");
  assert.ok(!notes[0].openEnded);
  // ร absorbs the trailing rests and reaches the barline with nothing left
  // to cap it - this is exactly the note a downbeat-shifted export might let
  // claim more room; resolve.mjs itself still stops its duration dead at the
  // barline (4), leaving the decision to whoever applies the shift.
  assert.equal(notes[1].pitch, "ร");
  assert.equal(notes[1].openEnded, true);
  assert.equal(num(notes[1].duration), 3);
});

test("a sibling attack still closes an otherwise open-ended note, so it isn't marked openEnded", () => {
  const doc = resolve(
    `<?xml version="1.0" encoding="UTF-8"?>
<thai-score xmlns="${NS}" version="1.0">
  <header><title>ทดสอบ</title></header>
  <structure><section id="s1" name="s1"/></structure>
  <ensemble>
    <part id="P1" stack="k" row="1"/>
    <part id="P2" stack="k" row="2"/>
  </ensemble>
  <part-data part="P1">
    <section-ref section="s1"><line number="1"><measure number="1">
      <note pitch="ฟ"/><rest/><rest/><rest/>
    </measure></line></section-ref>
  </part-data>
  <part-data part="P2">
    <section-ref section="s1"><line number="1"><measure number="1">
      <rest/><rest/><note pitch="ซ"/><rest/>
    </measure></line></section-ref>
  </part-data>
</thai-score>`,
  );
  const notes = doc.resolveSection("P1", "s1", 1).passes[0].notes;
  assert.equal(notes[0].pitch, "ฟ");
  assert.equal(num(notes[0].duration), 2); // capped at ซ's attack, not the barline
  assert.ok(!notes[0].openEnded); // a real cap, not an open-ended ring resolve.mjs merely stopped at the barline
});

test("a <group>'s last member lands on the beat; earlier members lead up to it", () => {
  // "ด (ร ม ซ)": the group replaces beat 2, so ซ (its last member) falls
  // where a plain note at beat 2 would, and ร, ม run up to it beforehand -
  // borrowing from ด's own decay rather than from a full beat of their own.
  // See group.md's "Where the children fall".
  const doc = resolve(
    score(
      `<line number="1"><measure number="1">
        <note pitch="ด"/><group><note pitch="ร"/><note pitch="ม"/><note pitch="ซ"/></group>
      </measure></line>`,
    ),
  );
  const notes = doc.resolveSection("P1", "s1", 1).passes[0].notes;
  assert.equal(notes.length, 4);
  assert.deepEqual(
    notes.map((n) => [n.pitch, num(n.onset), num(n.duration)]),
    [
      ["ด", 0, 1 / 3], // cut short: ร attacks before ด's beat would otherwise end
      ["ร", 1 / 3, 1 / 3],
      ["ม", 2 / 3, 1 / 3],
      ["ซ", 1, 1], // the last member: lands on the beat, then rings to the measure's end
    ],
  );
});

test("a pickup group after leading rests: only the group's own members are real silence", () => {
  // "- - - (ฟ ซ ล)": three rests, then a group in the last beat. Nothing has
  // sounded yet when the group's own leading member attacks, so ฟ is real
  // silence up to that point, not an extension of anything.
  const doc = resolve(
    score(
      `<line number="1"><measure number="1">
        <rest/><rest/><rest/><group><note pitch="ฟ"/><note pitch="ซ"/><note pitch="ล"/></group>
      </measure></line>`,
    ),
  );
  const notes = doc.resolveSection("P1", "s1", 1).passes[0].notes;
  assert.deepEqual(
    notes.map((n) => [n.rest ? "-" : n.pitch, num(n.onset), num(n.duration)]),
    [
      ["-", 0, 1],
      ["-", 1, 1],
      ["-", 2, 1 / 3], // cut short: ฟ attacks before beat 3's own rest would otherwise end
      ["ฟ", 7 / 3, 1 / 3],
      ["ซ", 8 / 3, 1 / 3],
      ["ล", 3, 1], // lands on beat 4, then rings to the measure's end
    ],
  );
});

test("a stacked row's decay is capped by the next attack in any row of its stack, not just its own", () => {
  // Reproduces example-khaek-borathes.txml's s2 measure 3. P2's ฟ absorbs two
  // trailing rests with nothing else written in its own row, so with no
  // sibling it would ring for a full extra beat past its own share. P1's
  // sibling row attacks partway through that window (ซ, the group's own
  // middle position) - a stack is one physical instrument (link.md), so ฟ's
  // decay stops mattering there instead of ringing on.
  const doc = resolve(
    `<?xml version="1.0" encoding="UTF-8"?>
<thai-score xmlns="${NS}" version="1.0">
  <header><title>ทดสอบ</title></header>
  <structure><section id="s1" name="s1"/></structure>
  <ensemble>
    <part id="P1" stack="k" row="1"/>
    <part id="P2" stack="k" row="2"/>
  </ensemble>
  <part-data part="P1">
    <section-ref section="s1"><line number="1"><measure number="1">
      <rest/><rest/><rest/>
      <group><rest/><note pitch="ซ"/><note pitch="ล"/></group>
    </measure></line></section-ref>
  </part-data>
  <part-data part="P2">
    <section-ref section="s1"><line number="1"><measure number="1">
      <rest/><rest/><rest/>
      <group><note pitch="ฟ"/><rest/><rest/></group>
    </measure></line></section-ref>
  </part-data>
</thai-score>`,
  );

  const p2Notes = doc.resolveSection("P2", "s1", 1).passes[0].notes;
  assert.deepEqual(
    p2Notes.map((n) => [n.rest ? "-" : n.pitch, num(n.onset), num(n.duration)]),
    [
      ["-", 0, 1],
      ["-", 1, 1],
      ["-", 2, 1 / 3],
      ["ฟ", 7 / 3, 1 / 3], // capped by P1's ซ, not left ringing to the measure's end
    ],
  );

  // P1 itself is unaffected: its own next note (ล) follows ซ with no gap, an
  // explicit choice a sibling's activity shouldn't override. Its group's own
  // leading rest is real silence too (nothing has sounded yet in P1 either).
  const p1Notes = doc.resolveSection("P1", "s1", 1).passes[0].notes;
  assert.deepEqual(
    p1Notes.map((n) => [n.rest ? "-" : n.pitch, num(n.onset), num(n.duration)]),
    [
      ["-", 0, 1],
      ["-", 1, 1],
      ["-", 2, 1 / 3],
      ["-", 7 / 3, 1 / 3],
      ["ซ", 8 / 3, 1 / 3],
      ["ล", 3, 1],
    ],
  );
});

test("a non-stacked part's decay is unaffected - only sibling rows of the same stack cap it", () => {
  const doc = resolve(
    score(
      `<line number="1"><measure number="1">
        <rest/><rest/><rest/><group><note pitch="ฟ"/><rest/><rest/></group>
      </measure></line>`,
    ),
  );
  const notes = doc.resolveSection("P1", "s1", 1).passes[0].notes;
  const flat = notes.find((n) => n.pitch === "ฟ");
  assert.equal(num(flat.duration), 5 / 3); // no stack, no sibling, no capping
});

test("authored playback spans use their onset measure and clip on repeat jumps", () => {
  const doc = resolve(score(`<line number="1">
    <measure number="1">
      <group><note pitch="ด" duration="1/3"/><rest/><note pitch="ร" duration="5"/></group>
      <rest/><rest/><rest/>
    </measure>
    <measure number="2"><rest/><note pitch="ม" duration="3"/></measure>
  </line>`, { structure: '<repeat times="2"><section id="s1"/></repeat>' }));

  const arrival = { timing: "arrival" };
  const { notes } = doc.unroll("P1", { ...arrival, playback: true });
  assert.deepEqual(notes.filter((note) => !note.rest).map((note) => note.duration), [
    { n: 1, d: 3 }, { n: 5, d: 1 }, { n: 1, d: 3 },
    { n: 1, d: 3 }, { n: 5, d: 1 }, { n: 6, d: 1 },
  ]);
  const staffNotes = doc.unroll("P1", arrival).notes.filter((note) => !note.rest);
  assert.deepEqual(staffNotes.at(-1).duration, { n: 2, d: 1 });
});
