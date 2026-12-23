// Copyright 2026 Nopparuj Ananvoranich
// SPDX-License-Identifier: Apache-2.0

// Skip CDATA, processing instructions, and quoted declaration values so
// comment-like text in those locations reaches the XML parser verbatim.
const xmlTokens = /<!\[CDATA\[[\s\S]*?(?:\]\]>|$)|<\?[\s\S]*?(?:\?>|$)|<!--([\s\S]*?)-->|<!DOCTYPE(?:[^"'[>]|"[^"]*"|'[^']*')*|<![A-Z](?:[^"'>]|"[^"]*"|'[^']*')*>/g;

export function previewSource(source, warn = () => {}) {
  let repaired = false;
  const xml = source.replace(xmlTokens, (token, comment) => {
    if (comment === undefined || (!comment.includes("--") && !comment.endsWith("-"))) return token;
    // A second opener may indicate a missing closer before it. Let the
    // parser identify the malformed comment instead of swallowing score data.
    if (comment.includes("<!--")) return token;
    repaired = true;
    // Keep line and column offsets intact for errors elsewhere in the score.
    return `<!--${comment.replace(/-(?=-|$)/g, " ")}-->`;
  });
  if (repaired) warn("XML comments cannot contain consecutive hyphens or end with a hyphen. The preview recovered these comments.");
  return xml;
}

export async function readScoreFile(file) {
  const bytes = await file.arrayBuffer();
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch (cause) {
    throw new Error(`Could not read "${file.name}": the file is not valid UTF-8.`, { cause });
  }
}
