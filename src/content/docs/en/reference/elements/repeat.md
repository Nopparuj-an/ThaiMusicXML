---
title: <repeat>
description: "Wraps a run of the score's structure and plays it more than once. Repeats nest, so a piece can be built from layers of them."
---

The `<repeat>` element wraps a run of `<structure>` content and plays it more than once. Repeats nest, so a piece can be built from layers of them.

## Parents

- [`<structure>`](/en/reference/elements/structure/)
- [`<repeat>`](/en/reference/elements/repeat/) - a repeat may wrap another repeat

## Attributes

| Attribute | Required | Type    | Description                                        |
| --------- | -------- | ------- | -------------------------------------------------- |
| `times`   | No       | integer | How many times the wrapped content plays in total, `2` or more. Default: `2`. |

## Children

The same children `<structure>` takes, in any order and repeated freely:

- [`<annotation>`](/en/reference/elements/annotation/)
- [`<br>`](/en/reference/elements/br/)
- [`<direction>`](/en/reference/elements/direction/)
- [`<section>`](/en/reference/elements/section/)
- [`<play>`](/en/reference/elements/play/)
- [`<repeat>`](/en/reference/elements/repeat/)

## Semantics

Play the contents of `<repeat>` in order. The `times` count includes the first play and defaults to two. A repeat around sections A and B therefore plays A B A B.

Nested repeats multiply. A section wrapped in a `times="2"` inside another `times="2"` plays four times.

```xml
<structure>
  <repeat times="2">
    <repeat times="2">
      <section id="s1" name="ท่อน 1" />
    </repeat>
    <section id="s2" name="ท่อน 2" />
  </repeat>
</structure>
```

The sections play in the order 1 1 2 1 1 2. Section 1 plays four times and section 2 plays twice.

### Total pass count

Each written `<section>` or [`<play>`](/en/reference/elements/play/) uses the run number of the nearest repeat. A position outside a repeat uses run 1. Entering an inner repeat starts its count again at 1.

In the nested example, section 1 plays runs 1 and 2 before section 2, then runs 1 and 2 again. A [variation](/en/reference/elements/variation/) on run 2 applies both times. Section 2 uses the outer repeat’s runs 1 and 2.

## Section order

For the printed score, read the section declarations in document order, including those inside nested repeats. In the example, section 1 appears on the page before section 2. See [Section order](/en/reference/elements/structure/#section-order).

## Conformance

- `times` must be an integer of `2` or greater, and defaults to `2` when absent. A `<repeat>` playing its content once is not a repeat; a score that plays a section once writes no `<repeat>` around it.
- A `<repeat>` must contain at least one `<section>` or [`<play>`](/en/reference/elements/play/), directly or inside a nested `<repeat>`. A repeat wrapping only annotations and directions has nothing to play.
- Repeats nest to any depth.
- To repeat a range of lines within one section rather than the section as a whole, use [`<line-repeat>`](/en/reference/elements/line-repeat/).
