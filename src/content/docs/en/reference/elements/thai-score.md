---
title: <thai-score>
description: "The root element of every ThaiMusicXML document, carrying the namespace and the schema version the file follows."
sidebar:
  order: 2
---

The root element of every ThaiMusicXML document.

## Attributes

| Attribute | Required | Type    | Description                                            |
| --------- | -------- | ------- | ------------------------------------------------------ |
| `version` | Yes      | string  | ThaiMusicXML schema version (e.g. `"1.0"`)             |
| `xmlns`   | Yes      | anyURI  | The ThaiMusicXML namespace, `https://thaimusicxml.anan.ovh/ns/1` |

## Children

In order:

1. [`<header>`](/en/reference/elements/header/) - score metadata
2. [`<structure>`](/en/reference/elements/structure/) - score layout
3. [`<ensemble>`](/en/reference/elements/ensemble/) - instrument list
4. [`<part-data>`](/en/reference/elements/part-data/) - one or more, one per instrument
5. Zero or more foreign-namespace extension elements - a third-party tool's own state, see [Extensions](#extensions) below

## Example

```xml
<?xml version="1.0" encoding="UTF-8"?>
<thai-score xmlns="https://thaimusicxml.anan.ovh/ns/1" version="1.0">
  <header>...</header>
  <structure>...</structure>
  <ensemble>...</ensemble>
  <part-data part="P1">...</part-data>
</thai-score>
```

## Namespace

Every ThaiMusicXML document declares the namespace `https://thaimusicxml.anan.ovh/ns/1` on its root. Tools match elements by namespace and name, which keeps a ThaiMusicXML `<note>` distinct from a MusicXML one and lets a ThaiMusicXML score sit inside a larger XML document without collision.

The URI identifies the vocabulary. Nothing is required to fetch it.

## Extensions

`<thai-score>` accepts foreign-namespace elements after the last `<part-data>`, an escape hatch for a third-party tool - an editor, say - to carry its own state alongside the score without forking the format. Each must declare its own namespace, at every depth, not only at the top: ThaiMusicXML's own namespace and no namespace at all are both excluded throughout the extension, so nothing inside it can ever be mistaken for native markup. Declaring a default namespace once, on the extension's own root, covers every unprefixed element beneath it.

```xml
<thai-score xmlns="https://thaimusicxml.anan.ovh/ns/1" version="1.0">
  <header>...</header>
  <structure>...</structure>
  <ensemble>...</ensemble>
  <part-data part="P1">...</part-data>
  <nts:editor xmlns:nts="https://example.com/nts/1" xmlns="https://example.com/nts/1" version="1">
    <cursor note="n1"/>
  </nts:editor>
</thai-score>
```

The `id` attribute available on [`<line>`](/en/reference/elements/line/), [`<measure>`](/en/reference/elements/measure/), [`<note>`](/en/reference/elements/note/), [`<rest>`](/en/reference/elements/rest/), and [`<group>`](/en/reference/elements/group/) exists for this: a stable handle an extension can point at, such as `note="n1"` above, without ThaiMusicXML itself needing to know what points at it. See [Foreign-namespace extensions](/en/reference/conformance/#foreign-namespace-extensions) in the Conformance reference for the full rules.

## File type

| | |
| --- | --- |
| Extension | `.txml` |
| Media type | `application/vnd.thaimusicxml+xml` |
| Encoding | UTF-8 |

UTF-8 matters more here than in most formats, since `pitch` values and instrument names are routinely written in Thai script.

## Which one a processor dispatches on

A processor uses the namespace URI to decide whether it can read the document.

Each pre-1.0 release had its own namespace. Starting with 1.0, the namespace identifies the major version. All v1.x releases use `https://thaimusicxml.anan.ovh/ns/1`.

A processor that implements v1.1 reads v1.0 and v1.1 without a version warning. If it encounters `version="1.2"` in the same namespace, it warns and reads what it supports. The renderer and converter also report unfamiliar ThaiMusicXML elements and attributes they skip.

A schema check is separate. A frozen v1.0 schema can reject elements added in v1.1 even though those elements use the same namespace. For current markup, use the [rolling v1.x schema](/en/reference/schema/).

## Notes

- Must be the single root element of the document.
- The `version` attribute records which ThaiMusicXML release the document was written against. The namespace is what a processor dispatches on.

## Conformance

- `<thai-score>` must be the single root element, carrying both `version` and the ThaiMusicXML namespace.
- A processor must reject a document whose root is in a namespace it does not implement.
- Processors should warn if `version` is newer than the release they implement or does not match the namespace. They must not reject the document based on the version value alone.
- A foreign-namespace extension element after the last `<part-data>` must declare a real namespace, neither ThaiMusicXML's own nor no namespace at all.
- A processor must preserve an extension element it does not recognize, unchanged, across a round trip, and must not let one affect how the document renders or plays.
