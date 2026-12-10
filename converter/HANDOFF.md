# Converter handoff

Conversion policy is documented in
`src/content/docs/en/reference/conversion/index.md`. Schema or design changes
need the author's approval as described in `AGENTS.md`.

## Code

- `src/resolve.mjs` reuses the renderer parser, resolves local runs, variations and exits,
  and produces exact note, lyric and chord timelines. `fraction.mjs` supplies the
  rational arithmetic used for timing.
- `src/pitch.mjs` resolves tuning and pitch for both formats.
- `src/to-musicxml.mjs` writes MusicXML; `musicxml-durations.mjs` decomposes
  durations and tuplets. `musicxml-repeats.mjs` checks whether the finished bars can be compacted with repeat signs. `src/to-midi.mjs` writes Standard MIDI files.
- `src/ensemble-groups.mjs` shares stack grouping between both writers.
- `convert.mjs` is the CLI; its header lists options. `dump.mjs` prints resolved
  timelines for checking real scores: `node converter/dump.mjs <score.txml> [partId]`.

Exports use the measure-start clock, with four eighth-note units per measure
regardless of its source beat count. Attacks on a final Thai beat arrive at the
closing boundary. MusicXML's comparison view projects attacks into the source
measure instead. A rest extends an inferred duration within the source measure,
and a sibling row's attack can cap that duration. Missing sections advance the
part's timeline. Variations inherit omitted and empty measures. Section exits
truncate the same measure grid for every part.

The MusicXML writer re-cuts the events at the output barlines and sizes divisions
from the durations. Repeat planning compares those final measures across parts,
including lyrics, chord text and tempo. A boundary tie or a difference between
runs can require written-out measures.

## Testing

`pnpm run check:convert` runs converter tests, including conversion of real
examples and corpus fixtures. For timing or notation changes, inspect the
original reported case with `dump.mjs` and open exported files in a notation
program or DAW; passing synthetic tests alone does not establish visual or
playback correctness.

## Known limitations

- MIDI skips lyrics; MusicXML pairs the first lyric part by default and supports
  explicit pairing. Unpitched MusicXML noteheads use a placeholder position.
- `example-lao-duang-duean.txml` contains `sound="x"` notes in pitched khim
  parts. The converter warns and outputs rests for type mismatches; verify the
  source with the author before changing the notes.
