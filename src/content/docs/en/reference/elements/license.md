---
title: <license>
description: "States the terms the score is published under. The terms cover the transcription as a document, not the traditional music it records."
---

The `<license>` element records the publication terms for this transcription.

## Parent

[`<header>`](/en/reference/elements/header/)

## Content

Text. A URL or a standard identifier is easier for tools to act on than a prose description.

## Example

```xml
<license>CC BY-SA 4.0</license>
```

```xml
<license>https://creativecommons.org/licenses/by-sa/4.0/</license>
```

## Notes

- Optional, and at most one per score.
- Leaving it out says nothing about the terms. It does not imply the score is in the public domain.

## Rendering

Licensing is not conventionally printed on a Thai score. See [The title band](/en/reference/rendering/#the-title-band).
