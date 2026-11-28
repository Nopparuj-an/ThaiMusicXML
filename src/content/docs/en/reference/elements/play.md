---
title: <play>
description: "Plays a named section at this point in the score without copying its music."
---

The `<play>` element plays the section named by its `section` attribute.

The [`<section>`](/en/reference/elements/section/) declaration and each `<play>` naming it are separate occurrences in playback order. All use the same music from the parts’ [`<section-ref>`](/en/reference/elements/section-ref/) elements.

## Parents

- [`<structure>`](/en/reference/elements/structure/)
- [`<repeat>`](/en/reference/elements/repeat/)

## Attributes

| Attribute | Required | Type  | Description                                         |
| --------- | -------- | ----- | --------------------------------------------------- |
| `section` | Yes      | IDREF | References a `<section id="...">` in `<structure>`. |

## Children

None.

## Semantics

A `<play>` adds one play of the section it names, at the point where it sits. This is what makes ABA form writable: ท่อน 1, ท่อน 2, then ท่อน 1 again.

```xml
<structure>
  <section id="s1" name="ท่อน 1"/>
  <section id="s2" name="ท่อน 2"/>
  <annotation>กลับต้น</annotation>
  <play section="s1"/>
</structure>
```

If you edit the notes in section s1, both performances use the revised notes. The annotation supplies the printed instruction กลับต้น.

A `<repeat>` covers the case where the same run plays twice in a row. `<play>` covers the case where a section comes back after something else, which no `<repeat>` around a contiguous run can express.

### Pass numbers

Count passes from the first time the section plays, including each return through `<play>`. Here, ท่อน 1 plays twice. An [`<ending>`](/en/reference/elements/ending/) with `pass="2"` applies when the music returns to ท่อน 1.

Plays inside a `<repeat>` count the same way. `<play>` inside a `times="2"` repeat contributes two of them.

## Notes

- `<play>` does not declare a section, so a section still has exactly one `<section>` element and exactly one place its `name` and [`<line-repeat>`](/en/reference/elements/line-repeat/) children are written.
- A `<repeat>` whose only content is `<play>` elements is fine. It has something to play.
- A `<play>` may precede the section declaration it references. In that case, the first pass occurs at the `<play>`, and the declaration determines where the section appears on the page.

## Conformance

- `section` is required and must reference a `<section>` declared in `<structure>`.
- `<play>` has no children.
- Each `<play>` adds one play of its section to the total pass count, multiplied by the `times` of every `<repeat>` enclosing it. See [`<repeat>`](/en/reference/elements/repeat/#total-pass-count).

## Rendering

A `<play>` prints nothing. The section's grid is already on the page where it was declared, and a return to it is written by the arranger as an [`<annotation>`](/en/reference/elements/annotation/) such as `กลับต้น`. See [Repeat brackets](/en/reference/rendering/#repeat-brackets).
