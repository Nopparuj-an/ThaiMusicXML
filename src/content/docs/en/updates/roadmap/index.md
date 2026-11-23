---
title: Overview
description: "What ThaiMusicXML v1.x covers, what is deliberately out of scope, and what is planned for later versions."
---

## ThaiMusicXML v1.x

The [schema and corpus](/en/reference/schema/), SVG renderer, and [MusicXML and MIDI exporters](/en/reference/conversion/) are available today. You can try rendering and exporting scores in the [Playground](/en/playground/).

### Scope

- Core schema for Thai music representation (7-tone scales, 8-measure grid, ชั้น levels)
- Basic element support: notes, rests, measures, lines, sections, parts
- เนื้อร้อง on the grid, as a lyric part of `<syllable>` elements
- คอร์ด on the grid, as a chord part of `<chord>` symbols, for arrangements that have a harmony to write down

### Current limitations

Use free-form `<annotation>` text for performance details that have no dedicated markup.

- **หน้าทับ and percussion patterns.** [`<nathap>`](/en/reference/elements/nathap/) records which cycle a piece is set against, but the cycle itself is not modelled: nothing describes its length or its strokes, and nothing can be derived from the name. Instruments such as ตะโพน and กลองแขก are written out as unpitched parts as before.
- **Multiple verses.** A [lyric part](/en/reference/elements/part/#part-types) carries one set of words. A second verse over the same melody has to be written as a second lyric part, and nothing marks the two as alternatives to each other.
- **เอื้อน.** A [`<rest>`](/en/reference/elements/rest/) marks a slot where the singer can continue the previous vowel. ThaiMusicXML v1.x has no dedicated marker for เอื้อน or for the shape of the ornament.
- **Chord symbols as anything but text.** A [`<chord>`](/en/reference/elements/chord/) holds the symbol the arranger typed, and nothing in v1.x reads a root, a quality, or a bass note out of it. So nothing can transpose a chord part, check it, or search it by harmony, and neither export carries it: MusicXML's `<harmony>` needs the structure v1.x does not record, and MIDI has no chord-symbol event at all. See [Chord parts](/en/reference/conversion/#chord-parts).
- **Ornamentation.** Techniques such as กรอ have no dedicated markup. [`<group>`](/en/reference/elements/group/) covers subdivision, and a [`<link>`](/en/reference/elements/link/) span marks a run as one gesture, which is as near as v1.x comes to naming a สะบัด. Neither says which technique is meant.
- **Simultaneous pitches within one part.** A `<note>` carries one pitch, so คู่แปด and similar intervals cannot be written on a single line. Instruments that need more than one line split across a `stack` of parts instead.
- **ทาง.** [`<tuning>`](/en/reference/elements/tuning/) fixes what pitch ด sounds at, but there is no element for the ทาง a piece is played in.
- **Directions inside a section.** A [`<direction>`](/en/reference/elements/direction/) sits in `<structure>`, between sections, so tempo and ชั้น can only change at a section boundary. A piece that speeds up over its last two lines has to say so in an [`<annotation>`](/en/reference/elements/annotation/).
- **A variation on one play of a repeated line range.** [`<ending>`](/en/reference/elements/ending/) varies a pass of a *section*, so "ซ้ำ, เที่ยวสองลงจบอีกอย่าง" over a [`<line-repeat>`](/en/reference/elements/line-repeat/) range cannot be written as such. Writing the lines out a second time, with the variation, says the same music at the cost of the repeat bracket.

### Next steps

- Expand the corpus with real scores and examples that cover the current limitations.
- Improve validation, rendering, and export coverage using those examples.
- Gather feedback from musicians, arrangers, and tool authors.

---
