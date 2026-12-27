---
title: <part>
description: "Declares that a part exists in the ensemble, with its type, name, and whether it stacks with another row. It holds no notes."
---

A `<part>` declares one row of the score. An instrument can occupy one row or several. Lyrics and chord symbols each have their own part.

The declaration gives the row its name and type. Its measures belong in the corresponding `<part-data>`.

## Parent

[`<ensemble>`](/en/reference/elements/ensemble/)

## Attributes

| Attribute | Required | Type   | Description                                                                             |
| --------- | -------- | ------ | ---------------------------------------------------------------------------------------- |
| `id`      | Yes      | ID     | Unique identifier. Referenced by `<part-data part="...">`.                               |
| `type`    | No       | string | `"pitched"`, `"unpitched"`, `"lyric"`, or `"chord"`. Determines what this part's measures hold. Default: `"pitched"`. |
| `instrument` | No   | string | Names the instrument from a recommended list, such as `khim`, so a player can pick its sound. Omit for lyric and chord parts. See [Instrument](#instrument) below. |
| `stack`   | No       | string | Joins this part to the other rows of the same instrument. Parts sharing a `stack` value read as one instrument. Omit for single-row instruments and for lyric and chord parts. See [Conformance](#conformance) below. |
| `row`     | If `stack` is present | integer | This part's position within the stack, counting from `1` at the top. See [Conformance](#conformance) below. |

## Children

- [`<instrument-name>`](/en/reference/elements/instrument-name/) - required
- [`<instrument-short-name>`](/en/reference/elements/instrument-short-name/) - optional

## Example

```xml
<part id="P1" instrument="ranat-ek">
  <instrument-name>Ranat Ek</instrument-name>
</part>
```

```xml
<part id="P2" type="unpitched" instrument="ching">
  <instrument-name>Ching</instrument-name>
</part>
```

```xml
<part id="P3" stack="khong" row="1" instrument="khong-wong-yai">
  <instrument-name>ฆ้องวงใหญ่ มือขวา</instrument-name>
</part>
<part id="P4" stack="khong" row="2" instrument="khong-wong-yai">
  <instrument-name>ฆ้องวงใหญ่ มือซ้าย</instrument-name>
</part>
```

```xml
<part id="P5" type="lyric">
  <instrument-name>เนื้อร้อง</instrument-name>
</part>
```

```xml
<part id="P6" type="chord">
  <instrument-name>คอร์ด</instrument-name>
</part>
```

## Part types

`type` says what a part's measures hold, and each value takes a different element:

| `type` | Measures hold | Notes carry |
| --- | --- | --- |
| `pitched` | [`<note>`](/en/reference/elements/note/), [`<rest>`](/en/reference/elements/rest/), [`<group>`](/en/reference/elements/group/) | `pitch` |
| `unpitched` | the same | `sound` |
| `lyric` | [`<syllable>`](/en/reference/elements/syllable/), `<rest>` | n/a |
| `chord` | [`<chord>`](/en/reference/elements/chord/), `<rest>` | n/a |

## Instrument

`instrument` tells software which instrument plays the part. An editor or player can use it to choose a sound without reading the printed name, which the arranger may write in Thai, in English, or as an abbreviation.

Take the value from the [instrument list](/en/reference/instruments/) where the instrument is on it. Two parts for the same instrument carry the same value and differ in `id`. In a stack, repeat the value on every row.

If a part has no `instrument`, a player can try to recognize its `<instrument-name>`.

## Text parts

List lyric and chord parts in [ensemble order](/en/reference/elements/ensemble/) where their rows should appear. Common row names are `เนื้อร้อง` or `ร้อง` for lyrics and `คอร์ด` for chords. When row labels are shown, the renderer uses the short name if supplied and the full name otherwise.

One thing sets both apart. Every other part agrees with the rest of the score on beat count within a measure, and neither of these has to. A vocal line often does not divide the way the melody does, so a lyric measure holds whatever the words need and the item count decides whether the syllables align to beats or sit centered in the cell. A chord measure holds one item per beat it claims and no more, flushed against the end of the measure, so a measure of one chord is a measure that changes chord once. See [`<syllable>`](/en/reference/elements/syllable/#counting) and [`<chord>`](/en/reference/elements/chord/#counting).

Nothing automatically joins either kind of part to the music it belongs with. Placement is the mechanism: if the words go under ระนาดเอก, list them under ระนาดเอก. Neither takes a `stack`, because a stack is one instrument's own rows, and words and chord symbols are not a region of an instrument. They sit beside a stack rather than inside it.

## Stacked instruments

Some instruments need more than one row of notation per line. A two-handed instrument is the familiar case, with one row per hand, but rows do not have to be hands: an instrument may be notated as a row per group of strings, or per region of the instrument. Give every such part the same `stack` value and number them with `row`.

Use a non-empty string for `stack`, such as `khong`. It identifies the instrument’s rows within the file.

`row` records a position. Software that needs to know what a row holds can assume the usual order:

| Rows | From top to bottom |
| --- | --- |
| 2 | Right hand, left hand |
| 3 | Highest region to lowest |

An arranger may use another order, and the file stays valid. Say what each row is in that part's [`<instrument-name>`](/en/reference/elements/instrument-name/), as in `ฆ้องวงใหญ่ มือขวา`, so a reader does not depend on the convention.

A stack has at least two rows. The format sets no upper limit.

## Notes

- Declare `type` once on the part. Its `<part-data>` refers back to the declaration by ID.
- See [`<note>`](/en/reference/elements/note/) for how `type` determines which attribute a note uses.
- `stack` describes the instrument too. See [`<ensemble>`](/en/reference/elements/ensemble/#rendering) for how it affects rendering, and [`<link>`](/en/reference/elements/link/) for the cross-row curve it enables.
- A stack's parts sit together in `<ensemble>`, in row order. Their `<part-data>` is unaffected and still references each part on its own by `id`.

## Conformance

- Every `<part>` must have exactly one matching [`<part-data>`](/en/reference/elements/part-data/#conformance).
- `type` must be `"pitched"`, `"unpitched"`, `"lyric"`, or `"chord"`. Validators must reject any other value.
- A `type="lyric"` part's measures must hold only [`<syllable>`](/en/reference/elements/syllable/#conformance) and `<rest>` children, and are exempt from the beat-count agreement in [`<section-ref>`](/en/reference/elements/section-ref/#conformance).
- A `type="chord"` part's measures must hold only [`<chord>`](/en/reference/elements/chord/#conformance) and `<rest>` children, with no more items than the measure has beats, and are exempt from that same agreement.
- `instrument` may be any non-empty string. Validators should warn on a value outside the [instrument list](/en/reference/instruments/), and must not reject it.
- A `type="lyric"` or `type="chord"` part must not carry `instrument`.
- The parts of one stack must all carry the same `instrument`, or all omit it.
- `stack` and `row` must appear together: a `<part>` with `stack` must also have `row`, and a `<part>` with `row` must also have `stack`.
- A `stack` value must be shared by at least two `<part>` elements. One part alone is a single-row instrument and carries neither attribute.
- A `type="lyric"` or `type="chord"` part must not carry `stack` or `row`. Every row of a stack is a notated part.
- The `row` values within one stack must run from `1` upward with no gaps and no repeats.
- A stack's `<part>` elements must be adjacent in [`<ensemble>`](/en/reference/elements/ensemble/), in ascending `row` order. `row` must match position the way `number` does on [`<line>`](/en/reference/elements/line/) and [`<measure>`](/en/reference/elements/measure/).
