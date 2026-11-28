---
title: <lyricist>
description: "Names whoever wrote the words to the piece. The text prints exactly as typed, centered, or split into up to three aligned runs."
---

The `<lyricist>` element names whoever wrote the words to the piece.

## Parent

[`<header>`](/en/reference/elements/header/)

## Content

Enter the credit as plain text, including any label you want printed (for example, `ผู้แต่งคำร้อง`). To position text separately, use up to three [`<text>`](/en/reference/elements/text/) children. Set `align` on each child to `left`, `center`, or `right`, using each value once at most.

When reading a credit as metadata, join the text from left to right.

## Example

```xml
<header>
  <title>Example Song</title>
  <lyricist>Example Lyricist</lyricist>
</header>
```

```xml
<!-- Right-aligned, with the label the arranger wants -->
<header>
  <title>Example Song</title>
  <lyricist>
    <text align="right">ผู้แต่งคำร้อง : Example Lyricist</text>
  </lyricist>
</header>
```

## Notes

- Optional. Omit it for instrumental pieces, or when the lyricist is unknown, rather than filling it with a placeholder.
- Use one `<lyricist>` element per person when a piece has several.
- This names the writer only. The words themselves go in a [lyric part](/en/reference/elements/part/#part-types), as [`<syllable>`](/en/reference/elements/syllable/) elements on the grid.
- Renders in the title band. See [The title band](/en/reference/rendering/#the-title-band).

## Conformance

- Where a `<lyricist>` has `<text>` children, they are its content and any sibling text is ignored. Validators should warn when the ignored text is not merely whitespace.
- At most one `<text>` child per `align` value.
