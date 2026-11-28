---
title: <instrument-short-name>
description: ชื่อย่อของพาร์ตสำหรับใช้กำกับแถวในโน้ตรวมวง
---

ใช้ `<instrument-short-name>` ระบุชื่อย่อของพาร์ต เช่น `ฆ้องวงใหญ่ R` สำหรับแถวมือขวาของฆ้องวงใหญ่

## องค์ประกอบแม่

[`<part>`](/th/reference/elements/part/)

## เนื้อหา

ระบุชื่อย่อเป็นข้อความ หากละองค์ประกอบนี้ไว้ โปรแกรมจะใช้ชื่อเต็มกำกับแถวในโน้ตรวมวง

## ตัวอย่าง

```xml
<part id="P2" stack="khong" row="1">
  <instrument-name>ฆ้องวงใหญ่ มือขวา</instrument-name>
  <instrument-short-name>ฆ้องวงใหญ่ R</instrument-short-name>
</part>
```

## การแสดงผล

ใช้แทน `<instrument-name>` ในคอลัมน์ป้ายชื่อวง ซึ่งมีพื้นที่ให้ใช้เพียงขอบหน้าเท่านั้น ดู [ชื่อเครื่องดนตรี](/th/reference/rendering/#ชื่อเครื่องดนตรี)
