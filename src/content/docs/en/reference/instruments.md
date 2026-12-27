---
title: Instruments
description: "Recommended values for the instrument attribute on <part>, with the Thai name of each instrument."
---

These are the recommended values for the [`instrument`](/en/reference/elements/part/#instrument) attribute on `<part>`. Using the same value for the same instrument lets an editor or player choose its sound.

The list is open. For an instrument that is not here, use a short romanized name of your own. The score stays valid and a validator warns, which also catches a misspelled value.

Apart from `voice`, values follow the Royal Thai General System of Transcription (RTGS), with hyphens between words. English writing on Thai music often spells ซอ as "saw". RTGS spells it `so`.

## Ranat and gong circles

| Value | Instrument |
| --- | --- |
| `ranat-ek` | ระนาดเอก |
| `ranat-thum` | ระนาดทุ้ม |
| `ranat-ek-lek` | ระนาดเอกเหล็ก |
| `ranat-thum-lek` | ระนาดทุ้มเหล็ก |
| `khong-wong-yai` | ฆ้องวงใหญ่ |
| `khong-wong-lek` | ฆ้องวงเล็ก |

## Strings

| Value | Instrument |
| --- | --- |
| `khim` | ขิม |
| `chakhe` | จะเข้ |
| `so-duang` | ซอด้วง |
| `so-u` | ซออู้ |
| `so-sam-sai` | ซอสามสาย |
| `krachappi` | กระจับปี่ |

## Winds

| Value | Instrument |
| --- | --- |
| `khlui-phiang-o` | ขลุ่ยเพียงออ |
| `khlui-lip` | ขลุ่ยหลิบ |
| `khlui-u` | ขลุ่ยอู้ |
| `pi-nai` | ปี่ใน |
| `pi-nok` | ปี่นอก |
| `pi-chawa` | ปี่ชวา |

## Voice

| Value | Instrument | Notes |
| --- | --- | --- |
| `voice` | ขับร้อง | A vocal melody written as notes. Words go in a lyric part |

## Percussion

| Value | Instrument | Notes |
| --- | --- | --- |
| `ching` | ฉิ่ง | |
| `chap-lek` | ฉาบเล็ก | |
| `chap-yai` | ฉาบใหญ่ | |
| `krap` | กรับ | |
| `mong` | โหม่ง | |
| `taphon` | ตะโพน | |
| `klong-that` | กลองทัด | |
| `klong-khaek` | กลองแขก | Both drums written in one row |
| `klong-khaek-tua-phu` | กลองแขกตัวผู้ | The higher drum, in a row of its own |
| `klong-khaek-tua-mia` | กลองแขกตัวเมีย | The lower drum, in a row of its own |
| `thon` | โทน | |
| `rammana` | รำมะนา | |
| `thon-rammana` | โทน-รำมะนา | Both drums written in one row |
| `klong-song-na` | กลองสองหน้า | |

## Parts and types

Percussion is usually written as a `type="unpitched"` part, and everything else as `pitched`. The value does not set the type, so declare `type` as usual.
