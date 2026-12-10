---
title: <ending>
description: Legacy syntax for a replacement on selected runs.
---

New scores use [`<variation>`](/en/reference/elements/variation/). ThaiMusicXML v1.1 still reads `<ending>` and uses the new local run numbers. See [Breaking Changes](/en/updates/breaking-changes/).

## Conformance

Place `<ending>` inside `<section-ref>`. Supply a `pass` list, at least one annotation, and a consecutive run of lines ending on the last line of the section. Each line must list every measure of the original. An empty instrumental measure inherits the original. An empty lyric or chord measure keeps its ordinary meaning.

## Rendering

See [Variant endings](/en/reference/rendering/#variant-endings).
