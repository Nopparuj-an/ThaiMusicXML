// Astro writes each static redirect as an HTML page carrying both an instant
// meta refresh and `noindex`. Google follows the refresh as a permanent
// redirect, but `noindex` tells search engines to drop the page, so links to
// "/" and to retired URLs may not count towards the page they point at.
//
// This removes `noindex` from the built redirects. Redirects into an archived
// version keep it: the archives are noindex themselves, so they do not compete
// with the current docs. The build fails if an archived page is missing it.

import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { versions } from "../versions.config.mjs";

const NOINDEX = '<meta name="robots" content="noindex">';
const REFRESH = /^<!doctype html><title>Redirecting to: [^<]*<\/title><meta http-equiv="refresh" content="0;url=([^"]*)">/;
const archives = new Set(versions.map((v) => v.slug));

export function indexableRedirects() {
  return {
    name: "indexable-redirects",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const files = (await readdir(root, { recursive: true })).filter((f) => f.endsWith(".html"));
        let changed = 0;
        const exposed = [];
        await Promise.all(
          files.map(async (file) => {
            const path = join(root, file);
            const html = await readFile(path, "utf8");
            // en/v1_0/introduction/index.html -> "v1_0"
            if (archives.has(file.split(sep)[1]) && !/<meta name="robots" content="noindex/.test(html)) exposed.push(file);
            const target = html.match(REFRESH)?.[1];
            // /en/v1_0/introduction/ -> "v1_0"
            if (!target || archives.has(target.split("/")[2])) return;
            if (!html.includes(NOINDEX)) return;
            await writeFile(path, html.replace(NOINDEX, ""));
            changed += 1;
          }),
        );
        if (exposed.length > 0) throw new Error(`indexable-redirects: archived pages without noindex: ${exposed.join(", ")}`);
        // "/" always redirects, so zero means Astro's template changed.
        if (changed === 0) throw new Error("indexable-redirects: no redirect page matched; check Astro's redirect template");
        logger.info(`removed noindex from ${changed} redirects`);
      },
    },
  };
}
