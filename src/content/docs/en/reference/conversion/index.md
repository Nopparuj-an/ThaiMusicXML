---
title: Conversion
description: How a ThaiMusicXML document maps to other notation and playback formats
---

ThaiMusicXML v1.x defines export to **MusicXML** and **MIDI**. These rules apply to converters producing those formats. The [conformance rules](/en/reference/conformance/) determine whether the source document is valid.

Both export formats need an onset and a duration for every note. Thai notation gives notes positions on a fixed grid and leaves how long they sound to the performer. MusicXML and MIDI use the same timing model to turn those positions into durations. [Converter settings](#converter-settings) lists the choices the converter makes.

## Converter settings

| Decision | Default | Where |
| --- | --- | --- |
| Pitch reference when `<tuning>` is absent | `c-major` | [Pitch](#pitch) |
| Pitch reference when `<tuning>` is present | Use the declared `reference`; a command-line override may force one regardless | [Pitch](#pitch) |
| How far a note extends through trailing rests | Up to the end of its own measure, never tied into the next; in a stacked row, also capped at the next attack in any sibling row | [Rests](#rests) |
| MIDI tuning accuracy | Use the same 12-TET major-scale mapping as the MusicXML export | [MIDI: pitch](#pitch-1) |
| MIDI patch for a pitched part | Lookup by `instrument-name` against a known-name table, generic patch on no match | [MIDI: instrument patches](#instrument-patches) |
| MIDI note for an unpitched `sound` code | Auto-assigned from a General MIDI percussion note, in order of first appearance; configurable | [MIDI: percussion](#percussion) |
| Time signature (MusicXML) | 2/4, one measure to the bar; one note slot per eighth note in a four-beat measure | [MusicXML: rhythm](#rhythm) |
| A measure whose beat count does not divide 2/4 exactly (MusicXML) | Exported at one eighth per slot, with a warning that the bar length changes | [MusicXML: rhythm](#rhythm) |
| A measure whose beat count is not four (MIDI) | Tempo scaled for that measure so it still lasts two bpm beats | [MIDI: rhythm and tempo](#rhythm-and-tempo) |
| Silence in a MusicXML measure | One rest per stretch of it, broken where the beat falls; a measure nothing sounds in gets a single whole-measure rest | [MusicXML: rhythm](#rhythm) |
| Where a Thai measure's counted beat lands (MusicXML) | On the next measure's first beat: the music moves one note slot later, the barlines stay put; a command-line option leaves it where the source has it | [MusicXML: the counted beat](#the-counted-beat) |
| Measures at the front of a piece that no part plays in (MusicXML) | Kept; a command-line option drops them | [MusicXML: empty measures at the front](#empty-measures-at-the-front) |
| `<bow>` direction (`in`/`out`) in MusicXML | Dropped; only the slur itself carries over | [MusicXML: bowing](#bowing) |
| `<repeat>`, `<line-repeat>`, `<ending>` in MusicXML | The current exporter writes each pass out in playback order | [MusicXML: repeats and endings](#repeats-and-endings) |
| `<repeat>`, `<line-repeat>`, `<ending>` in MIDI | Unrolled into one linear sequence of events | [MIDI: repeats and endings](#repeats-and-endings-1) |
| Stacked instrument rows (`stack`/`row`) | Merged: one MusicXML part with one staff per row, one MIDI track/channel for the whole stack; a command-line option splits each row out on its own | [Stacked instruments](#stacked-instruments) |
| `<parenthesis>` (cued passage) in MIDI | Audible by default; `mute="true"` silences it | [MIDI: cued passages](#cued-passages) |
| `<link>` (gesture curve) | Dropped in both formats; it marks the page, not the sound | [Bowing](#bowing) |
| A `pitch`/`sound` value that doesn't match its part's declared type | MusicXML writes a rest for its duration; MIDI skips the note. Both warn. | [Unpitched and lyric parts](#unpitched-and-lyric-parts) |
| Lyric part pairing to a notated part (MusicXML only) | The first lyric part (ensemble order) pairs to the first notated part or stack; a command-line option states an explicit pairing, or turns lyric export off entirely | [Unpitched and lyric parts](#unpitched-and-lyric-parts) |
| Chord parts, either format | Dropped, with a warning | [Chord parts](#chord-parts) |

## Pitch

A `pitch` value names a scale degree. The converter maps those degrees to one of twelve major scales in 12-TET, using the note's octave. In `c-major`, ด through ท map to C, D, E, F, G, A, and B. The `bb-major` mapping puts the same major scale pattern a whole step lower. For an unsupported reference, the converter should warn and use `c-major`. See [`<tuning>`](/en/reference/elements/tuning/).

A score with no `<tuning>` converts as `c-major`, since `<tuning>` is optional and most scores omit it. A converter should warn when it does this, since the resulting key is a guess rather than something the file stated. A command-line override may force a specific reference regardless of what the file declares or omits, for producing a transposed part from the same source.

The default ThaiMusicXML tuning model uses seven equal divisions of the octave (7-TET). Export maps each degree to its counterpart in the selected major scale, so it loses the exact 7-TET intervals.

## Rests

Thai notation leaves the duration of a sound open across consecutive [rests](/en/reference/elements/rest/). For export, the converter extends the previous note's duration through those rests, subject to the limits below.

The converter ends the extended note at the next written attack in the same row or at the end of the measure, whichever comes first. When there is no preceding note to extend, the export treats the rest as silence.

In a [stack](#stacked-instruments), an earlier attack in another row of the same instrument can end the extension. This cap applies only when the note extends through rests or when no later note is written in its row in that measure. If the next slot in the row already contains a note, the converter keeps that written timing.

This resolved duration, pitch plus onset plus length in slots, is the shared unit both targets encode: MusicXML as a tied or lengthened note (see [Rhythm](#rhythm)), MIDI as a single note-on held for that length before its note-off (see [MIDI: rhythm and tempo](#rhythm-and-tempo)).

## Stacked instruments

A [`stack`](/en/reference/elements/part/#stacked-instruments) is one physical instrument played by one performer across several rows, not several performers. A converter merges a stack's rows rather than giving each its own part or track: MusicXML gets one part with one staff per row, numbered in `row` order, the same way a piano's two hands share one part across two staves; MIDI gets one track and one channel for the whole stack, since MIDI channels are already polyphonic and the rows are genuinely simultaneous output from one instrument. Splitting them further would be a mixing choice, not a more accurate one.

Being one instrument also means the rows aren't resolved in isolation: see [Rests](#rests) for how an open-ended extension in one row is bounded by the other rows' attacks.

A command-line option splits a stack's rows into separate parts or tracks instead, for a user who wants to route or mute each row independently in a DAW or notation editor.

## MusicXML export

### Rhythm

The exporter uses 2/4 time. Each quarter note corresponds to one [`<bpm>`](/en/reference/elements/bpm/) beat, or half a ThaiMusicXML measure. In the usual four-beat measure that puts one note slot on one eighth note.

At a fixed tempo, every ThaiMusicXML measure lasts the same time. To fit 2/4, a two-beat measure would need two quarter notes and an eight-beat measure would need eight sixteenths. The current exporter uses an eighth note per slot in both cases, so the first bar comes out short and the second comes out long. It warns when the beat count is not a power of two, for example when a measure has five beats.

A converted note's duration always reaches to the next attack rather than a fixed share of its own beat. [Rests](#rests) already needs this to fold a decaying instrument's silence into the note before it, and a [`<group>`](/en/reference/elements/group/#where-the-children-fall) needs the same rule for a different reason: a beat arrives on its last slot, so a group's last member lands exactly where a plain note at that beat would, the same position the renderer's own page layout gives it, and the earlier members lead up to it, drawing their time from whatever preceded the group rather than from an equal share of the group's own beat. A group of *k* members therefore converts to *k* notes of unequal duration, not a Western tuplet of *k* equal ones: the members before the last one are short, spaced `1/k` of a beat apart, and the last one rings for as long as nothing else attacks, which can be a full beat or more.

**Every measure is written full.** Silence left over after the notes in it - before a part's first note, where a decay was cut short by [another row of the same stack](#stacked-instruments), or wherever a written [`<rest>`](/en/reference/elements/rest/) had nothing before it to extend - becomes rests, so that a measure's contents add up to its own length. A stretch of silence is one rest of that length, not one rest per slot: the slot grid is how the source counts time, not how a rest is written. The one place a stretch does break is where the output's own beat falls, since a rest that straddles two beats hides where the second one starts - three slots of silence beginning on a bar's second eighth are an eighth rest and then a quarter rest, not one dotted quarter rest. A measure nothing sounds in at all is written as one whole-measure rest, the way an empty bar is normally engraved, rather than as whatever written values its length happens to decompose into.

Notes are not broken at the beat the way rests are: a note is written as the single value that fits it wherever one exists, dotted where that helps, and tied only where no single value will do - or where it crosses a barline, which the [counted beat](#the-counted-beat) shift can make happen to a note that fit inside its measure in the source.

### The counted beat

Thai music counts to the last beat of a measure; Western notation counts from the first. The same phrase therefore sits differently on the page in the two systems, and a measure-for-measure transcription puts the beat a Thai musician hears as the arrival on the weakest position of the Western bar.

A converter shifts the music one note slot later to correct this, so that each measure's last beat becomes the first beat of the next Western measure. The barlines don't move; everything written between them does. Three things follow from that: the first measure opens with an eighth rest, where the shift moved the music off; a note that reached its own barline in the source now crosses one, and is written as tied notes on either side of it; and the piece's own last counted beat needs one more measure to land in. That extra measure appears only when a note is actually struck on that beat - a note still ringing across the final barline is cut off there instead, exactly as a decay is already cut off at every other barline (see [Rests](#rests)), rather than buying a whole measure for a tie nobody plays.

This is on by default, since a printed Western score is what the export is for. A command-line option (`--no-downbeat-shift`) writes the music where the source puts it, for reading an export against its source measure by measure, or for a piece whose notation is already counted the Western way.

### Empty measures at the front

Measures at the front of a piece that no part plays a note in are kept, since they are in the source and may well be deliberate - a count-in, or an alignment with some other score. A command-line option (`--trim-leading-empty-measures`) drops them.

The count is taken across the whole ensemble, never part by part: the leading run of measures in which *nothing anywhere* sounds. Every part then loses the same measures and the parts stay aligned with each other, which is what makes this safe to do at all - a part that rests for its first eight measures while another plays through them keeps every one of them. Only the front of the piece is affected; an empty measure anywhere else is part of the music.

### Bowing

A [`<bow>`](/en/reference/elements/bow/) span becomes a MusicXML slur across the same notes. `direction` (`in`/`out`) has no fixed up-bow/down-bow convention for the instruments ThaiMusicXML's bowing marks apply to, so a converter drops it rather than asserting one.

A [`<parenthesis>`](/en/reference/elements/parenthesis/) span becomes a run of MusicXML cue notes. `dim` and `mute` are rendering and playback hints with no MusicXML equivalent and are dropped.

A [`<link>`](/en/reference/elements/link/) span is dropped in both formats. It says the notes under it are one gesture, which is a statement about the page rather than about the sound: nothing in it changes a pitch, an onset, or a duration. Converting it to a slur would assert a phrasing the source never claimed, and the notes carry the gesture on their own.

### Metadata

The exporter copies the title and reads the first composer, lyricist, and arranger credit. For a credit with aligned text, it takes the first available field in this order: center, left, right. Additional credits, other aligned fields, and the score’s license are omitted from the MusicXML file.

The current MusicXML exporter omits `<chan>`, `<nathap>`, and `<annotation>`. Printed instructions in annotations therefore need to be added to the exported score.

### Repeats and endings

The current exporter writes a separate copy of the measures for each pass, with the ending for that pass. The exported score therefore shows repeated measures in full.

The intended mapping below describes native repeat notation for converters.

[`<repeat>`](/en/reference/elements/repeat/), [`<line-repeat>`](/en/reference/elements/line-repeat/), and [`<ending>`](/en/reference/elements/ending/) convert to MusicXML repeat barlines and ending (volta) brackets rather than being unrolled into a single linear pass. A `<repeat times="n">` or `<line-repeat first last times>` becomes a forward/backward repeat barline pair around the measures it spans, with the matching `times` count; a `pass` list on `<ending>` becomes a volta bracket over the same numbers. This keeps a converted score looking like the source it came from instead of a flattened transcript, at the cost of resolving spans (including [`<bow>`](/en/reference/elements/bow/#semantics) and [`<parenthesis>`](/en/reference/elements/parenthesis/#semantics)) against whichever pass they fall in, the same resolution the elements themselves already require.

This native encoding only represents structures where a `<repeat>` wraps exactly one section, however deeply nested that wrapping is: [`<repeat>`'s own "Total pass count"](/en/reference/elements/repeat/#total-pass-count) example nests a section in two `times="2"` repeats, and that collapses to one barline pair with `times="4"`. A `<repeat>` wrapping more than one section as siblings can play them in an order no single barline pair can express: `repeat×2{ repeat×2{A}, B }` plays A A B A A B, which a `times="4"` barline around A alone would misrepresent by playing it four times running. A converter falls back to fully unrolling that repeat's own scope into plain measures for a case like this, with a warning, rather than encoding an order the barline can't actually produce.

### Unpitched and lyric parts

Each instrument defines its own `sound` codes. The current MusicXML exporter places all unpitched notes at the same staff position (B4). The exported notation therefore loses the distinction between codes such as ฉิ่ง and ฉับ.

A pitched part uses `pitch` on its notes, and an unpitched part uses `sound`. If a note uses the wrong attribute for its part, both exporters issue a warning. MusicXML writes a rest for the note’s duration. MIDI skips the note and preserves the timing of the following notes. See [note conformance](/en/reference/elements/note/#conformance).

The MusicXML exporter attaches each syllable to a note in the paired instrumental row. It first looks for a note sounding at the syllable’s position. During silence it uses the preceding note, or the next note if none has sounded yet. Syllables attached to the same note are joined with a space. If the row omits an entire section, the exporter skips that section’s lyrics. If it finds no note for a syllable it has processed, it reports a warning.

**Pairing.** With no further input, the first lyric part in ensemble order pairs to the first notated part or stack; any further lyric part is dropped, with a warning, since guessing a second pairing has no better basis than guessing the first. A command-line option (`--lyrics-map`) states an explicit pairing instead - by part id, or, for a paired stack, a specific row's id - and replaces the default guess entirely rather than adding to it. `--no-lyrics` turns lyric export off. This applies to MusicXML only; MIDI export does not carry lyrics in v1.x.

**Timing.** A syllable's position within its measure follows [`<syllable>`'s counting rule](/en/reference/elements/syllable/#counting): item *i* of *n* lands at `beat count × i ÷ n`, which is exactly beat *i* when the item count matches the beat count, and spreads the items evenly across the measure otherwise - a defined time is needed either way for something to attach a `<lyric>` to, even where the source measure was written free of the beat grid. A `<rest>` in the lyric measure (เอื้อน: the vowel already being sung carries on) still occupies a slot in that spacing but contributes no `<lyric>` element of its own.

### Chord parts

A [chord part](/en/reference/elements/chord/) does not convert in v1.x. Both exports drop it, with a warning naming the part.

MusicXML's `<harmony>` wants a root step, an alteration, and a kind from a fixed list, and [`<chord>`](/en/reference/elements/chord/#content) holds none of those. It holds the text the arranger typed. Turning `Am7/G` into that structure means writing a chord-symbol parser and settling what its spellings mean, and neither the grammar nor the prose of v1.x defines one, so a converter that guessed would be exporting its own reading of the symbol rather than the document's. MIDI has no chord-symbol event to carry it into at all.

The gap is listed in the [roadmap](/en/updates/roadmap/#current-limitations).

## MIDI export

### Pitch

MIDI export uses the same 12-TET major-scale mapping as MusicXML. It writes each pitch as a MIDI note number without pitch bends, so the output can be played on a General MIDI synth.

### Instrument patches

The exporter looks for a known Thai instrument name anywhere in `instrument-name`, so ขิม 1 matches ขิม. Use `--instrument-map` to override a match. If no name matches, the exporter uses Xylophone and issues a warning.

| Instrument | General MIDI patch |
| --- | --- |
| ระนาดเอก (ranat ek) | Xylophone |
| ฆ้องวงใหญ่ (khong wong yai) | Vibraphone |
| ขิม (khim) | Dulcimer |
| จะเข้ (chakhe) | Koto |
| ซอด้วง (saw duang) | Violin |
| ซออู้ (saw u) | Cello |
| Anything unmatched | Xylophone, with a warning |

The writer reserves channel 10 for percussion. It assigns one channel per pitched instrument or stack and reports an error if the score needs more than 15 pitched channels.

### Percussion

The exporter uses one percussion map for the score. It reads each unpitched part in turn, assigning a General MIDI key the first time it encounters each `sound` code. The same code in two parts plays the same sound. Use `--percussion-map` to assign a key to a code. Codes without overrides cycle through Acoustic Snare, Hand Clap, Closed Hi-Hat, Open Hi-Hat, Low Tom, High Tom, Cowbell, and Claves.

### Cued passages

A [`<parenthesis>`](/en/reference/elements/parenthesis/) span sounds normally by default, even though it marks a passage this part is only cued for while another instrument actually carries it: most scores never set `mute`, and defaulting to silence would leave those cue passages simply missing from the MIDI file rather than doubled. `mute="true"` silences the span for a file that wants the more literal reading; `mute="false"` states the audible default explicitly. `dim` has no MIDI equivalent and is dropped.

### Rhythm and tempo

`<bpm>` sets a MIDI tempo (set-tempo meta event): one bpm beat is a quarter note in the same 2/4 framework the MusicXML export uses, so for the usual four-beat measure the numeric value carries over unchanged. Where a measure's beat count differs from four, its slots have to fit the same two bpm beats as any other measure, and MIDI has no measure-relative tempo to say so with, so the converter scales microseconds-per-quarter for that measure instead - `240000000 / (bpm × beats)` - and sets it back afterwards. The measures stay equal in length, which is what [`<bpm>`](/en/reference/elements/bpm/#the-unit-being-counted) asks for, and no tuplet is needed because nothing is being engraved. Each resolved note (see [Rests](#rests)) becomes one note-on followed by a note-off after its full duration in slots, rather than a short strike left to a synth's own decay, since General MIDI patches vary widely in how long they ring on their own.

### Repeats and endings

The MIDI exporter writes the notes in playback order. Each pass through a repeated section or line gets its own events, including the ending selected for that pass.

### Metadata

The MIDI exporter writes a marker when `<chan>` changes. It omits `<nathap>` and annotation text. These fields do not set the tempo.

## Scope

This guide covers exporting ThaiMusicXML v1.x scores to MusicXML or MIDI. Importing MusicXML or MIDI files into ThaiMusicXML is outside its scope.
