---
title: <br>
description: "A line break between the annotations and directions that make up a score's structure."
---

Use `<br/>` to leave a blank line between items in the score’s structure.

## Parents

- [`<structure>`](/en/reference/elements/structure/)
- [`<repeat>`](/en/reference/elements/repeat/)

## Example

```xml
<structure>
  <annotation>Line 1</annotation>
  <br/>
  <annotation>Line 2</annotation>
</structure>
```

## Notes

- The element is empty and takes no attributes.
- A `<br>` adds vertical space at the point it appears, pushing what follows further down the page, the way a blank line does in a text document. Consecutive `<br>` elements stack. See [Annotations](/en/reference/rendering/#annotations).
