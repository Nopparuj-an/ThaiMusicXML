---
title: <composer>
description: "Identifies the composer or attribution of the piece. The text prints exactly as typed, centered, or split into up to three aligned runs."
---

The `<composer>` element identifies the composer or attribution of the piece.

## Parent

[`<header>`](/en/reference/elements/header/)

## Content

Enter the credit as plain text, including any label you want printed (for example, `ผู้ประพันธ์`). To position text separately, use up to three [`<text>`](/en/reference/elements/text/) children. Set `align` on each child to `left`, `center`, or `right`, using each value once at most.

When reading a credit as metadata, join the text from left to right.

## Example

```xml
<header>
  <title>Example Song</title>
  <composer>Traditional</composer>
</header>
```

```xml
<!-- Right-aligned, with the label the arranger wants -->
<header>
  <title>Example Song</title>
  <composer>
    <text align="right">ผู้ประพันธ์ : พระประดิษฐไพเราะ</text>
  </composer>
</header>
```

## Notes

- Optional. Omit it if the composer is unknown or not applicable, rather than filling it with a placeholder.
- Use one `<composer>` element per composer when a piece has several.
- Renders in the title band. See [The title band](/en/reference/rendering/#the-title-band).

## Conformance

- Where a `<composer>` has `<text>` children, they are its content and any sibling text is ignored. Validators should warn when the ignored text is not merely whitespace.
- At most one `<text>` child per `align` value.
