---
title: Breaking Changes
description: Changes in how a release reads or plays existing ThaiMusicXML scores.
---

## v1.1 section runs

A section now uses the run number of its nearest enclosing `<repeat>`. An outer repeat starts the inner repeat’s count over, and each `<play>` counts separately from the section declaration. An occurrence outside a repeat is run 1.

This changes playback for some v1.0 files in the same namespace. The reader still accepts the legacy `<variation>` element and warns that its selectors need review. Use `<variation>` for new work. The published [v1.0 reference](/en/v1_0/reference/elements/ending/) describes the old counting rule.

<!-- breaking-changes-only:start -->
<div data-pagefind-ignore>

### Migrating a varied return

Suppose a score declares A, declares B, then returns to A with `<play section="A"/>`. In v1.0 an ending on `pass="2"` could change only the return. In v1.1 the declaration and the return both use run 1. Changing the selector to `1` would change both occurrences.

To preserve the old performance, give the return its own section ID. Copy A’s music to the new section, apply its alternate measures, and declare the new section at the point where the old `<play>` stood. Keep A’s original music for the first occurrence.

</div>
<!-- breaking-changes-only:end -->
