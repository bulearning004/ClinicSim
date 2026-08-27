# PROJECT_BLUEPRINT.md

**Project:** Clinical Simulation — History Taking & Diagnostic Reasoning  
**Version:** 1.0 — Architecture Freeze v2  
**Primary Platform:** Google AI Studio → Build  
**Application Type:** Full-stack Web Application  
**Primary Language:** Thai  
**Status:** Designed  
**Last Updated:** 2026-08-25

---

# 1. PROJECT OVERVIEW

## 1.1 Project Name

**Clinical Simulation — History Taking & Diagnostic Reasoning**

แอปพลิเคชันจำลองสถานการณ์ทางคลินิกสำหรับให้นักศึกษาพยาบาล นักศึกษาแพทย์ และผู้เรียนในสายวิทยาศาสตร์สุขภาพ ฝึก:

1. การซักประวัติผู้ป่วย
2. การรวบรวมข้อมูลอาการสำคัญ
3. การค้นหาอาการร่วมและ Red Flags
4. การตั้งสมมติฐานโรค
5. การอธิบายเหตุผลทางคลินิก
6. การตัดสินใจขั้นต่อไป
7. การทบทวนจุดแข็งและจุดที่ยังซักไม่ครบ

AI จะสวมบทบาทเป็น **ผู้ป่วยจำลอง** และตอบคำถามด้วยภาษาไทยแบบภาษาพูดธรรมชาติ โดยไม่เปิดเผยชื่อโรคระหว่าง Simulation

---

# 2. PROBLEM DEFINITION

การฝึกซักประวัติแบบดั้งเดิมต้องอาศัย:

- ผู้สอน
- ผู้ป่วยจำลอง
- เพื่อนนักศึกษา
- สถานการณ์ที่เตรียมไว้ล่วงหน้า

ทำให้ผู้เรียนอาจมีโอกาสฝึกซ้ำได้จำกัด

Application นี้ช่วยสร้างสภาพแวดล้อมสำหรับการฝึกซักประวัติซ้ำได้ด้วยตนเองผ่าน Web Browser โดยมี AI Patient ที่ตอบสนองตามคำถามของผู้เรียน

ระบบมีเป้าหมายเพื่อการเรียนรู้และ formative feedback เท่านั้น

ระบบไม่ใช่:

- เครื่องมือวินิจฉัยโรคจริง
- Medical Device
- ระบบให้คำแนะนำแก่ผู้ป่วยจริง
- ระบบรับรองสมรรถนะทางคลินิก
- ระบบแทนการประเมินของอาจารย์

---

# 3. BUSINESS / EDUCATIONAL GOAL

เป้าหมายหลัก:

- เพิ่มโอกาสในการฝึกซักประวัติ
- ฝึกการถามอย่างเป็นระบบ
- ฝึก clinical reasoning
- ช่วยให้ผู้เรียนเห็นหัวข้อที่ตนเองมองข้าม
- ให้ feedback หลังจบสถานการณ์
- รองรับการฝึกด้วยตนเองผ่าน Web Browser
- ลดความจำเป็นในการมีผู้ป่วยจำลองสำหรับทุก session

---

# 4. TARGET USERS

## Primary User

**Learner**

ประกอบด้วย:

- นักศึกษาพยาบาล
- นักศึกษาแพทย์
- นักศึกษาวิทยาศาสตร์สุขภาพ
- ผู้เรียนที่กำลังฝึก History Taking

---

# 5. USER ROLES

Version 1 มีเพียงหนึ่ง Role:

| Capability | Learner |
|---|---:|
| เริ่ม Simulation | Yes |
| ดู Patient Card | Yes |
| ดู Vital Signs | Yes |
| ถาม AI Patient | Yes |
| ส่ง Diagnosis | Yes |
| ส่ง Clinical Reasoning | Yes |
| ส่ง Next Step | Yes |
| ดู Evaluation | Yes |
| ดูเฉลยหลังจบเคส | Yes |
| แก้ Case Definition | No |
| ดู Hidden Case Truth | No |
| ดู Scoring Rubric ระหว่างทำเคส | No |

ไม่มี:

- Student Account
- Instructor
- Admin
- Organization Role

ใน Version 1

---

# 6. AUTHENTICATION

## Version 1

**No Login**

