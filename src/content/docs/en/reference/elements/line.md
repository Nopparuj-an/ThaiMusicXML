---
title: <line>
description: "A musical line (บรรทัด) within one part's section, holding one to eight measures. Nine or more is a validation error."
---

A `<line>` groups one to eight measures on a single line of one part.

## Parent

[`<section-ref>`](/en/reference/elements/section-ref/) or [`<variation>`](/en/reference/elements/variation/)

## Attributes

| Attribute | Required | Type | Description |
|-----------|----------|------|-------------|
| `number` | Yes | integer | Line number in the section, counting from 1. An ending uses the number of the line it replaces. |
| `id` | No | token | Optional identifier, unique among all `<line>` elements in the document. Exists for a [foreign-namespace extension](/en/reference/elements/thai-score/#extensions) to reference; ThaiMusicXML itself does not use it. |

## Children

In order:

- [`<annotation>`](/en/reference/elements/annotation/) - zero or more, before the measures
- [`<measure>`](/en/reference/elements/measure/) - one to eight

Eight measures is a hard limit. Many lines have fewer, depending on the song.

Use a line annotation for an instruction such as `กรอ` that applies to this passage. A legend explaining the instrument’s `sound` codes for the whole section belongs on the enclosing [`<section-ref>`](/en/reference/elements/section-ref/).

## Numbering

Number the main lines of each `<section-ref>` from `1`. If an ending replaces only line 4, its first line has `number="4"`.

## Conformance

- A `<line>` must contain between one and eight `<measure>` elements. Validators must reject a line with nine or more.
- Any `<annotation>` children come before the measures, not between them.
- In an ending, `number` identifies the original line to replace. In the main section, `number` must match the line's position in its `<section-ref>`, counting from `1`. Lines must appear in ascending order.
- `id`, when present, must be unique among all `<line>` elements in the document.

## Rendering

Measure cells are a fixed width across the whole score, so a line with fewer than eight measures renders left-aligned and stops short rather than stretching to fill the row. See [The measure grid](/en/reference/rendering/#the-measure-grid).

## Example

```xml
<line number="1">
  <measure number="1"><note pitch="ด"/><note pitch="ร"/><note pitch="ม"/><note pitch="ร"/></measure>
  <measure number="2"><note pitch="ซ"/><note pitch="ม"/><note pitch="ร"/><note pitch="ด"/></measure>
</line>
```

```xml
<!-- With a note to the player, printed above this line only -->
<line number="2">
  <annotation>กรอ</annotation>
  <measure number="1"><note pitch="ล"/><note pitch="ซ"/><note pitch="ม"/><note pitch="ร"/></measure>
</line>
```
