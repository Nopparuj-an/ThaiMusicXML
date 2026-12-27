---
title: Conversion
description: How a ThaiMusicXML document maps to other notation and playback formats
---

ThaiMusicXML v1.x defines export to **MusicXML** and **MIDI**. These rules apply to converters producing those formats. The [conformance rules](/en/reference/conformance/) determine whether the source document is valid.

Both export formats need an onset and a duration for every note. Thai notation gives notes positions on a fixed grid and leaves how long they sound to the performer. MusicXML and MIDI use the same timing grid. MIDI also honors an explicit [playback duration](/en/reference/elements/note/#playback-duration). [Converter settings](#converter-settings) lists the choices the converter makes.

## Converter settings

| Decision | Default | Where |
| --- | --- | --- |
| Pitch reference when `<tuning>` is absent | `c-major` | [Pitch](#pitch) |
| Pitch reference when `<tuning>` is present | Use the declared `reference`; a command-line override may force one regardless | [Pitch](#pitch) |
| How far a note extends through trailing rests | Up to the end of its own measure, never tied into the next; in a stacked row, also capped at the next attack in any sibling row | [Rests](#rests) |
| MIDI tuning accuracy | Use the same 12-TET major-scale mapping as the MusicXML export | [MIDI: pitch](#pitch-1) |
| MIDI patch for a pitched part | Lookup by `instrument`, then by `instrument-name`; generic patch on no match | [MIDI: instrument patches](#instrument-patches) |
| MIDI note for an unpitched `sound` code | Auto-assigned from a General MIDI percussion note, in order of first appearance; configurable | [MIDI: percussion](#percussion) |
| Time signature (MusicXML) | 2/4, one measure to the bar; one note slot per eighth note in a four-beat measure | [MusicXML: rhythm](#rhythm) |
| A measure whose beat count does not divide 2/4 exactly (MusicXML) | Fits the same 2/4 bar using written divisions and tuplets | [MusicXML: rhythm](#rhythm) |
| A measure whose beat count is not four (MIDI) | Every measure uses two quarter-note beats at the prevailing tempo | [MIDI: rhythm and tempo](#rhythm-and-tempo) |
| Silence in a MusicXML measure | One rest per stretch of it, broken where the beat falls; a measure nothing sounds in gets a single whole-measure rest | [MusicXML: rhythm](#rhythm) |
| Where a Thai measure's counted beat lands (MusicXML) | On the next Western downbeat by default. The comparison view keeps the note in its source measure | [MusicXML: the counted beat](#the-counted-beat) |
| Measures at the front of a piece that no part plays in (MusicXML) | Kept; a command-line option drops them | [MusicXML: empty measures at the front](#empty-measures-at-the-front) |
| `<bow>` direction (`in`/`out`) in MusicXML | Omitted from MusicXML | [MusicXML: bowing](#bowing) |
| `<repeat>`, `<line-repeat>`, `<variation>` in MusicXML | Uses repeat signs when they preserve playback and writes out other passages | [MusicXML: repeats and endings](#repeats-and-endings) |
| `<repeat>`, `<line-repeat>`, `<variation>` in MIDI | Unrolled into one linear sequence of events | [MIDI: repeats and endings](#repeats-and-endings-1) |
| Stacked instrument rows (`stack`/`row`) | Merged: one MusicXML part with one staff per row, one MIDI track/channel for the whole stack; a command-line option splits each row out on its own | [Stacked instruments](#stacked-instruments) |
| `<parenthesis>` (cued passage) in MIDI | Audible by default; `mute="true"` silences it | [MIDI: cued passages](#cued-passages) |
| `<link>` (gesture curve) | Dropped in both formats; it marks the page, not the sound | [Bowing](#bowing) |
| A `pitch`/`sound` value that doesn't match its part's declared type | MusicXML writes a rest for its duration; MIDI skips the note. Both warn. | [Unpitched and lyric parts](#unpitched-and-lyric-parts) |
| Lyric part pairing to a notated part (MusicXML only) | The first lyric part (ensemble order) pairs to the first notated part or stack; a command-line option states an explicit pairing, or turns lyric export off entirely | [Unpitched and lyric parts](#unpitched-and-lyric-parts) |
| Chord parts, either format | Preserved as text in MusicXML and omitted from MIDI | [Chord parts](#chord-parts) |

## Pitch

A `pitch` value names a scale degree. The converter maps those degrees to one of twelve major scales in 12-TET, using the note's octave. In `c-major`, ด through ท map to C, D, E, F, G, A, and B. The `bb-major` mapping puts the same major scale pattern a whole step lower. For an unsupported reference, the converter should warn and use `c-major`. See [`<tuning>`](/en/reference/elements/tuning/).

A note's `accidental` raises or lowers the mapped pitch by one semitone. MIDI changes the note number. MusicXML keeps the mapped note letter and octave and adjusts the chromatic alteration.

A score with no `<tuning>` converts as `c-major`, since `<tuning>` is optional and most scores omit it. A converter should warn when it does this, since the resulting key is a guess rather than something the file stated. A command-line override may force a specific reference regardless of what the file declares or omits, for producing a transposed part from the same source.

The default ThaiMusicXML tuning model uses seven equal divisions of the octave (7-TET). Export maps each degree to its counterpart in the selected major scale, so it loses the exact 7-TET intervals.

## Playback duration

MIDI uses an explicit `duration` to place the note-off, capped at the next note in the same part in playback order. An explicit span can cross rests and barlines, and the final note can finish after the last barline. The converter emits one note-on and note-off for the span. MusicXML continues to derive its written rhythm from the notation grid and the rest rules below.

Applications using the JavaScript resolver can call `doc.unroll(partId, { timing: "arrival", playback: true })` for the same onset and duration data that MIDI uses. Both values are fractions in units of one quarter of a measure. The result includes the original `authoredDuration` on notes with an explicit span, so an application can apply its own defaults to the other notes. Applications can skip rests and muted events when drawing sounding notes.

## Rests

When a note has no playback override, Thai notation leaves the duration of a sound open across consecutive [rests](/en/reference/elements/rest/). For export, the converter extends the previous note's duration through those rests, subject to the limits below.

The converter ends the extended note at the next written attack in the same row or at the end of the measure, whichever comes first. When there is no preceding note to extend, the export treats the rest as silence.

In a [stack](#stacked-instruments), an earlier attack in another row of the same instrument can end the extension. This cap applies only when the note extends through rests or when no later note is written in its row in that measure. If the next slot in the row already contains a note, the converter keeps that written timing.

This resolved duration, pitch plus onset plus length in slots, is the shared unit both targets encode: MusicXML as a tied or lengthened note (see [Rhythm](#rhythm)), MIDI as a single note-on held for that length before its note-off (see [MIDI: rhythm and tempo](#rhythm-and-tempo)).

## Stacked instruments

A [`stack`](/en/reference/elements/part/#stacked-instruments) is one physical instrument played by one performer across several rows, not several performers. A converter merges a stack's rows rather than giving each its own part or track: MusicXML gets one part with one staff per row, numbered in `row` order, the same way a piano's two hands share one part across two staves; MIDI gets one track and one channel for the whole stack, since MIDI channels are already polyphonic and the rows are genuinely simultaneous output from one instrument. Splitting them further would be a mixing choice, not a more accurate one.

Being one instrument also means the rows aren't resolved in isolation: see [Rests](#rests) for how an open-ended extension in one row is bounded by the other rows' attacks.

A command-line option splits a stack's rows into separate parts or tracks instead, for a user who wants to route or mute each row independently in a DAW or notation editor.

## MusicXML export

### Rhythm

MusicXML uses 2/4. Each quarter note represents half a Thai measure, so a two-beat measure fills the same bar as a four- or five-beat measure. The exporter uses divisions and tuplets to write the durations. A tempo direction becomes a MusicXML playback tempo.

### The counted beat

Western alignment is the default. Each note keeps its attack time relative to the start of the score, so the final beat of a Thai measure lands on the next Western downbeat. A last note on the final boundary may need an extra bar. The exporter fills the remaining time in each bar with rests.

Use `--no-downbeat-shift` for a bar-for-bar comparison. Attacks stay inside their source measure, including groups on its first beat. Use the default when the exported score’s playback needs to match the source timing.

### Empty measures at the front

Measures at the front of a piece that no part plays a note in are kept, since they are in the source and may well be deliberate - a count-in, or an alignment with some other score. A command-line option (`--trim-leading-empty-measures`) drops them.

The count is taken across the whole ensemble, never part by part: the leading run of measures in which *nothing anywhere* sounds. Every part then loses the same measures and the parts stay aligned with each other, which is what makes this safe to do at all - a part that rests for its first eight measures while another plays through them keeps every one of them. Only the front of the piece is affected; an empty measure anywhere else is part of the music.

### Bowing

MusicXML export currently omits bow and link curves and the visual treatment of parenthesis spans. MIDI honors explicit muting. The Thai score keeps the written markers.

### Metadata

The exporter copies the title and reads the first composer, lyricist, and arranger credit. For a credit with aligned text, it takes the first available field in this order: center, left, right. Additional credits, other aligned fields, and the score’s license are omitted from the MusicXML file.

The current MusicXML exporter omits `<chan>`, `<nathap>`, and `<annotation>`. Printed instructions in annotations therefore need to be added to the exported score.

### Repeats and endings

The exporter resolves the full play order before choosing repeat signs. If the finished MusicXML measures replay in the same order and at the same times, it uses native repeat barlines. Two runs with a shared opening can use voltas, including a first ending over a tail skipped on run 2.

Where that encoding would change the performance, the exporter writes the affected runs out in full and reports it. A repeat elsewhere in the score can still use repeat signs. Conditional changes in the middle and ties across repeat boundaries can require written-out measures.

### Unpitched and lyric parts

Each instrument defines its own `sound` codes. The current MusicXML exporter places all unpitched notes at the same staff position (B4). The exported notation therefore loses the distinction between codes such as ฉิ่ง and ฉับ.

A pitched part uses `pitch` on its notes, and an unpitched part uses `sound`. If a note uses the wrong attribute for its part, both exporters issue a warning. MusicXML writes a rest for the note’s duration. MIDI skips the note and preserves the timing of the following notes. See [note conformance](/en/reference/elements/note/#conformance).

The MusicXML exporter attaches each syllable to a note in the paired instrumental row. It first looks for a note sounding at the syllable’s position. During silence it uses the preceding note, or the next note if none has sounded yet. Syllables attached to the same note are joined with a space. If the row omits an entire section, the exporter skips that section’s lyrics. If it finds no note for a syllable it has processed, it reports a warning.

**Pairing.** With no further input, the first lyric part in ensemble order pairs to the first notated part or stack; any further lyric part is dropped, with a warning, since guessing a second pairing has no better basis than guessing the first. A command-line option (`--lyrics-map`) states an explicit pairing instead - by part id, or, for a paired stack, a specific row's id - and replaces the default guess entirely rather than adding to it. `--no-lyrics` turns lyric export off. This applies to MusicXML only; MIDI export does not carry lyrics in v1.x.

**Timing.** A syllable's position within its measure follows [`<syllable>`'s counting rule](/en/reference/elements/syllable/#counting): item *i* of *n* lands at `beat count × i ÷ n`, which is exactly beat *i* when the item count matches the beat count, and spreads the items evenly across the measure otherwise - a defined time is needed either way for something to attach a `<lyric>` to, even where the source measure was written free of the beat grid. A `<rest>` in the lyric measure (เอื้อน: the vowel already being sung carries on) still occupies a slot in that spacing but contributes no `<lyric>` element of its own.

### Chord parts

The exporter writes chord symbols as text directions above the first notated part. A chord symbol is placed at its beat, including the following downbeat when it changes at a Thai closing boundary. The text is copied as written. MusicXML receives no structured harmony or accompaniment instructions.

## MIDI export

### Pitch

MIDI export uses the same 12-TET major-scale mapping as MusicXML. It writes each pitch as a MIDI note number without pitch bends, so the output can be played on a General MIDI synth.

### Instrument patches

The exporter first looks up the part's [`instrument`](/en/reference/elements/part/#instrument) value. If the part has none, or the table has no patch for it, the exporter looks for a known Thai name anywhere in `instrument-name`, so ขิม 1 matches ขิม. Use `--instrument-map` to override the patch, with either an `instrument` value or part of the name as the key. If nothing matches, the exporter uses Xylophone and issues a warning.

| Instrument | `instrument` | General MIDI patch |
| --- | --- | --- |
| ระนาดเอก (ranat ek) | `ranat-ek` | Xylophone |
| ฆ้องวงใหญ่ (khong wong yai) | `khong-wong-yai` | Vibraphone |
| ขิม (khim) | `khim` | Dulcimer |
| จะเข้ (chakhe) | `chakhe` | Koto |
| ซอด้วง (so duang) | `so-duang` | Violin |
| ซออู้ (so u) | `so-u` | Cello |
| Anything unmatched | n/a | Xylophone, with a warning |

The writer reserves channel 10 for percussion. It assigns one channel per pitched instrument or stack and reports an error if the score needs more than 15 pitched channels.

### Percussion

The exporter uses one percussion map for the score. It reads each unpitched part in turn, assigning a General MIDI key the first time it encounters each `sound` code. The same code in two parts plays the same sound. Use `--percussion-map` to assign a key to a code. Codes without overrides cycle through Acoustic Snare, Hand Clap, Closed Hi-Hat, Open Hi-Hat, Low Tom, High Tom, Cowbell, and Claves.

### Cued passages

A [`<parenthesis>`](/en/reference/elements/parenthesis/) span sounds normally by default, even though it marks a passage this part is only cued for while another instrument actually carries it: most scores never set `mute`, and defaulting to silence would leave those cue passages simply missing from the MIDI file rather than doubled. `mute="true"` silences the span for a file that wants the more literal reading; `mute="false"` states the audible default explicitly. `dim` has no MIDI equivalent and is dropped.

### Rhythm and tempo

MIDI time starts at the beginning of the first measure. The last beat lands on the closing boundary, including in a subdivided measure. Every measure fills two quarter-note beats, so a change in the number of written slots does not change the tempo. An explicit `<bpm>` sets the MIDI tempo. The converter still infers note-off times from the written notes and rests.

### Repeats and endings

The MIDI exporter writes the notes in playback order. Each pass through a repeated section or line gets its own events, including the ending selected for that pass.

### Metadata

The MIDI exporter writes a marker when `<chan>` changes. It omits `<nathap>` and annotation text. These fields do not set the tempo.

## Scope

This guide covers exporting ThaiMusicXML v1.x scores to MusicXML or MIDI. Importing MusicXML or MIDI files into ThaiMusicXML is outside its scope.