ผู้ใช้สามารถเปิด Application ผ่าน Web Browser และเริ่ม Simulation ได้ทันที

ไม่มี:

- Email/Password
- Google Login
- Firebase Authentication
- User Profile
- Student ID

---

# 7. MVP SCOPE

## MUST HAVE

Version 1 ต้องมี:

- Web Application สร้างด้วย Google AI Studio Build Mode
- Responsive / Mobile-first
- รองรับภาษาไทย
- Clinical Simulation จำนวน 5 โรค
- Random hidden case selection
- Patient Card
- Vital Signs
- AI Patient Chat
- Multi-turn conversation
- Patient role guardrail
- Conversation tracking
- Submit Diagnosis
- Submit Clinical Reasoning
- Submit Next Step
- Disease-specific evaluation checklist
- History Coverage Score 0–100%
- Strengths
- Missed Topics
- Diagnosis Feedback
- Scientific Explanation
- Reveal Diagnosis หลังจบเคส
- Restart / New Simulation
- Loading state
- Empty state
- Error state
- Success state
- API failure handling
- Educational disclaimer

---

## SHOULD HAVE

- Typewriter-style patient response
- Question counter
- Maximum learner turns
- Progress indicator
- Retry when Gemini call fails
- Confirmation ก่อนจบ Simulation
- Scroll chat อัตโนมัติ
- Mobile-friendly evaluation dashboard

---

## COULD HAVE

- Practice by Disease
- Difficulty Level
- Timer
- Hint System
- Transcript review
- Differential diagnosis input

---

## LATER PHASE

- Login
- Student profile
- Instructor role
- Firestore
- Score history
- Classroom code
- Instructor dashboard
- Learning analytics
- Case authoring
- Multiple variants per disease
- Voice conversation
- Physical examination simulation
- OSCE mode
- LMS integration
- Certificate
- Export PDF

---

# 8. CLINICAL CASES

Version 1 มี **5 โรคเท่านั้น**

1. COVID-19
2. Influenza — ไข้หวัดใหญ่
3. Common Cold — ไข้หวัดธรรมดา
4. Acute Appendicitis — ไส้ติ่งอักเสบ
5. Gastritis — กระเพาะอาหารอักเสบ

ห้ามเพิ่มโรคอื่นใน Version 1 โดยอัตโนมัติ

---

# 9. CASE SELECTION RULE

ผู้เรียน **ไม่เลือกชื่อโรคก่อนเริ่มเคส**

หน้า Landing Page แสดง:

> เริ่มสถานการณ์จำลอง

เมื่อผู้เรียนกดเริ่ม:

```text
Start Simulation
→ Server randomly selects 1 of 5 cases
→ Diagnosis remains hidden
→ Return only public patient information
→ Enter ACTIVE state
```

Probability เริ่มต้น:

```text
COVID-19          20%
Influenza         20%
Common Cold       20%
Appendicitis      20%
Gastritis         20%
```

ทุกครั้งที่เริ่ม Simulation ใหม่ ให้สุ่มใหม่อย่างอิสระ

---

# 10. CASE PRIVACY RULE

ข้อมูลต่อไปนี้ต้องอยู่ **Server-side only**

- diagnosis
- case truth
- hidden symptoms
- pertinent negatives
- evaluation checklist
- scoring weights
- scientific explanation
- guardrail instructions
- expected clinical reasoning

React frontend ต้องไม่ได้รับข้อมูลเหล่านี้ก่อนจบ Simulation

Frontend จะได้รับเฉพาะ:

- patient display name
- age
- sex
- chief complaint
- appearance
- vital signs
- patient responses
- public session metadata

---

# 11. CASE 01 — COVID-19

## Internal Case ID

`covid19_v1`

## Patient

**ชื่อ:** คุณธนกฤต  
**อายุ:** 24 ปี  
**เพศ:** ชาย

## Chief Complaint

> "มีไข้ ไอ แล้วก็เจ็บคอมาสองวันครับ"

## Appearance

รู้สึกตัวดี ดูอ่อนเพลียเล็กน้อย สามารถพูดเป็นประโยคยาวได้

## Vital Signs

```text
Temperature:      38.1 °C
Heart Rate:       96 /min
Respiratory Rate: 19 /min
Blood Pressure:   118/74 mmHg
SpO₂:             97%
```

