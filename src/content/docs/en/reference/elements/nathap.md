---
title: <nathap>
description: "Names the หน้าทับ drum cycle the music is set against, which fixes the length of the cycle and the pattern of strokes inside it."
---

The `<nathap>` element names the หน้าทับ the music is set against.

หน้าทับ is the drum cycle a piece is played over, carried by instruments such as ตะโพน, กลองแขก, and โทน-รำมะนา. It fixes the length of the cycle and the pattern of strokes inside it, and a musician who is told the หน้าทับ knows how the piece is held together before reading a note of it.

## Parent

[`<direction>`](/en/reference/elements/direction/)

## Attributes

| Attribute | Required | Type   | Description                          |
| --------- | -------- | ------ | ------------------------------------ |
| `value`   | Yes      | string | The name of the cycle. See below.    |

## Values

`value` is a free-form string. The cycles below are the ones worth spelling consistently, but the list is a starting point rather than a closed set, and a score may name any cycle it is played to.

| Value | Notes |
| ----- | ----- |
| `ปรบไก่` | One of the two principal ปี่พาทย์ cycles |
| `สองไม้` | The other, shorter and more even |
| `ลาว` | หน้าทับ สำเนียงลาว |
| `เขมร` | หน้าทับ สำเนียงเขมร |
| `มอญ` | หน้าทับ สำเนียงมอญ |

The list of names is open so an arranger can record a หน้าทับ outside the recommendations. A validator should warn about an unfamiliar value. The warning also helps catch misspelled names.

## Example

```xml
<direction>
  <nathap value="ปรบไก่" />
  <chan value="1" />
  <bpm>60</bpm>
</direction>
```

## What it does

`<nathap>` names the rhythmic cycle. It supplies no sequence of strokes for playback.

To specify what the percussionist plays, write the strokes as `sound` codes in a [`<part type="unpitched">`](/en/reference/elements/part/#part-types). Players can use the cycle name if they recognize it.

Like [`<chan>`](/en/reference/elements/chan/), it is metadata for files, editors, and players rather than something the page shows. A score that prints `หน้าทับปรบไก่` above the grid does so because the arranger wrote it into an [`<annotation>`](/en/reference/elements/annotation/).

## Conformance

- `value` is required and may be any non-empty string.
- Validators should warn on a `value` outside the recommended list above, and must not reject it.
- At most one `<nathap>` per [`<direction>`](/en/reference/elements/direction/).

## Rendering

หน้าทับ is not printed. See [The title band](/en/reference/rendering/#the-title-band).
