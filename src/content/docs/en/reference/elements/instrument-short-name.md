---
title: <instrument-short-name>
description: "An optional short name for a part, used in the ensemble label column."
---

Use `<instrument-short-name>` to give a part a short label, such as `ฆ้องวงใหญ่ R` for the right-hand row.

## Parent

[`<part>`](/en/reference/elements/part/)

## Content

Plain text. If you omit the short name, the ensemble label uses the full instrument name.

## Example

```xml
<part id="P2" stack="khong" row="1">
  <instrument-name>ฆ้องวงใหญ่ มือขวา</instrument-name>
  <instrument-short-name>ฆ้องวงใหญ่ R</instrument-short-name>
</part>
```

## Rendering

Used in place of `<instrument-name>` in the ensemble label column, which has only the page margin to work with. See [Instrument names](/en/reference/rendering/#instrument-names).
