// Copyright 2026 Nopparuj Ananvoranich
// SPDX-License-Identifier: Apache-2.0

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { INSTRUMENTS } from "../src/instruments.mjs";

test("instrument ids are unique lowercase names joined with hyphens", () => {
  const ids = INSTRUMENTS.map((i) => i.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(id, /^[a-z]+(-[a-z]+)*$/);
});

for (const locale of ["en", "th"]) {
  const page = new URL(`../../src/content/docs/${locale}/reference/instruments.md`, import.meta.url);
  test(`the ${locale} instrument page lists the same instruments`, { skip: !existsSync(page) }, () => {
    const rows = Array.from(
      readFileSync(page, "utf8").matchAll(/^\| `([^`]+)` \| ([^|]+?) \|/gm),
      ([, id, th]) => ({ id, th }),
    );
    assert.deepEqual(rows, INSTRUMENTS.map(({ id, th }) => ({ id, th })));
  });
}
