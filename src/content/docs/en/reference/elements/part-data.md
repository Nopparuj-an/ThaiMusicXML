---
title: <part-data>
description: "Contains one part’s instrumental notation, lyrics, or chord symbols, organized by section."
---

A `<part>` in `<ensemble>` declares a part. Its matching `<part-data>` contains the instrumental notation, lyrics, or chord symbols for each section in which that part appears.

## Parent

[`<thai-score>`](/en/reference/elements/thai-score/)

## Attributes

| Attribute | Required | Type | Description |
|-----------|----------|------|-------------|
| `part` | Yes | IDREF | References a `<part id="...">` in `<ensemble>`. |

## Children

One or more [`<section-ref>`](/en/reference/elements/section-ref/) elements.

## Example

```xml
<part-data part="P1">
  <section-ref section="s1">
    <line number="1">
      <measure number="1"><note pitch="ด"/><note pitch="ร"/></measure>
    </line>
  </section-ref>
</part-data>
```

## Conformance

- Every `<part>` in `<ensemble>` must have exactly one `<part-data>` referencing it. A part with no matching `<part-data>`, or more than one, is invalid.
- A `<part-data>` must not reference the same `<section>` twice.
- `<part-data>` elements may appear in any order. Matching a part to its data goes through `part`, not through document position.
- A `<part-data>`'s `<section-ref>` children may appear in any order too. Play order comes from [`<structure>`](/en/reference/elements/structure/#section-order); a `<section-ref>` is data attached to a section, not a place in the score. Writing them in the order the sections play is friendlier to read, and nothing depends on it.
- Omit the `<section-ref>` for any section in which the part has no material.
