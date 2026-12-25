---
title: <note>
description: "One attack in a part. A pitched part writes a scale degree from ด ร ม ฟ ซ ล ท with an octave mark; an unpitched part writes a sound code."
---

The `<note>` element represents a musical note.

## Parent

[`<measure>`](/en/reference/elements/measure/) or [`<group>`](/en/reference/elements/group/)

## Attributes

| Attribute | Required                                      | Type    | Description                                                                             |
| --------- | ---------------------------------------------- | ------- | ----------------------------------------------------------------------------------------- |
| `pitch`   | If the part's `type` is `"pitched"` (default) | pitch   | The note name. See [Pitch format](#pitch-format) below.                                   |
| `sound`   | If the part's `type` is `"unpitched"`         | string  | An instrument-specific sound code. See [Unpitched Notation](#unpitched-notation) below.    |
| `octave`  | No                                             | integer | The octave number, any integer. Only applies to `pitch`. Default is 0. Ignored when `pitch` carries a Thai octave modifier, see [Conformance](#conformance) below.  |
| `accidental` | No                                          | `sharp` or `flat` | A one-semitone shift on a pitched note. |
| `duration` | No | positive integer, decimal, or fraction | Requested playback span in written beats. See [Playback duration](#playback-duration). |
| `id`      | No                                             | token   | Optional identifier, unique among all `<note>` elements in the document. Exists for a [foreign-namespace extension](/en/reference/elements/thai-score/#extensions) to reference; ThaiMusicXML itself does not use it. |

`pitch` and `sound` are mutually exclusive: a note uses one or the other depending on the [`type`](/en/reference/elements/part/#part-types) of its containing `<part>`. A `type="lyric"` part has no `<note>` elements at all, using [`<syllable>`](/en/reference/elements/syllable/) instead.

## Example

```xml
<!-- Lower Do -->
<note pitch="1" octave="-1"/>
<note pitch="D" octave="-1"/>
<note pitch="ดฺ"/>

<!-- Middle Do -->
<note pitch="1" octave="0"/>
<note pitch="D" octave="0"/>
<note pitch="ด"/>

<!-- Higher Do -->
<note pitch="1" octave="1"/>
<note pitch="D" octave="1"/>
<note pitch="ดํ"/>
```

## Pitch format

A `pitch` value is one base-note character, optionally followed by one or two identical Thai octave modifiers.

### Base notes

Each degree of the scale has three interchangeable single-character spellings. `pitch="1"`, `pitch="D"`, and `pitch="ด"` name the same note.

| Number | Thai | Code point | Romanized |
| ------ | ---- | ---------- | --------- |
| 1      | ด    | U+0E14     | D         |
| 2      | ร    | U+0E23     | R         |
| 3      | ม    | U+0E21     | M         |
| 4      | ฟ    | U+0E1F     | F         |
| 5      | ซ    | U+0E0B     | S         |
| 6      | ล    | U+0E25     | L         |
| 7      | ท    | U+0E17     | T         |

A document may use any of the three, but a generator should pick one spelling and keep to it throughout a file. The choice is not merely cosmetic: the spelling a file is written in is the spelling a renderer displays, so a file that mixes them prints mixed. See [Rendering](#rendering) below.

A romanized base note may be written in either case. `pitch="d"` and `pitch="D"` are the same note, and case carries no meaning, so a renderer displays whichever case it prefers rather than the one the file happens to use. Uppercase is the default.

### Thai octave modifiers

| Modifier | Thai name | Code point | Effect           | Example                  |
| -------- | --------- | ---------- | ---------------- | ------------------------ |
| ํ        | Nikhahit  | U+0E4D     | Raise one octave | `ดํ` = ด up one octave   |
| ฺ        | Pinthu    | U+0E3A     | Lower one octave | `ทฺ` = ท down one octave |

The modifiers attach to any of the three spellings, so `1ํ`, `Dํ`, and `ดํ` are all valid and all mean the same note.

Repeat the same mark to shift two octaves.

Both marks combine with the preceding character. Nikhahit appears above it and pinthu below it. Use the code points in the table to distinguish them from similar-looking marks.

For example, `ดํ` consists of U+0E14 followed by U+0E4D in both NFC and NFD.

## Accidentals

Use `accidental` for a semitone approximation or a Thai score mapped to Western pitches. `sharp` raises the note by one semitone and `flat` lowers it by one. The shift applies only to the note carrying the attribute, with any octave marking still in effect.

```xml
<note pitch="ฟ" accidental="sharp"/>
<note pitch="ท" accidental="flat" octave="-1"/>
```

## Unpitched notation

For percussion and other non-pitched instruments, `<part type="unpitched">` notes carry `sound` in place of `pitch`. `sound` is a non-empty, instrument-specific code. Document what its values mean with an `<annotation>` inside the part's `<section-ref>`.

```xml
<section-ref section="s1">
  <annotation>0 = ฉิ่ง / 1 = ฉับ</annotation>
  <line number="1">
    <measure number="1">
      <rest/><note sound="0"/><rest/><note sound="1"/>
    </measure>
  </line>
</section-ref>
```

## Playback duration

`duration` starts at the note’s [onset](/en/reference/elements/group/#where-the-children-fall). Its unit is a written beat in the measure where the note starts. In a four-beat measure, `duration="0.5"` spans one eighth of a measure. In a two-beat measure it spans one quarter. The unit stays the same if the note continues into a measure with a different beat count.

Use a fraction such as `duration="1/3"` to match one slot of a three-slot group. In the measure below, the next note arrives three beats after the first, so the first note plays for three beats even though the requested span is four.

```xml
<measure number="1">
  <note pitch="ด" duration="4"/>
  <rest/>
  <rest/>
  <note pitch="ร"/>
</measure>
```

A reader can use the span to draw a piano roll or decide when to release a sound. The reader chooses how the instrument realizes the span, including whether it plays a roll (กรอ) or how the hands alternate. A note without `duration` leaves its playback span up to the reader.

## Rendering

See [Inside a measure](/en/reference/rendering/#inside-a-measure) for pitch, accidental, and sound placement, and [Octave marks](/en/reference/rendering/#octave-marks) for octave dots.

## Conformance

- `pitch` must be one of the seven base-note characters in any of the three spellings, optionally followed by one or two identical Thai octave modifiers. Validators must reject any other value.
- A romanized base note may be written in upper or lower case. Both are valid and mean the same note.
- When `pitch` carries Thai octave marks, each nikhahit `ํ` raises the pitch one octave and each pinthu `ฺ` lowers it one octave. An `octave` attribute on the same `<note>` is ignored.
- Validators should warn rather than reject when `octave` appears alongside a Thai octave modifier. The combination is redundant, not contradictory.
- When `pitch` has no Thai octave modifier (numeric, romanized, or unmodified Thai), `octave` applies as normal, defaulting to `0` when absent.
- Use the `octave` attribute for values outside `-2` to `2`. The `octave` value stays authoritative for playback whatever a renderer chooses to display. See [Octaves beyond the Thai spellings](/en/reference/rendering/#octaves-beyond-the-thai-spellings).
- `octave` may appear on a `<note>` that uses `sound`. It has no effect there: `sound` codes are instrument-specific and not organized into octaves. Validators should warn, since the attribute is being discarded.
- `accidental` is allowed only on a `<note>` with `pitch`. Validators must reject values other than `sharp` and `flat`, as well as any `accidental` on a note with `sound`.
- `duration`, when present, must have a positive value. Write it with ASCII digits as an integer, a decimal with digits on both sides of the point, or a fraction with a positive denominator. Validators must reject other forms.
- A playback reader that supports `duration` caps the span at the next note’s onset in the same part after resolving repeats and endings. Rests, notes in other parts (including sibling rows), and measure, line, and section boundaries leave the span open. If there is no later note in the part, the full span may play past the final measure.
- `id`, when present, must be unique among all `<note>` elements in the document.
