---
title: <arranger>
description: "Credits the person who arranged this version of the piece."
---

The `<arranger>` element names whoever produced this particular setting of the piece.

You can credit the arranger even when the composer is unknown. For example, the arranger may have adapted the piece for this ensemble or expanded it to a different ชั้น.

## Parent

[`<header>`](/en/reference/elements/header/)

## Content

Enter the credit as plain text, including any label you want printed (for example, `ผู้เรียบเรียง`). To position text separately, use up to three [`<text>`](/en/reference/elements/text/) children. Set `align` on each child to `left`, `center`, or `right`, using each value once at most.

When reading a credit as metadata, join the text from left to right.

## Example

```xml
<header>
  <title>Example Song</title>
  <arranger>Example Arranger</arranger>
</header>
```

```xml
<!-- Right-aligned, with the label the arranger wants -->
<header>
  <title>Example Song</title>
  <arranger>
    <text align="right">ผู้เรียบเรียง : Example Arranger</text>
  </arranger>
</header>
```

## Notes

- Optional. Omit it when the arranger is unknown or the question does not apply.
- Use one `<arranger>` element per person when several worked on the setting.
- Renders in the title band. See [The title band](/en/reference/rendering/#the-title-band).

## Conformance

- Where an `<arranger>` has `<text>` children, they are its content and any sibling text is ignored. Validators should warn when the ignored text is not merely whitespace.
- At most one `<text>` child per `align` value.
