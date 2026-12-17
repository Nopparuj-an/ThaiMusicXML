// Copyright 2026 Nopparuj Ananvoranich
// SPDX-License-Identifier: Apache-2.0

// ThaiMusicXML document to a plain object tree.
//
// This stage does no layout and makes no display decisions. It reads what the
// document says and hands on a structure the layout stage can walk. Anything
// the renderer chooses rather than reads belongs in layout.mjs.
//
// A measure is read as a list of beats, each holding one or more slots. A bare
// <note> or <rest> is a beat of one slot; a <group> is a beat of as many slots
// as it has children. That is the shape the subdivision count in
// reference/rendering/index.md works on.

import { DOMParser } from "#dom-parser";
import { isTextPart } from "./parts.mjs";

export const NS = "https://thaimusicxml.anan.ovh/ns/1";

/** The release this parser implements. The namespace is the compatibility
 *  boundary; this only tells releases apart inside it. */
export const VERSION = "1.1";

const [major, minor] = VERSION.split(".").map(BigInt);

export function getVersionWarning(version) {
  if (!version) return null;
  const match = /^(\d+)\.(\d+)$/.exec(version);
  if (!match || BigInt(match[1]) !== major)
    return `ThaiMusicXML version "${version}" does not match the v${major} namespace; reading with v${VERSION} support`;
  if (BigInt(match[2]) > minor)
    return `ThaiMusicXML version "${version}" is newer than supported version "${VERSION}"; reading supported content only`;
  return null;
}

// Native markup known to this release, including converter-only elements
// and metadata that neither tool needs to render or play the score.
const KNOWN_ATTRIBUTES = new Map([
  ["thai-score", ["version"]],
  ["header", []], ["title", []], ["composer", []], ["lyricist", []], ["arranger", []],
  ["tuning", ["reference"]], ["license", []], ["text", ["align"]],
  ["structure", []], ["annotation", []], ["br", []], ["direction", []],
  ["nathap", ["value"]], ["chan", ["value"]], ["bpm", []],
  ["repeat", ["times"]], ["section", ["id", "name"]],
  ["line-repeat", ["first", "last", "times"]], ["play", ["section"]],
  ["exit", ["pass", "after-line"]], ["variation", ["pass"]],
  ["ensemble", []], ["part", ["id", "type", "stack", "row"]],
  ["instrument-name", []], ["instrument-short-name", []],
  ["part-data", ["part"]], ["section-ref", ["section"]], ["ending", ["pass"]],
  ["line", ["number", "id"]], ["measure", ["number", "id"]],
  ["note", ["pitch", "sound", "octave", "accidental", "id"]], ["rest", ["id"]], ["group", ["id"]],
  ["bow", ["type", "direction"]], ["parenthesis", ["type", "dim", "mute"]],
  ["link", ["type"]], ["syllable", []], ["chord", []],
]);

const elements = (node) =>
  Array.from(node.childNodes).filter((child) => child.namespaceURI === NS);

function skipUnknownMarkup(score, warn) {
  const skipped = new Set();
  const pending = [score];
  while (pending.length) {
    const parent = pending.pop();
    const knownAttributes = KNOWN_ATTRIBUTES.get(parent.localName);
    for (const attribute of Array.from(parent.attributes)) {
      if (attribute.namespaceURI || knownAttributes.includes(attribute.localName)) continue;
      skipped.add(`skipping unsupported attribute "${attribute.localName}" on <${parent.localName}>`);
      parent.removeAttributeNode(attribute);
    }
    for (const child of elements(parent)) {
      if (KNOWN_ATTRIBUTES.has(child.localName)) {
        pending.push(child);
      } else {
        skipped.add(`skipping unsupported <${child.localName}> inside <${parent.localName}>`);
        parent.removeChild(child);
      }
    }
  }
  for (const message of skipped) warn(message);
}

const els = (node, name) =>
  Array.from(node.getElementsByTagNameNS(NS, name)).filter(
    (el) => el.parentNode === node,
  );

const el = (node, name) => els(node, name)[0] ?? null;

const passes = (node) => (node.getAttribute("pass") ?? "").split(",")
  .map(Number).filter((n) => Number.isSafeInteger(n) && n > 0);

export const legacyEndingWarning = "Section passes now count within the nearest repeat. Check legacy <ending> selectors: /en/updates/breaking-changes/";

const required = (node, name, parent) => {
  const found = el(node, name);
  if (!found) throw new Error(`invalid ThaiMusicXML document: missing <${name}> in <${parent}>`);
  return found;
};

const text = (node) => (node ? node.textContent.trim() : null);

