---
title: <measure>
description: "A single measure (ห้อง) holding one part's notes and rests, or its words or chord symbols. Every notated part agrees on how many beats a given measure has."
---

A `<measure>` holds one part’s music for one measure (ห้อง). Its contents depend on whether the part carries instrumental notation, lyrics, or chord symbols.

## Parent

[`<line>`](/en/reference/elements/line/)

## Attributes

| Attribute | Required | Type | Description |
|-----------|----------|------|-------------|
| `number` | Yes | integer | 1-based measure number within the containing `<line>`. |
| `id` | No | token | Optional identifier, unique among all `<measure>` elements in the document. Exists for a [foreign-namespace extension](/en/reference/elements/thai-score/#extensions) to reference; ThaiMusicXML itself does not use it. |

## Children

In a pitched or unpitched part, a sequence of [`<note>`](/en/reference/elements/note/), [`<rest>`](/en/reference/elements/rest/), and [`<group>`](/en/reference/elements/group/) elements, optionally interspersed with [`<bow>`](/en/reference/elements/bow/), [`<parenthesis>`](/en/reference/elements/parenthesis/), and [`<link>`](/en/reference/elements/link/) markers.

In a lyric part, a sequence of [`<syllable>`](/en/reference/elements/syllable/) and `<rest>` elements, and nothing else. In a chord part, a sequence of [`<chord>`](/en/reference/elements/chord/) and `<rest>` elements. See [`<part>`](/en/reference/elements/part/#part-types).

## Beats

In an instrumental part, count the `<note>`, `<rest>`, and `<group>` elements directly inside the measure. Each counts as one beat. Notes and rests inside a [group](/en/reference/elements/group/) subdivide its beat.

`<bow>`, `<parenthesis>`, and `<link>` are zero-duration markers. They occupy no beat and do not affect the count.

How many beats a measure has depends on the piece. Four is the common pattern.

At a fixed tempo, every measure lasts the same time. A five-beat measure divides that time into five equal parts and a four-beat measure into four. See [the tempo unit](/en/reference/elements/bpm/#the-unit-being-counted).

The last slot falls on the beat, even when that slot holds a rest. The last beat falls at the end of the measure. See [where the notes in a group fall](/en/reference/elements/group/#where-the-children-fall).

Corresponding measures in the notated parts cover the same span of time and must have the same beat count. One instrument may play four notes while another plays one note, two rests, and a group with three children. Both measures contain four beats.

The two text parts are outside this. A lyric measure holds as many items as the words need, so it has no beat count to agree on, and the item count is instead what decides how the syllables sit in the cell. A chord measure holds one item per beat it claims, flushed against the end of the measure, so its count is capped by the beat count but never sets it. See [`<syllable>`](/en/reference/elements/syllable/#counting) and [`<chord>`](/en/reference/elements/chord/#counting).

## Numbering

Measure numbers are local to the containing `<line>`. They start at `1` for each line and increase by one for each measure.

## Example

```xml
<measure number="1">
  <note pitch="ด"/><note pitch="ร"/><note pitch="ม"/><note pitch="ร"/>
</measure>
```

## Conformance

- In a regular line, `number` matches the measure’s position, starting at 1. A variation uses the original measure numbers and may omit unchanged measures. Write measures in ascending order.
- Corresponding measures across all parts referencing the same section must have the same beat count. Lyric and chord parts are excluded from this. See [`<section-ref>`](/en/reference/elements/section-ref/#conformance).
- A measure's children must match its part's `type`: `<note>`, `<rest>`, and `<group>` in a pitched or unpitched part, `<syllable>` and `<rest>` in a lyric part, `<chord>` and `<rest>` in a chord part.
- A chord measure must not hold more items than the measure has beats.
- Outside an `<variation>`, a measure in a pitched or unpitched part must hold at least one `<note>`, `<rest>`, or `<group>`. In a variation, an omitted or empty measure inherits the original. A lyric measure may be empty, meaning nothing is sung there, and a chord measure may be empty, meaning the chord already sounding carries on.
- `id`, when present, must be unique among all `<measure>` elements in the document.
