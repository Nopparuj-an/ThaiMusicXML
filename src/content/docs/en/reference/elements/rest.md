---
title: <rest>
description: "A slot with no written note. In an instrumental part, the musician decides whether to continue or stop the preceding sound."
---

A `<rest>` takes one beat in a measure or one subdivision within a group. In an instrumental part, it leaves that slot without a written note.

Thai notation has no dedicated mark for sustaining a note or specifying when it ends. Over one or more rests, the musician may let the previous sound ring, keep playing the same note, or stop. The timing is part of the musician's interpretation.

## Parent

[`<measure>`](/en/reference/elements/measure/) or [`<group>`](/en/reference/elements/group/)

In a [lyric part](/en/reference/elements/part/#part-types), a `<rest>` in a `<measure>` means no new syllable starts on that beat. The singer can continue the vowel already sounding, a practice called เอื้อน. See [`<syllable>`](/en/reference/elements/syllable/#เอื้อน-and-gaps).

In a chord part, a `<rest>` in a `<measure>` reserves a beat so chord symbols fall where the arranger wants them. The reserved beat shows no symbol. See [`<chord>`](/en/reference/elements/chord/#counting).

## Attributes

| Attribute | Required | Type | Description |
|-----------|----------|------|-------------|
| `id` | No | token | Optional identifier for [foreign-namespace extensions](/en/reference/elements/thai-score/#extensions) to reference. ThaiMusicXML assigns it no meaning beyond identification. Each identifier is unique among the document's `<rest>` elements. |

## Example

```xml
<rest/>
```

## Conformance

- `id`, when present, must be unique among all `<rest>` elements in the document.

## Notes

- Self-closing element, with an optional `id`.
- A `<rest/>` takes the same time as a `<note>` in the same position. Inside a [`<group>`](/en/reference/elements/group/), it takes an equal share of the group's beat.
- A rest prints as a hyphen, though some notation styles leave it blank in a part that is not carrying the melody. See [Inside a measure](/en/reference/rendering/#inside-a-measure).