/** A <note> or <rest> becomes one slot. */
function slot(node) {
  if (node.localName === "rest") return { kind: "rest" };
  const accidental = node.getAttribute("accidental")?.trim();
  return {
    kind: "note",
    pitch: node.getAttribute("pitch") || null,
    sound: node.getAttribute("sound") || null,
    octave: node.hasAttribute("octave")
      ? Number(node.getAttribute("octave"))
      : null,
    ...(accidental ? { accidental } : {}),
  };
}

const sounds = (node) => node.localName === "note" || node.localName === "rest";

function booleanAttr(node, name) {
  if (!node.hasAttribute(name)) return null;
  const value = node.getAttribute(name).trim();
  return value === "true" || value === "1";
}

// The zero-duration markers. All three open and close spans the same way, so
// the walk in resolveSpans() tests membership rather than naming each one.
const MARKERS = new Set(["bow", "parenthesis", "link"]);

/**
 * The three aligned positions shared by <annotation> and the credits. Where the
 * element has <text> children they carry the whole content, so the indentation
 * around them is not read as text.
 *
 * Plain text falls to one position, and which one differs: an annotation sits
 * in the body of the score and goes left, a credit sits under the title and
 * centers.
 */
function aligned(node, fallback) {
  if (!node) return null;
  const texts = els(node, "text");
  if (texts.length === 0) {
    const plain = text(node);
    if (!plain) return null;
    return { left: null, center: null, right: null, [fallback]: plain };
  }
  const at = (align) => {
    const match = texts.find((t) => t.getAttribute("align") === align);
    return match ? text(match) : null;
  };
  const found = { left: at("left"), center: at("center"), right: at("right") };
  return found.left || found.center || found.right ? found : null;
}

const annotation = (node) => aligned(node, "left");
const credit = (node) => aligned(node, "center");

/** A measure's children become beats of one or more slots each. */
function notatedMeasure(measure) {
  const beats = [];
  const markers = [];
  let offset = 0;
  const measureSlot = (node) => {
    offset++;
    return slot(node);
  };
  const recordMarker = (node) => {
    const kind = node.localName;
    if (MARKERS.has(kind)) {
      const start = node.getAttribute("type") === "start";
      markers.push({ kind, offset, start, mute: kind === "parenthesis" && start && booleanAttr(node, "mute") === true });
    }
  };
  for (const child of elements(measure)) {
    if (child.localName === "group") {
      // <bow>, <parenthesis>, and <link> have zero duration, so they take no
      // slot and do not count toward the group's division of its beat.
      const slots = [];
      for (const member of elements(child)) {
        if (sounds(member)) slots.push(measureSlot(member));
        else recordMarker(member);
      }
      beats.push({ slots, group: true });
    } else if (sounds(child)) {
      beats.push({ slots: [measureSlot(child)], group: false });
    } else {
      recordMarker(child);
    }
  }
  return { beats, markers };
}

/**
 * A text measure's children, in document order: <syllable> in a lyric part,
 * <chord> in a chord part, and <rest> in either. A rest carries no text - it
 * is เอื้อน in a lyric row and spacing in a chord row, and prints in neither.
 */
function textItems(measure) {
  const out = [];
  for (const child of elements(measure)) {
    if (child.localName === "syllable") out.push({ kind: "syllable", text: text(child) });
    else if (child.localName === "chord") out.push({ kind: "chord", text: text(child) });
    else if (child.localName === "rest") out.push({ kind: "rest" });
  }
  return out;
}

/**
 * One <line>'s measures, shaped by the part's type: a notated part gets beats
 * of slots, a lyric or chord part gets items that do not divide into beats at
 * all. See "Lyric rows" and "Chord rows" in reference/rendering.
 */
function parseLine(line, partType) {
  return {
    number: Number(line.getAttribute("number")),
    // A line's own annotations, printed above this part's row for this line
    // rather than once above the section. See "Annotations".
    annotations: els(line, "annotation").map(annotation).filter(Boolean),
    measures: els(line, "measure").map((m) =>
      isTextPart(partType)
        ? { number: Number(m.getAttribute("number")), items: textItems(m) }
        : { number: Number(m.getAttribute("number")), ...notatedMeasure(m) },
    ),
  };
}

/**
 * Bow, parenthesis, and link spans, matched across a run of <line> elements
 * in document order. Positions are array indices into the lines this walk was
 * given, in the same shape parseLine() produces, so layout.mjs can address a
 * span's ends directly once it has laid those lines out.
 *
 * A span may cross <measure> and <line> boundaries but never a <section>
 * boundary, so this is called once per <section-ref> over its regular lines,
 * and once more per <ending> over its own lines - a marker left dangling by
 * an ending that substitutes for part of a still-open span (see <ending>'s
 * "Spans across an overridden line") is a resolved-pass subtlety this static
 * renderer does not attempt; the dangling marker is silently unmatched.
 */
