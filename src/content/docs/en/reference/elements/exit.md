---
title: <exit>
description: Ends a section run after a specified line and prints an arranger-written cue.
---

Use `<exit>` when the ensemble leaves a section before its final line. On the selected run, finish the specified line, skip the rest of the section, and continue with the next item in playback order.

## Parent

[`<section>`](/en/reference/elements/section/)

## Attributes and children

- `pass` selects one or more [local section runs](/en/reference/elements/repeat/#total-pass-count).
- `after-line` names the last line played on those runs.
- One [annotation](/en/reference/elements/annotation/) supplies the written cue.

```xml
<exit pass="2" after-line="4">
  <annotation>เที่ยวสองไปท่อนถัดไป</annotation>
</exit>
```

## Conformance

- `after-line` must name an existing line before the section’s last line. A run can have only one exit.
- If the exit names the last line of a line repeat, finish that repeat first. An exit inside a line-repeat range is ambiguous and must be rejected. Warn when a cue could confuse a player even though the order is defined.
- On an exiting run, variations must address only lines that are played. If the exit skips a marker that would close an open span, close the span at the exit and warn.
- The annotation must contain text.

## Rendering

See [Early-exit cues](/en/reference/rendering/#early-exit-cues).