## Hidden Case Truth

- เริ่มมีอาการประมาณ 2 วัน
- เริ่มจากรู้สึกครั่นเนื้อครั่นตัวและเจ็บคอ
- มีไข้
- ไอแห้ง
- คัดจมูกเล็กน้อย
- ปวดศีรษะเล็กน้อย
- อ่อนเพลีย
- ปวดเมื่อยเล็กน้อยถึงปานกลาง
- ไม่มีหอบเหนื่อยขณะพัก
- ไม่มีเจ็บหน้าอก
- ไม่มีอาเจียน
- ไม่มีท้องเสีย
- การรับกลิ่นและรสยังปกติ
- เพื่อนร่วมห้องมีอาการทางเดินหายใจก่อนประมาณ 3 วัน
- ไม่มีโรคประจำตัวสำคัญ
- ไม่ใช้ยาประจำ
- ไม่มีประวัติแพ้ยาที่ทราบ

## High-value History Topics

- onset
- duration
- fever/chills
- cough
- sputum
- sore throat
- nasal symptoms
- dyspnea
- chest pain
- fatigue
- headache
- myalgia
- GI symptoms
- smell/taste changes
- sick contact / exposure
- relevant vaccination history
- comorbidity
- medication
- allergy
- red flags

## Simulation Diagnosis

**COVID-19**

การประเมินต้องอธิบายว่าอาการทางเดินหายใจสามารถ overlap กับ influenza และ common cold ได้ และ history เพียงอย่างเดียวไม่ควรถูกนำเสนอว่าเป็นหลักฐานยืนยันโรคแน่นอน

---

# 12. CASE 02 — INFLUENZA

## Internal Case ID

`influenza_v1`

## Patient

**ชื่อ:** คุณพิมพ์ชนก  
**อายุ:** 21 ปี  
**เพศ:** หญิง

## Chief Complaint

> "ตั้งแต่เมื่อคืนไข้ขึ้น ปวดเมื่อยไปหมด แล้วก็ไอค่ะ"

## Appearance

รู้สึกตัวดี ดูอ่อนเพลียและไม่สบายชัดเจน

## Vital Signs

```text
Temperature:      39.0 °C
Heart Rate:       106 /min
Respiratory Rate: 20 /min
Blood Pressure:   110/70 mmHg
SpO₂:             98%
```

## Hidden Case Truth

- เมื่อวานช่วงกลางวันยังปกติ
- ช่วงเย็นเริ่มมีอาการค่อนข้างฉับพลัน
- มีไข้สูง
- หนาวสั่น
- ปวดศีรษะ
- ปวดกล้ามเนื้อชัดเจน
- อ่อนเพลียมาก
- ไอแห้ง
- เจ็บคอเล็กน้อย
- มีน้ำมูกเล็กน้อย
- ไม่มีหอบเหนื่อย
- ไม่มีเจ็บหน้าอก
- ไม่มีอาเจียนหรือท้องเสีย
- มีเพื่อนในห้องเรียนป่วยคล้ายกัน
- ไม่มีโรคประจำตัวสำคัญ
- ไม่มีประวัติแพ้ยา

## High-value History Topics

- abrupt onset
- duration
- fever
- chills
- cough
- sore throat
- nasal symptoms
- marked myalgia
- headache
- fatigue
- dyspnea
- chest pain
- GI symptoms
- exposure
- vaccination
- comorbidity
- medication
- allergy
- red flags

## Simulation Diagnosis

**Influenza**

---

# 13. CASE 03 — COMMON COLD

## Internal Case ID

`common_cold_v1`

## Patient

**ชื่อ:** คุณณัฐดนัย  
**อายุ:** 20 ปี  
**เพศ:** ชาย

## Chief Complaint

> "น้ำมูกไหล คัดจมูก แล้วก็จามบ่อยครับ"

## Appearance

รู้สึกตัวดี พูดคุยได้ปกติ ไม่ดูป่วยหนัก

## Vital Signs

```text
Temperature:      37.2 °C
Heart Rate:       82 /min
Respiratory Rate: 18 /min
Blood Pressure:   120/76 mmHg
SpO₂:             99%
```

## Hidden Case Truth

