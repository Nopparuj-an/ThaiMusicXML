---
title: <link>
description: Marks notes that form one musical gesture.
---

Use `<link>` to mark notes that form one gesture, such as a สะบัด figure.

## Parent

[`<measure>`](/en/reference/elements/measure/) or [`<group>`](/en/reference/elements/group/)

## Attributes

| Attribute | Required | Type                  | Description                                 |
| --------- | -------- | --------------------- | ------------------------------------------- |
| `type`    | Yes      | `"start"` \| `"stop"` | Whether this marker opens or closes a span. |

## Semantics

A `<link type="start"/>` and the next `<link type="stop"/>` the part reaches bracket a span. The notes between them belong to one gesture.

It is a rendering hint, with no effect on playback or timing. The notes already describe the rhythm; what the curve adds is certainty about how they group.

Matching is by document order within a resolved pass, the same as a `<bow>`. A marker in one measure can be closed by one in a later measure or line, so a span may cross `<measure>`, `<group>`, and `<line>` boundaries. It may not cross a section boundary. See [`<bow>`](/en/reference/elements/bow/#semantics) for how [`<variation>`](/en/reference/elements/variation/) and [`<line-repeat>`](/en/reference/elements/line-repeat/) bear on that; the rules are the same element for element.

For an instrument written on several rows, place both markers in one row. The gesture includes the notes between the markers in that row and the written notes in the corresponding beats of the other rows.

## Example

```xml
<!-- Link ร and ม within beat 2 -->
<measure number="1">
  <note pitch="ด"/>
  <link type="start"/>
  <group>
    <note pitch="ร"/>
    <note pitch="ม"/>
  </group>
  <link type="stop"/>
  <note pitch="ซ"/>
</measure>
```

```xml
<!-- Link two consecutive groups -->
<measure number="2">
  <note pitch="ด"/>
  <link type="start"/>
  <group><note pitch="ร"/><note pitch="ม"/></group>
  <group><note pitch="ซ"/><note pitch="ล"/></group>
  <link type="stop"/>
  <note pitch="ท"/>
</measure>
```

```xml
<!-- Start on ท inside the group and end after ล -->
<measure number="3">
  <group>
    <note pitch="ดํ"/>
    <link type="start"/>
    <note pitch="ท"/>
  </group>
  <note pitch="ล"/>
  <link type="stop"/>
  <note pitch="ซ"/>
</measure>
```

## Conformance

- On every resolved pass of a section, a `type="start"` must be closed by a matching `type="stop"` before another `type="start"` appears. Link spans cannot nest or overlap.
- On every resolved pass, each `type="start"` must have a matching `type="stop"` within the same `<section-ref>`. A span left open at the end of a pass is invalid, even if another pass closes it.
- Link spans cannot cross `<section>` boundaries.
- A `<link>` marker inside a [`<group>`](/en/reference/elements/group/) has zero duration and does not count toward the equal division of that group's beat.
- Both markers of a span must be in the same part. A `type="start"` in one row of a stack cannot be closed by a `type="stop"` in another; that leaves the first span open at the end of the pass and the second marker closing nothing, and both are already invalid under the rules above.
- Across rows a link describes a connection, so declare it on one side only. Marking the span in the upper row is the convention; there is no need to mark what it reaches as well.
- A span containing fewer than two written notes is valid.

## Notes

- A link and a [`<bow>`](/en/reference/elements/bow/) are matched independently, so one may open inside the other. A gesture that is also bowed is an ordinary thing to write.
- On a stack of three rows the curve reaches all of them. A gesture that needs to reach one specific row and not another cannot say so in v1.x, and neither can one that covers different beats in different rows: the span has one extent, and every row is read over it.

## Rendering

See [Link spans](/en/reference/rendering/#link-spans).
