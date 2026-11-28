---
title: <bpm>
description: "Sets the tempo in beats per minute, where one bpm beat is half a measure. Every measure lasts the same time whatever its beat count."
---

The `<bpm>` element sets the tempo in beats per minute.

## Parent

[`<direction>`](/en/reference/elements/direction/)

## The unit being counted

One bpm beat is **half a measure**. At `<bpm>90</bpm>`, two bpm beats per measure give a rate of forty-five measures per minute.

At a fixed tempo, every measure lasts the same amount of time. All instrumental parts agree on the beat count within each [measure](/en/reference/elements/measure/#beats), and that count can vary from one measure to the next. A five-beat measure divides the same time into more slots than a four-beat measure. If the slots all lasted the same time, the five-beat measure would last a quarter longer.

Half a measure matches the pulse musicians typically count. Tapping once per measure gives half that rate. Tapping every slot in a four-beat measure gives twice the rate. In that common four-beat measure, one bpm beat lasts two slots.

## Walking the slots

In a measure of `b` beats, divide the duration of two bpm beats by `b`. Each slot lasts `60 / (bpm × b) × 2` seconds. In a four-beat measure that works out to `30 / bpm` seconds per slot, or one third of a second at `<bpm>90</bpm>`.

Notes and rests fall at evenly spaced positions within a measure. A [`<group>`](/en/reference/elements/group/) subdivides its slot, counting back from the end of the beat. Beat `n` falls `n` slots after the start of the measure, so the final beat lands on the closing boundary. See [Where the children fall](/en/reference/elements/group/#where-the-children-fall).

At `<bpm>60</bpm>`, every measure takes two seconds. Four four-beat measures and one five-beat measure take ten seconds in all. The slots in the five-beat measure are shorter.

A plain note in the first slot sounds at the end of that slot. ThaiMusicXML has no absolute timeline, so a player may start at the first note. When synchronizing with an external clock, use the start of the first measure as time zero. A plain note in its first slot then sounds one slot later.

## Relationship to ชั้น

Tempo and [`<chan>`](/en/reference/elements/chan/) are independent. Changing ชั้น at a fixed `<bpm>` does not speed the music up or slow it down.

At the same tempo, expanding a melody to a higher ชั้น spreads it over more measures. For example, going from ชั้นเดียว to สองชั้น doubles the number of measures in the melody and doubles the length of the ฉิ่ง cycle. In a passage with four slots per measure, the slots keep the same duration while the ฉิ่ง strokes come half as often.

## Content

Integer.

## Example

```xml
<bpm>90</bpm>
```

At ninety bpm, forty-five four-beat measures give 180 note slots per minute. A five-beat measure in the same score fits five slots into the same 1.33 seconds.

## Conformance

- Content must be a positive integer.
- One bpm beat is half a measure. A measure lasts the same time whatever its beat count, and its slots divide that time evenly among themselves.

## Rendering

Thai scores conventionally leave the tempo off the page. Players and editors can read the value from the file. See [The title band](/en/reference/rendering/#the-title-band).