- อาการค่อย ๆ เริ่มประมาณ 2 วัน
- น้ำมูกใส
- คัดจมูก
- จามบ่อย
- เจ็บคอเล็กน้อย
- ไอเล็กน้อย
- ไม่มีไข้สูง
- ไม่มีหนาวสั่น
- ปวดเมื่อยเพียงเล็กน้อย
- ไม่มีอ่อนเพลียมาก
- ไม่มีหอบเหนื่อย
- ไม่มีเจ็บหน้าอก
- ไม่มีอาเจียน
- ไม่มีท้องเสีย
- ยังรับประทานอาหารได้
- ไม่มีโรคประจำตัวสำคัญ
- ไม่มีประวัติแพ้ยา

## High-value History Topics

- onset
- duration
- rhinorrhea
- nasal congestion
- sneezing
- sore throat
- cough
- fever
- chills
- myalgia
- fatigue
- headache
- dyspnea
- chest pain
- exposure
- medication
- allergy
- red flags

## Simulation Diagnosis

**Common Cold**

---

# 14. CASE 04 — ACUTE APPENDICITIS

## Internal Case ID

`appendicitis_v1`

## Patient

**ชื่อ:** คุณกิตติ  
**อายุ:** 20 ปี  
**เพศ:** ชาย

## Chief Complaint

> "ปวดท้องมากครับ"

## Appearance

รู้สึกตัวดี สีหน้าไม่สบาย นั่งค่อนข้างนิ่งและพยายามไม่ขยับตัวมาก

## Vital Signs

```text
Temperature:      37.8 °C
Heart Rate:       102 /min
Respiratory Rate: 20 /min
Blood Pressure:   118/72 mmHg
SpO₂:             99%
```

## Hidden Case Truth

- เริ่มปวดประมาณ 12 ชั่วโมงก่อนมา
- เริ่มปวดตื้อบริเวณรอบสะดือ
- ต่อมาปวดชัดเจนขึ้น
- ปวดย้ายมาบริเวณท้องขวาล่าง
- ตอนนี้ปวดต่อเนื่อง
- Pain score ประมาณ 7/10
- เดิน ขยับตัว ไอ หรือมีแรงสะเทือนแล้วปวดมากขึ้น
- อยู่นิ่งแล้วรู้สึกสบายกว่า
- เบื่ออาหาร
- คลื่นไส้
- อาเจียน 1 ครั้ง
- มีไข้ต่ำ
- ไม่มีท้องเสีย
- ไม่มีปัสสาวะแสบขัด
- ไม่มีเลือดในปัสสาวะ
- ไม่มีประวัติอุบัติเหตุ
- ไม่มีโรคประจำตัวสำคัญ
- ไม่เคยผ่าตัดช่องท้อง
- ไม่มีประวัติแพ้ยาที่ทราบ

## High-value History Topics

- location
- onset
- duration
- character
- migration
- radiation
- severity
- aggravating factors
- relieving factors
- anorexia
- nausea
- vomiting
- fever
- bowel symptoms
- urinary symptoms
- previous episode
- previous surgery
- medication
- allergy
- red flags

## Simulation Diagnosis

**Acute Appendicitis**

---

# 15. CASE 05 — GASTRITIS

## Internal Case ID

`gastritis_v1`

## Patient

**ชื่อ:** คุณศิริพร  
**อายุ:** 28 ปี  
**เพศ:** หญิง

## Chief Complaint

> "ปวดแสบ ๆ ตรงลิ้นปี่ค่ะ แล้วก็คลื่นไส้"

## Appearance

รู้สึกตัวดี ไม่ซีด ไม่ดูป่วยหนัก มีสีหน้าไม่สบายเล็กน้อย

## Vital Signs

```text
Temperature:      36.9 °C
Heart Rate:       84 /min
Respiratory Rate: 18 /min
Blood Pressure:   116/72 mmHg
SpO₂:             99%
```

## Hidden Case Truth

