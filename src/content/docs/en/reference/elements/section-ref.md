---
title: <section-ref>
description: "Holds one part's music for a section the score's structure declared, as lines of measures, plus any variant endings."
---

The `<section-ref>` element references a section and contains its music data.

`<section>` in `<structure>` declares that the section exists. `<section-ref>` is where one part's notes for that section actually live.

## Parent

[`<part-data>`](/en/reference/elements/part-data/)

## Attributes

| Attribute | Required | Type  | Description                                         |
| --------- | -------- | ----- | --------------------------------------------------- |
| `section` | Yes      | IDREF | References a `<section id="...">` in `<structure>`. |

## Children

In order:

- [`<annotation>`](/en/reference/elements/annotation/) - zero or more, before the lines
- [`<line>`](/en/reference/elements/line/) - one or more
- [`<variation>`](/en/reference/elements/variation/) - zero or more, per-pass variations for a repeated section

## Numbering

Each `<section-ref>` has its own line-numbering scope. Line numbers start at `1` in every section reference. Measure numbers also restart at `1` for every line.

The section's order among the `<section>` elements in `<structure>` does not affect line or measure numbering. Repeating a section does not change these numbers.

Nor does a `<section-ref>`'s own position among its siblings mean anything. [`<structure>`](/en/reference/elements/structure/#section-order) settles what plays when, and `section` settles which section this music belongs to, so a `<part-data>` listing s2 before s1 says exactly what one listing them the other way says. Writing them in playing order is easier to read and nothing more.

## Conformance

All parts that reference the same section must have the same number of lines and the same number of measures in corresponding lines (matched by `number`). Instrumental parts must also agree on the beat count in each corresponding measure. Validators must reject a mismatch.

A [lyric part](/en/reference/elements/part/#part-types) can have as many syllables and rests in a measure as the words need. These items do not determine the beat count.

A [chord part](/en/reference/elements/chord/) also leaves the beat count to the notated parts. Each chord measure must fit within that count because each item occupies one beat. See [Counting against the music](/en/reference/elements/chord/#counting-against-the-music).

Within a measure, how a part fills its beats is its own business. A measure's beat count is the number of its `<note>`, `<rest>`, and `<group>` children, so one part may play four notes where another plays a note, two rests, and a `<group>` of three. All four still add up to four beats. See [`<measure>`](/en/reference/elements/measure/#beats).

If the section repeats, the rule applies per resolved pass. Resolve every part's [`<variation>`](/en/reference/elements/variation/) overrides first, then compare counts across parts.

A part may leave out a section entirely. If an instrument is silent for the whole of ท่อน 2, its `<part-data>` simply has no `<section-ref>` for that section, and the rule above applies only to the parts that do reference it.

A `<part-data>` must not contain two `<section-ref>` elements referencing the same `<section>`.

## Example

```xml
<section-ref section="s1">
  <annotation>0 = ฉิ่ง / 1 = ฉับ</annotation>
  <line number="1">
    <measure number="1"><rest/><note sound="0"/><rest/><note sound="1"/></measure>
  </line>
</section-ref>
```
