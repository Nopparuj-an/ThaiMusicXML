---
title: <section>
description: "Declares a section and places it in playback order. Each part supplies its own music for the section."
---

A `<section>` declares a section and plays it at this point in the score. Give it an `id` so parts can supply the music for it. The descriptive `name` is optional.

## Parents

- [`<structure>`](/en/reference/elements/structure/)
- [`<repeat>`](/en/reference/elements/repeat/)

## Attributes

| Attribute | Required | Type    | Description                                                     |
| --------- | -------- | ------- | --------------------------------------------------------------- |
| `id`      | Yes      | ID      | Unique identifier. Referenced by `<section-ref section="...">`. |
| `name`    | No       | string  | Human-readable label (e.g. `"ท่อน 1"`). Not printed on the score, see [Rendering](#rendering) below. |

## Children

Zero or more [`<line-repeat>`](/en/reference/elements/line-repeat/) elements, each repeating a range of lines inside the section. After any line repeats, a section can list [`<exit>`](/en/reference/elements/exit/) cues.

## Example

```xml
<section id="s1" name="ท่อน 1" />
```

```xml
<section id="s1" name="ท่อน 1">
  <line-repeat first="2" last="3" times="2"/>
</section>
```

## Notes

- Referenced by [`<section-ref>`](/en/reference/elements/section-ref/) in part data, which holds the actual notes.
- A section's order in the score is its position among the other `<section>` elements in `<structure>`. There is no separate ordering attribute. See [`<structure>`](/en/reference/elements/structure/#section-order).
- To play a section more than once in a row, wrap it in a [`<repeat>`](/en/reference/elements/repeat/) in `<structure>`. Repetition is a property of where the section sits in the score, not of the section itself, which is why it is not an attribute here.
- To play it again later, after something else, add a [`<play>`](/en/reference/elements/play/) where it comes back. A section is declared by exactly one `<section>` however many times it plays.
- Use [`<variation>`](/en/reference/elements/variation/) in a part when it changes what it plays, or [`<exit>`](/en/reference/elements/exit/) here when the whole ensemble leaves the section early.

## Rendering

`name` labels the section for the file and for an editor's interface. It is not printed above the grid. A printed heading such as `สามชั้น ท่อน ๑` comes from an [`<annotation>`](/en/reference/elements/annotation/) the arranger placed in `<structure>` before the section, which leaves the wording to them. See [Section headings](/en/reference/rendering/#section-headings).