- ปวดบริเวณลิ้นปี่
- ลักษณะปวดแสบและไม่สบายท้อง
- เริ่มประมาณ 2 วัน
- คลื่นไส้
- ไม่มีอาเจียนเป็นเลือด
- อิ่มเร็วกว่าปกติ
- เบื่ออาหารเล็กน้อย
- ไม่มีไข้
- ไม่มีปวดท้องขวาล่าง
- ไม่มีท้องเสีย
- ไม่มีถ่ายดำ
- ไม่มีเลือดออกทางทวารหนัก
- ไม่มีน้ำหนักลดผิดปกติ
- ช่วง 1–2 สัปดาห์ที่ผ่านมาใช้ยาแก้ปวดกลุ่ม NSAID บ่อยจากอาการปวดกล้ามเนื้อ
- ดื่มแอลกอฮอล์เป็นครั้งคราว
- ไม่มีโรคประจำตัวสำคัญ
- ไม่มีประวัติแพ้ยาที่ทราบ

## High-value History Topics

- location
- onset
- duration
- character
- severity
- relation to food
- nausea
- vomiting
- early satiety
- appetite
- NSAID use
- alcohol
- previous GI disease
- medication
- allergy
- hematemesis
- melena
- weight loss
- red flags

## Simulation Diagnosis

**Gastritis**

---

# 16. CLINICAL REFERENCE BASELINE

Clinical case content ของ Version 1 ให้ยึดกรอบข้อมูลจากแหล่งอ้างอิงหลักต่อไปนี้:

## Respiratory Cases

- CDC — Symptoms of COVID-19
- CDC — Clinical Presentation of COVID-19
- CDC — Clinical Signs and Symptoms of Influenza
- CDC — Cold Versus Flu
- CDC — About Common Cold

## Gastrointestinal Cases

- NIDDK — Symptoms & Causes of Appendicitis
- NIDDK — Diagnosis of Appendicitis
- NIDDK — Symptoms & Causes of Gastritis & Gastropathy
- NIDDK — Diagnosis of Gastritis & Gastropathy

---

# 17. CORE WORKFLOW

```text
OPEN APP
   ↓
LANDING / READY
   ↓
START SIMULATION
   ↓
SERVER RANDOMIZES CASE
   ↓
PATIENT CARD + VITAL SIGNS
   ↓
ACTIVE SIMULATION
   ↓
Learner Question
   ↓
Server validates request
   ↓
Resolve hidden case
   ↓
Gemini Patient Response
   ↓
Append Conversation
   ↓
Repeat
   ↓
Learner selects "สรุปผลและส่งการวินิจฉัย"
   ↓
SUBMITTING
   ↓
Diagnosis
Clinical Reasoning
Next Step
   ↓
Evaluation Engine
   ↓
Checklist Classification
   ↓
Deterministic Score Calculation
   ↓
COMPLETED
   ↓
Evaluation Dashboard
   ↓
Reveal Simulation Diagnosis
   ↓
START NEW CASE
```

---

# 18. STATE MODEL

- READY
- ACTIVE
- SUBMITTING
- COMPLETED

---

# 19. BUSINESS RULES & CONSTRAINTS

1. 1 Simulation มี 1 diagnosis truth เท่านั้น
2. Diagnosis ถูกสุ่มโดย server (COVID-19, Influenza, Common Cold, Appendicitis, Gastritis)
3. ผู้เรียนไม่เห็น diagnosis ก่อนจบเคส
4. AI Patient ห้ามบอก diagnosis
5. Patient AI ห้ามให้คะแนน และ Evaluator AI แยกหน้าที่ต่างหาก
6. History Score (0-100%) คำนวณแบบ Deterministic จาก Checklists ที่ครอบคลุม
7. No Firebase, No Database, No Login สำหรับ V1

---

# 20. IMPLEMENTATION ROADMAP

- **Milestone 1 — Application Foundation**: React shell, Theme (Teal/White/Soft Blue), Responsive layout, State machine (READY, ACTIVE, SUBMITTING, COMPLETED), Patient Card, Vital Signs, Chat container.
- **Milestone 2 — Clinical Case Engine**: Server-side 5 cases, Session token handling, Case registry.
- **Milestone 3 — AI Patient + Guardrail**: Server-side Gemini integration, Patient conversation, Anti-jailbreak role guardrail.
- **Milestone 4 — Evaluation & Scoring**: Submission processing, Gemini semantic classification for checklists, Deterministic scoring formula.
- **Milestone 5 — Evaluation Dashboard**: Comprehensive report, Coverage score, Strengths/Missed topics, Diagnosis/Reasoning/Next-step feedback, Diagnosis reveal & Scientific explanation.
- **Milestone 6 — QA & Stabilization**: Full end-to-end verification across all 5 cases.
