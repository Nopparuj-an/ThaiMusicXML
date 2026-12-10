---
title: <annotation>
description: A written comment for the score, a part, or one line.
---

Use `<annotation>` for a written comment. It has no effect on playback.

In the score structure, including inside a repeat, a comment applies to the whole score. Inside a section reference or ending it applies to one part, for example to explain its percussion symbols. Inside a line it applies only to that line of the part.

## Parents

- [`<structure>`](/en/reference/elements/structure/)
- [`<repeat>`](/en/reference/elements/repeat/)
- [`<section-ref>`](/en/reference/elements/section-ref/)
- [`<line>`](/en/reference/elements/line/)
- [`<variation>`](/en/reference/elements/variation/)
- [`<exit>`](/en/reference/elements/exit/)

## Content

Either plain text or one [`<text>`](/en/reference/elements/text/) child per alignment. The `<text>` children are optional, but each alignment can appear at most once.

| Child | Required | Description |
| ----- | -------- | ----------- |
| `<text align="left">` | No | Text aligned to the left edge. |
| `<text align="center">` | No | Text aligned to the center. |
| `<text align="right">` | No | Text aligned to the right edge. |

The `align` attribute accepts `left`, `center`, or `right`. The renderer treats these children as three separate positions on one line rather than as adjacent inline text.

Plain text is shorthand for a left-aligned text child.

Where an element has `<text>` children, they carry the whole content and any text sitting beside them is ignored. This is what lets an `<annotation>` be indented across several lines without the surrounding whitespace being read as content. Text that is not merely whitespace is still discarded, so a validator warns.

## Example

```xml
<annotation>บรรทัดที่ 1 มี 7 ห้อง</annotation>
```

```xml
<annotation>
  <text align="left">ท่อน 1</text>
  <text align="center">Lao Duang Duen</text>
  <text align="right">หน้า 1</text>
</annotation>
```

```xml
<annotation>
  <text align="center">Centered annotation</text>
</annotation>
```

```xml
<!-- Inside a <section-ref>: documents one instrument's notation -->
<annotation>0 = ฉิ่ง / 1 = ฉับ</annotation>
```

## Conformance

- At most one `<text>` child per `align` value.
- Where an `<annotation>` has `<text>` children, they are its content and any sibling text is ignored. Validators should warn when the ignored text is not merely whitespace.

## Rendering

See [Annotations](/en/reference/rendering/#annotations) for placement at each level.
