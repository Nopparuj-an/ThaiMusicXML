---
title: <direction>
description: ระบุหน้าทับ ชั้น และความเร็วเป็นจังหวะต่อนาที
---

`<direction>` ใช้ระบุหน้าทับ ชั้น และความเร็วของเพลง

## องค์ประกอบแม่

- [`<structure>`](/th/reference/elements/structure/)
- [`<repeat>`](/th/reference/elements/repeat/)

## ลูก

- [`<nathap>`](/th/reference/elements/nathap/) - หน้าทับ (รอบจังหวะกลอง)
- [`<chan>`](/th/reference/elements/chan/) - ชั้น (ระดับชั้นจังหวะ)
- [`<bpm>`](/th/reference/elements/bpm/) กำหนดความเร็วเป็นจังหวะต่อนาที

## ตัวอย่าง

```xml
<direction>
  <nathap value="ปรบไก่" />
  <chan value="1" />
  <bpm>65</bpm>
</direction>
```

## การสอดคล้องมาตรฐาน

- `<direction>` จะมี `<nathap>`, `<chan>` และ `<bpm>` หรือไม่ก็ได้ แต่ละองค์ประกอบปรากฏได้ไม่เกินหนึ่งครั้ง จะเรียงลำดับอย่างไรก็ได้
