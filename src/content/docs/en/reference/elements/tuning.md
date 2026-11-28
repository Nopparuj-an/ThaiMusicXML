---
title: <tuning>
description: Names the tuning reference for the score’s scale degrees.
---

The `<tuning>` element names the tuning reference for the score.

A `pitch` such as ด identifies a scale degree. The same degree can sound at different pitches in different ensembles. If the score omits its tuning, a player needs another reference to choose a sounding pitch. The converter uses C major in that case and issues a warning.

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
| `c-major` | ด sounds as C |
| `bb-major` | ด sounds as B♭ |

Other tuning names are valid. A validator should warn about an unfamiliar value so the arranger can check the spelling, for example `c-majro`.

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
