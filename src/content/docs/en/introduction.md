---
title: ThaiMusicXML v1.x
description: "ThaiMusicXML v1.x covers instrumental parts, lyrics, chord symbols, sections with repeats and endings, and performance markings."
---

:::caution[Work in progress]
ThaiMusicXML v1.x is still in development. Some parts of the specification may be incomplete or change without notice.

Read the [v1.0 release](/en/v1_0/introduction/).
:::

## Abstract

ThaiMusicXML is an open XML format for Thai traditional music (เพลงไทยเดิม/Phleng Thai Doem). A file describes an arrangement. It gives the title, identifies the sections (ท่อน), and records the parts and what each one plays. The arranger can also specify a tuning reference. The music follows the same grid musicians read on paper.

Version 1.x supports pitched parts, unpitched parts such as ฉิ่ง, lyrics, and chord symbols. Sections can repeat and have different endings on different passes. The notation includes octave dots, subdivided beats, curves for bow strokes and gestures, and cued passages. Arrangers can also write their own markings on the score.

A RELAX NG schema defines the file structure. The element pages give the conformance rules the schema cannot express.

## About this project

Read [about the project](/en/about/).

## Try it now

Try ThaiMusicXML in the [Playground](/en/playground/).
