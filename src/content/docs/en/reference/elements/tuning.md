---
title: <tuning>
description: "States what absolute pitch the scale degrees stand for. Without it a score says what to play relative to the ensemble, but not at what pitch."
---

The `<tuning>` element states what absolute pitch the scale degrees in this score stand for.

A `pitch` value names a degree of the Thai scale, not a frequency. ด is the first degree wherever the ensemble happens to be tuned. Without a `<tuning>`, a document says what to play relative to the ensemble but not at what pitch, which is enough to print a score and not enough to sound one.

## Parent

[`<header>`](/en/reference/elements/header/)

## Attributes

| Attribute   | Required | Type   | Description                              |
| ----------- | -------- | ------ | ---------------------------------------- |
| `reference` | Yes      | string | The tuning ด is written against. See below. |

## Values

`reference` is a free-form string. The values below are the ones worth spelling consistently, but the list is a starting point rather than a closed set.

| Value | Description |
| ----- | ----------- |
| `pi-phat-mai-khaeng` | ปี่พาทย์ไม้แข็ง at the กรมศิลปากร reference pitch |
| `khrueang-sai` | เครื่องสาย and มโหรี at the กรมศิลปากร reference pitch |
| `c-major` | ด sounds as C, the usual choice for teaching material and for scores shared with Western instruments |
| `bb-major` | ด sounds as B♭, the closest common Western fit for Thai string ensembles |

Tuning practice is wider than four values, and pinning the set now would reject scores that are perfectly well described by a name this list has not reached yet. A validator therefore accepts any string and warns on one it does not recognize, which still catches `c-majro` without turning an unusual tuning into an invalid document. [`<nathap>`](/en/reference/elements/nathap/) is open for the same reason; [`<chan>`](/en/reference/elements/chan/) is not, because its five levels are the whole set.

## Example

```xml
<header>
  <title>แขกบรเทศ ชั้นเดียว</title>
  <tuning reference="khrueang-sai" />
</header>
```

## Notes

- ThaiMusicXML uses seven equal divisions of the octave (7-TET) as its default tuning model. Tuning in Thai music varies in practice. John Garzoli discusses why the equal-step model does not account for all of that variation. [The Myth of Equidistance in Thai Tuning](https://www.oldaawmjournal.iftawm.org/articles/2015b/Garzoli_AAWM_Vol_4_2.html)
- For MusicXML and MIDI, references such as `c-major` and `bb-major` map the seven degrees to a major scale in 12-TET. The resulting intervals approximate the default model. See [Pitch in conversion](/en/reference/conversion/#pitch).
- `<tuning>` is optional. You can omit it when the tuning is unknown or the score is only for reading.

## Conformance

- `reference` is required and may be any non-empty string.
- Validators should warn on a `reference` outside the recommended list above, and must not reject it.
- At most one `<tuning>` per [`<header>`](/en/reference/elements/header/).

## Rendering

Tuning is not conventionally printed on a Thai score. See [The title band](/en/reference/rendering/#the-title-band).
