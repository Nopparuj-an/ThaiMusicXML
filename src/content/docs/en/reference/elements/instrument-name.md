---
title: <instrument-name>
description: "Names an instrument, in English or Thai. On one row of a stacked instrument it names the hand too, as in ฆ้องวงใหญ่ มือขวา."
---

The `<instrument-name>` element gives the name of an instrument.

## Parent

[`<part>`](/en/reference/elements/part/)

## Content

Text. Use the English name or the Thai name.

On one row of a [stacked instrument](/en/reference/elements/part/#stacked-instruments) this also says which row it is, since `row` records only a position. `ฆ้องวงใหญ่ มือขวา` names the instrument and the hand together.

This is the name people read. To identify the instrument for software, use the part's [`instrument`](/en/reference/elements/part/#instrument) attribute.

## Example

```xml
<instrument-name>Ranat Ek</instrument-name>
```

```xml
<instrument-name>ฉิ่ง</instrument-name>
```

## Rendering

For solo titles and ensemble row labels, see [Instrument names](/en/reference/rendering/#instrument-names).
