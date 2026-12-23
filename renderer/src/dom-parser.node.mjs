// Copyright 2026 Nopparuj Ananvoranich
// SPDX-License-Identifier: Apache-2.0

import { DOMParser as XmldomParser } from "@xmldom/xmldom";

export { DOMParser } from "@xmldom/xmldom";

export function readXml(source) {
  let diagnostic;
  const parser = new XmldomParser({
    onError(_level, message, { locator }) {
      const { lineNumber, columnNumber } = locator ?? {};
      const location = lineNumber > 0 && columnNumber > 0
        ? ` (line ${lineNumber}, column ${columnNumber})`
        : "";
      diagnostic ??= `${message}${location}`;
      throw new Error(diagnostic);
    },
  });
  try {
    return parser.parseFromString(source, "text/xml");
  } catch (cause) {
    throw new Error(`the XML is not well-formed: ${diagnostic ?? cause.message}`, { cause });
  }
}
