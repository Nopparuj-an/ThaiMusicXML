---
title: <structure>
description: กำหนดว่าจะเล่นท่อนใด เรียงลำดับอย่างไร เล่นกี่เที่ยว และใช้คำกำกับใดในแต่ละช่วง
---

`<structure>` กำหนดว่าจะเล่นท่อนใด เรียงลำดับอย่างไร เล่นกี่เที่ยว และใช้คำกำกับใดในแต่ละช่วง

## องค์ประกอบแม่

[`<thai-score>`](/th/reference/elements/thai-score/)

## ลูก

ลำดับของ:

- [`<annotation>`](/th/reference/elements/annotation/)
- [`<br>`](/th/reference/elements/br/)
- [`<direction>`](/th/reference/elements/direction/)
- [`<section>`](/th/reference/elements/section/)
- [`<play>`](/th/reference/elements/play/)
- [`<repeat>`](/th/reference/elements/repeat/)

ปรากฏลำดับใดก็ได้และซ้ำได้

## ลำดับท่อน

บนหน้าโน้ต ท่อนต่าง ๆ เรียงตามตำแหน่งที่ประกาศ `<section>` รวมถึงท่อนที่อยู่ภายใน [`<repeat>`](/th/reference/elements/repeat/) ด้วย เวลาเล่นให้ไล่ตามลำดับในเอกสาร เมื่อถึงช่วงที่ซ้ำ ให้เล่นช่วงนั้นจนครบจำนวนเที่ยวก่อนเล่นต่อ

เมื่อถึง `<section>` ให้เล่นท่อนที่ประกาศตรงนั้น เมื่อถึง [`<play>`](/th/reference/elements/play/) ให้เล่นท่อนที่อ้างถึง แม้ว่าจะประกาศท่อนนั้นไว้ภายหลังในไฟล์ ทุกเที่ยวใช้ข้อมูลของพาร์ตชุดเดียวกัน

## ทิศทาง

[`<direction>`](/th/reference/elements/direction/) มีผล ณ จุดที่ปรากฏและคงอยู่จน `<direction>` อื่นเปลี่ยนการตั้งค่าเดียวกัน ตัวประมวลผลอ่าน `<structure>` จากบนลงล่าง และคำกำกับมีผลกับทุกพาร์ต

ถ้ามีคำกำกับอยู่ภายใน `<repeat>` ให้ใช้คำกำกับนั้นทุกเที่ยวที่เล่นมาถึงตำแหน่งเดิม

## หมายเหตุประกอบและตัดบรรทัด

`<annotation>` หรือ `<br>` ภายใน `<repeat>` พิมพ์ครั้งเดียว ณ ตำแหน่งในเอกสาร ไม่ซ้ำตามรอบ

## ตัวอย่าง

```xml
<structure>
  <annotation>Example Comments</annotation>
  <direction>
    <nathap value="ปรบไก่" />
    <chan value="1" />
    <bpm>65</bpm>
  </direction>
  <annotation>บรรทัดที่ 1 มี 7 ห้อง</annotation>
  <repeat times="2">
    <section id="s1" name="ท่อน 1" />
  </repeat>
  <annotation>End of section 1 message</annotation>
</structure>
```
