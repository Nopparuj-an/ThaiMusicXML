---
title: <structure>
description: "Defines the score layout: which sections are played, in what order, how often, and with what directions along the way."
---

The `<structure>` element defines the score layout: which sections are played, in what order, how often, and with what directions along the way.

## Parent

[`<thai-score>`](/en/reference/elements/thai-score/)

## Children

A sequence of:

- [`<annotation>`](/en/reference/elements/annotation/)
- [`<br>`](/en/reference/elements/br/)
- [`<direction>`](/en/reference/elements/direction/)
- [`<section>`](/en/reference/elements/section/)
- [`<play>`](/en/reference/elements/play/)
- [`<repeat>`](/en/reference/elements/repeat/)

These can appear in any order and be repeated.

## Section order

On the page, sections appear in the order of their `<section>` declarations, including those inside [`<repeat>`](/en/reference/elements/repeat/). During playback, follow the same sequence, playing the contents of each repeat the specified number of times.

Each declaration plays its section when reached. A [`<play>`](/en/reference/elements/play/) also plays the section it names, even if the declaration occurs later in the file. All occurrences use the same part data.

## Directions

A [`<direction>`](/en/reference/elements/direction/) takes effect where it appears and stays in effect until another `<direction>` changes the same setting. Processors read `<structure>` from top to bottom, and directions apply to every part.

A direction inside a `<repeat>` is re-read on each pass, so it applies again on every repetition.

## Annotations and breaks

An [`<annotation>`](/en/reference/elements/annotation/) or [`<br>`](/en/reference/elements/br/) inside a `<repeat>` is printed once, where it sits in the document, and is not repeated per pass.

## Example

```xml
<structure>
  <annotation>Example Comments</annotation>
  <direction>
    <nathap value="ปรบไก่" />
    <chan value="1" />
    <bpm>65</bpm>
  </direction>
  <annotation>บรรทัดที่ 1 มี 7 ห้อง</annotation>
  <repeat times="2">
    <section id="s1" name="ท่อน 1" />
  </repeat>
  <annotation>End of section 1 message</annotation>
</structure>
```