function resolveSpans(lineEls) {
  const bowSpans = [];
  const parenSpans = [];
  const linkSpans = [];
  let openBow = null;
  let openParen = null;
  let openLink = null;
  let last = null;

  const noteAt = (position) => {
    last = position;
    if (openBow && !openBow.first) openBow.first = position;
    if (openParen && !openParen.first) openParen.first = position;
    if (openLink && !openLink.first) openLink.first = position;
  };

  const marker = (node) => {
    const type = node.getAttribute("type");
    if (node.localName === "bow") {
      if (type === "start") {
        openBow = { direction: node.getAttribute("direction") || null, first: null };
      } else if (openBow) {
        bowSpans.push({ ...openBow, last });
        openBow = null;
      }
    } else if (node.localName === "parenthesis") {
      if (type === "start") {
        openParen = {
          dim: booleanAttr(node, "dim"),
          mute: booleanAttr(node, "mute"),
          first: null,
        };
      } else if (openParen) {
        parenSpans.push({ ...openParen, last });
        openParen = null;
      }
    } else if (node.localName === "link") {
      // Nothing to carry from the start marker: a link's shape follows from
      // where its notes fell, not from anything the arranger chose.
      if (type === "start") {
        openLink = { first: null };
      } else if (openLink) {
        linkSpans.push({ ...openLink, last });
        openLink = null;
      }
    }
  };

  lineEls.forEach((lineEl, lineIndex) => {
    els(lineEl, "measure").forEach((measureEl, measureIndex) => {
      let beatIndex = -1;
      for (const child of elements(measureEl)) {
        if (child.localName === "group") {
          beatIndex++;
          let slotIndex = 0;
          for (const gc of elements(child)) {
            if (gc.localName === "note" || gc.localName === "rest") {
              noteAt({ lineIndex, measureIndex, beatIndex, slotIndex });
              slotIndex++;
            } else if (MARKERS.has(gc.localName)) {
              marker(gc);
            }
          }
        } else if (child.localName === "note" || child.localName === "rest") {
          beatIndex++;
          noteAt({ lineIndex, measureIndex, beatIndex, slotIndex: 0 });
        } else if (MARKERS.has(child.localName)) {
          marker(child);
        }
      }
    });
  });

  return { bowSpans, parenSpans, linkSpans };
}

/**
 * A browser's native DOMParser never throws on malformed XML (unlike
 * Node's xmldom, which throws directly from parseFromString) - it silently
 * returns a document whose root is a <parsererror> element instead, in a
 * shape that differs per browser. Check the browser's error namespace.
 * A score can also contain a foreign extension named <parsererror>.
 */
function parserErrorMessage(doc) {
  const errorEl = doc.getElementsByTagNameNS(
    "http://www.mozilla.org/newlayout/xml/parsererror.xml", "parsererror",
  )[0];
  if (!errorEl) return null;
  return errorEl.textContent.trim().replace(/\s+/g, " ");
}

export function parse(source, options) {
  return parseDocument(source, options).parsed;
}

