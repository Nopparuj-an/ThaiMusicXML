// Copyright 2026 Nopparuj Ananvoranich
// SPDX-License-Identifier: Apache-2.0

// The recommended values of <part instrument="...">, for validators, players,
// and an editor's instrument picker. IDs are RTGS romanizations joined with
// hyphens. The list is open: a document may use a value that is not here.
//
// `type` is the part type the instrument is usually written as. It is a
// default for a picker, and a part may declare another.
//
// The table in reference/instruments repeats this list. A test compares them.

export const INSTRUMENTS = [
  { id: "ranat-ek", th: "ระนาดเอก", type: "pitched" },
  { id: "ranat-thum", th: "ระนาดทุ้ม", type: "pitched" },
  { id: "ranat-ek-lek", th: "ระนาดเอกเหล็ก", type: "pitched" },
  { id: "ranat-thum-lek", th: "ระนาดทุ้มเหล็ก", type: "pitched" },
  { id: "khong-wong-yai", th: "ฆ้องวงใหญ่", type: "pitched" },
  { id: "khong-wong-lek", th: "ฆ้องวงเล็ก", type: "pitched" },
  { id: "khim", th: "ขิม", type: "pitched" },
  { id: "chakhe", th: "จะเข้", type: "pitched" },
  { id: "so-duang", th: "ซอด้วง", type: "pitched" },
  { id: "so-u", th: "ซออู้", type: "pitched" },
  { id: "so-sam-sai", th: "ซอสามสาย", type: "pitched" },
  { id: "krachappi", th: "กระจับปี่", type: "pitched" },
  { id: "khlui-phiang-o", th: "ขลุ่ยเพียงออ", type: "pitched" },
  { id: "khlui-lip", th: "ขลุ่ยหลิบ", type: "pitched" },
  { id: "khlui-u", th: "ขลุ่ยอู้", type: "pitched" },
  { id: "pi-nai", th: "ปี่ใน", type: "pitched" },
  { id: "pi-nok", th: "ปี่นอก", type: "pitched" },
  { id: "pi-chawa", th: "ปี่ชวา", type: "pitched" },
  { id: "voice", th: "ขับร้อง", type: "pitched" },
  { id: "ching", th: "ฉิ่ง", type: "unpitched" },
  { id: "chap-lek", th: "ฉาบเล็ก", type: "unpitched" },
  { id: "chap-yai", th: "ฉาบใหญ่", type: "unpitched" },
  { id: "krap", th: "กรับ", type: "unpitched" },
  { id: "mong", th: "โหม่ง", type: "unpitched" },
  { id: "taphon", th: "ตะโพน", type: "unpitched" },
  { id: "klong-that", th: "กลองทัด", type: "unpitched" },
  { id: "klong-khaek", th: "กลองแขก", type: "unpitched" },
  { id: "klong-khaek-tua-phu", th: "กลองแขกตัวผู้", type: "unpitched" },
  { id: "klong-khaek-tua-mia", th: "กลองแขกตัวเมีย", type: "unpitched" },
  { id: "thon", th: "โทน", type: "unpitched" },
  { id: "rammana", th: "รำมะนา", type: "unpitched" },
  { id: "thon-rammana", th: "โทน-รำมะนา", type: "unpitched" },
  { id: "klong-song-na", th: "กลองสองหน้า", type: "unpitched" },
];
