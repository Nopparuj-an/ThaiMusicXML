// Copyright 2026 Nopparuj Ananvoranich
// SPDX-License-Identifier: Apache-2.0

export const DOMParser = globalThis.DOMParser;

export function browserXmlError(doc) {
  const gecko = "http://www.mozilla.org/newlayout/xml/parsererror.xml";
  const html = "http://www.w3.org/1999/xhtml";
  for (const node of Array.from(doc.getElementsByTagNameNS("*", "parsererror"))) {
    if (node.namespaceURI === gecko) {
      // Gecko includes the offending source line in a separate element.
      const message = Array.from(node.childNodes)
        .filter((child) => child.localName !== "sourcetext")
        .map((child) => child.textContent)
        .join("")
        .trim();
      return message || "XML parsing failed";
    }

    // Blink and WebKit can embed their styled diagnostic in a partial score.
    if (node.namespaceURI !== html && node.namespaceURI !== null) continue;
    const [heading, detail] = Array.from(node.childNodes).filter((child) => child.nodeType === 1);
    if (node.hasAttribute("style") && heading?.localName === "h3" &&
        heading.textContent === "This page contains the following errors:" && detail?.localName === "div") {
      return detail.textContent.trim() || "XML parsing failed";
    }
  }
  return null;
}

export function readXml(source) {
  const doc = new DOMParser().parseFromString(source, "text/xml");
  const error = browserXmlError(doc);
  if (error !== null) throw new Error(`the XML is not well-formed: ${error}`);
  return doc;
}
