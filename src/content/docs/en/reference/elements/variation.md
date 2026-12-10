---
title: <variation>
description: Replaces selected measures of one part on specified runs of a section.
---

A `<variation>` changes one part on selected runs of a section. Use it for a different ending or a change earlier in the section.

## Parent

[`<section-ref>`](/en/reference/elements/section-ref/)

## Attributes and children

Set `pass` to one or more [run numbers](/en/reference/elements/repeat/#total-pass-count), such as `"2"` or `"1,3"`. Write one or more [annotations](/en/reference/elements/annotation/), followed by the [lines](/en/reference/elements/line/) that change. Use the original line and measure numbers.

```xml
<variation pass="2">
  <annotation>ขิม เที่ยวสองเปลี่ยนห้องที่ 2 ของบรรทัดที่ 3</annotation>
  <line number="3">
    <measure number="2"><note pitch="ด"/><rest/><note pitch="ร"/><rest/></measure>
  </line>
</variation>
```

### Unchanged measures

Omit a measure or leave its replacement empty to inherit the original notes and markers. To sit out an instrumental measure, write a rest for each beat. In a lyric or chord part, a replacement made of rests removes the original text for that measure. Chord rests keep the preceding chord in effect.

### Spans across an overridden line

Substitute the measures for the run before pairing bow, parenthesis, and link markers. A span can start in a regular line and end in a replacement. Inherited measures keep their original markers. An [early exit](/en/reference/elements/exit/) can shorten a span whose closing marker lies in the skipped tail.

## Conformance

- `pass` lists existing runs in ascending order, with no duplicates.
- Use existing line and measure numbers, in ascending order. Two variations in one part must not replace the same measure on the same run.
- Each instrumental replacement with content must have the same beat count as the original measure. Lyric and chord replacements follow the rules for their part types.
- Include at least one `<annotation>` before the lines.
- A replacement must be reachable on every run it selects.

## Rendering

See [Variant endings and other variations](/en/reference/rendering/#variant-endings).