/** Read one DOM for both the score model and the converter's playback order. */
export function parseDocument(source, { warn = () => {} } = {}) {
  const doc = new DOMParser().parseFromString(source, "text/xml");
  const parseError = parserErrorMessage(doc);
  if (parseError !== null) throw new Error(`the XML is not well-formed: ${parseError}`);
  if (!doc.documentElement) throw new Error("the XML is not well-formed: no root element");
  const score = doc.documentElement;
  if (score.localName !== "thai-score")
    throw new Error(`invalid ThaiMusicXML document: expected <thai-score>, got <${score.localName}>`);
  if (score.namespaceURI !== NS)
    throw new Error(
      `unsupported ThaiMusicXML namespace "${score.namespaceURI ?? ""}"; expected "${NS}"`,
    );
  const version = score.getAttribute("version");
  if (version === null || version === "")
    throw new Error("invalid ThaiMusicXML document: <thai-score> has no version");
  const versionWarning = getVersionWarning(version);
  if (versionWarning) {
    warn(versionWarning);
    skipUnknownMarkup(score, warn);
  }
  if (score.getElementsByTagNameNS(NS, "ending").length) warn(legacyEndingWarning);

  const header = required(score, "header", "thai-score");
  const structureEl = required(score, "structure", "thai-score");
  const ensemble = required(score, "ensemble", "thai-score");
  const parts = els(ensemble, "part").map((p) => ({
    id: p.getAttribute("id"),
    type: p.getAttribute("type") || "pitched",
    stack: p.getAttribute("stack") || null,
    row: p.hasAttribute("row") ? Number(p.getAttribute("row")) : null,
    name: text(el(p, "instrument-name")),
    shortName: text(el(p, "instrument-short-name")),
  }));

  // <structure> in the order it lays the score out. A <repeat> contributes what
  // it wraps; the repeat itself prints nothing (see "Repeat brackets"), and
  // neither does a <play>: the section's grid is already on the page where it
  // was declared, and a return to it is written by the arranger as a กลับต้น
  // annotation rather than by printing the music a second time.
  //
  // Annotations and <br> keep their place in the sequence rather than being
  // gathered separately, because where an annotation sits is the only thing
  // that decides where it renders.
  const structure = [];
  const collect = (node) => {
    for (const child of elements(node)) {
      if (child.localName === "section")
        structure.push({
          kind: "section",
          id: child.getAttribute("id"),
          name: child.getAttribute("name"),
          exits: els(child, "exit").map((exit) => ({
            pass: passes(exit),
            afterLine: Number(exit.getAttribute("after-line")),
            cue: annotation(el(exit, "annotation")),
          })),
          // A bracket in the margin right of the grid; see "Repeat brackets".
          lineRepeats: els(child, "line-repeat").map((lr) => ({
            first: Number(lr.getAttribute("first")),
            last: Number(lr.getAttribute("last")),
            // A bare <line-repeat> is worth two plays, the bare ซ้ำ bracket.
            times: lr.hasAttribute("times") ? Number(lr.getAttribute("times")) : 2,
          })),
        });
      else if (child.localName === "annotation") {
        const note = annotation(child);
        if (note) structure.push({ kind: "annotation", ...note });
      } else if (child.localName === "br") structure.push({ kind: "br" });
      else if (child.localName === "repeat") collect(child);
      else if (child.localName === "direction") {
        // None of nathap, chan, or bpm reach the page on their own - see each
        // element's own Rendering section. bpm is read by showHeaderExtras;
        // chan is read by nothing at present (a generated section heading
        // used to combine it with the section's name, and no longer does),
        // and is kept because a <direction>'s place in the sequence is part
        // of what the document says, not a display decision to make here.
        const chanEl = el(child, "chan");
        const bpmEl = el(child, "bpm");
        structure.push({
          kind: "direction",
          chan: chanEl ? chanEl.getAttribute("value") : null,
          bpm: bpmEl ? Number(text(bpmEl)) : null,
        });
      }
    }
  };
  collect(structureEl);
  const sections = structure.filter((item) => item.kind === "section");

  // part id -> section id -> { annotations, lines, bow/paren/linkSpans, endings }
  const music = Object.create(null);
  for (const pd of els(score, "part-data")) {
    const partId = pd.getAttribute("part");
    const partType = parts.find((p) => p.id === partId)?.type;
    music[partId] = Object.create(null);
    for (const ref of els(pd, "section-ref")) {
      const lineEls = els(ref, "line");
      // Bow and parenthesis spans are invalid inside a text part, so there is
      // nothing to resolve there.
      const { bowSpans, parenSpans, linkSpans } =
        isTextPart(partType)
          ? { bowSpans: [], parenSpans: [], linkSpans: [] }
          : resolveSpans(lineEls);

      music[partId][ref.getAttribute("section")] = {
        // Annotations here belong to this part alone, and render above its
        // first row in the section.
        annotations: els(ref, "annotation").map(annotation).filter(Boolean),
        lines: lineEls.map((line) => parseLine(line, partType)),
        bowSpans,
        parenSpans,
        linkSpans,
        // An ending renders below the section, detached from the line(s) it
        // replaces, so it carries its own annotation and its own spans.
        endings: elements(ref).filter((child) => ["ending", "variation"].includes(child.localName)).map((endingEl) => {
          const endingLineEls = els(endingEl, "line");
          const spans =
            isTextPart(partType)
              ? { bowSpans: [], parenSpans: [], linkSpans: [] }
              : resolveSpans(endingLineEls);
          return {
            pass: passes(endingEl),
            sparse: endingEl.localName === "variation",
            annotations: els(endingEl, "annotation").map(annotation).filter(Boolean),
            lines: endingLineEls.map((line) => parseLine(line, partType)),
            bowSpans: spans.bowSpans,
            parenSpans: spans.parenSpans,
            linkSpans: spans.linkSpans,
          };
        }),
      };
    }
  }

  const parsed = {
    version,
    namespace: score.namespaceURI,
    title: text(el(header, "title")),
    composer: credit(el(header, "composer")),
    lyricist: credit(el(header, "lyricist")),
    arranger: credit(el(header, "arranger")),
    tuning: el(header, "tuning")?.getAttribute("reference") ?? null,
    license: text(el(header, "license")),
    parts,
    sections,
    structure,
    music,
  };
  return { root: score, parsed };
}
