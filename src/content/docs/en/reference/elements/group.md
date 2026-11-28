---
title: <group>
description: "Subdivides a single beat into two or more equal parts, for measures that pack more notes into a beat than usual."
---

The `<group>` element subdivides a single beat into two or more equal parts, for measures that pack more notes into a beat than usual.

## Parent

[`<measure>`](/en/reference/elements/measure/)

## Attributes

| Attribute | Required | Type | Description |
|-----------|----------|------|-------------|
| `id` | No | token | Optional identifier, unique among all `<group>` elements in the document. Exists for a [foreign-namespace extension](/en/reference/elements/thai-score/#extensions) to reference; ThaiMusicXML itself does not use it. |

## Children

A sequence of two or more [`<note>`](/en/reference/elements/note/) and [`<rest>`](/en/reference/elements/rest/) elements, in any order, optionally interspersed with [`<bow>`](/en/reference/elements/bow/), [`<parenthesis>`](/en/reference/elements/parenthesis/), and [`<link>`](/en/reference/elements/link/) markers.

## Semantics

A `<group>` occupies exactly one beat, the same span of time as a single `<note>` or `<rest>` at the same position in the `<measure>`. That beat is divided evenly among the group's `<note>` and `<rest>` children: two children each get half a beat, three each get a third, and so on.

### Where the children fall

A beat arrives on its last slot, so a group's final child lands on the beat and the earlier ones space evenly backwards from it.

Compare the second beat in `ด ร ม ซ` and `ด (ร ม) ซ ล`. The grouped ม falls at the same time as the ungrouped ร. The grouped ร falls halfway between the first and second beats.

Marking each note that lands on a beat `X` and each note between beats `O`:

```
| -  -  - (ม ร ด) |    →    | -  -  - (O O X) |
| -  ร  -  ม      |    →    | -  X  -  X      |
| (ด ร) ม (ซ ล ท) (ดํ รํ) |    →    | (O X) X (O O X) (O X) |
```

A plain `<note>` is always `X`: it is the beat. Only a group produces `O`, and only on its non-final children.

### Why a group cannot leave its measure

A beat owns the span of time *ending* at its arrival rather than starting from it. Writing `d` for the duration of one slot, beat `n` of a measure arrives at `n·d` from the measure's leading edge, and a group of `k` children in beat `n` sounds at `n·d − (k−1)d/k` through `n·d`.

Its earliest child therefore falls `(k−1)/k` of a beat early, and since `(k−1)/k` is always less than `1`, that position always stays inside beat `n`'s own span. A group can never reach into the beat before it, and never across a `<measure>` or `<line>` boundary.

See [Beats anchor to the right](/en/reference/rendering/#beats-anchor-to-the-right) for how this places the symbols on the page, and [`<bpm>`](/en/reference/elements/bpm/#walking-the-slots) for playback.

`<bow>`, `<parenthesis>`, and `<link>` markers may appear inside a `<group>` alongside its notes and rests. They have zero duration and do not count toward the division. A group with two `<note>` children and a `<bow>` marker still splits its beat in half rather than in three. Spans opened or closed by these markers may cross a `<group>`'s boundary freely, the same way they already cross `<measure>` and `<line>` boundaries.

A group says how a beat divides, and nothing more. To mark a run of notes as one connected gesture, and get a curve saying so, write a [`<link>`](/en/reference/elements/link/) span around it. Because a group is exactly one beat and a gesture often is not, that mark is a marker pair rather than anything a group could carry itself.

## Example

```xml
<!-- Two notes divide beat 2 equally -->
<measure number="1">
  <note pitch="ด"/>
  <group>
    <note pitch="ร"/>
    <note pitch="ม"/>
  </group>
  <note pitch="ซ"/>
  <note pitch="ล"/>
</measure>
```

```xml
<!-- A beat divided into three -->
<group>
  <note pitch="ด"/>
  <note pitch="ร"/>
  <note pitch="ม"/>
</group>
```

## Conformance

- A `<group>` must contain at least two `<note>` or `<rest>` children.
- A `<group>` must not contain a nested `<group>`. Subdivisions in ThaiMusicXML v1.x go one level deep.
- `<bow>`, `<parenthesis>`, and `<link>` markers inside a `<group>` do not count toward the equal division of its beat.
- `id`, when present, must be unique among all `<group>` elements in the document.

## Rendering

For the width of a subdivided beat and its alignment across parts, see [Inside a measure](/en/reference/rendering/#inside-a-measure).
