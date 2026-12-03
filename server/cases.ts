import { EvaluationChecklistItem, PublicPatientData } from '../src/types.js';

export interface HiddenClinicalCase {
  id: string;
  diagnosis: string;
  category: 'respiratory' | 'abdominal';
  publicPatient: PublicPatientData;
  caseTruth: {
    onsetAndTimeline: string;
    symptoms: string[];
    pertinentNegatives: string[];
    exposureHistory: string[];
    underlyingAndMedications: string[];
    allergyHistory: string[];
    detailedStory: string;
  };
  evaluationChecklist: EvaluationChecklistItem[];
  redFlags: string[];
  scientificReasoning: string;
}

export const CLINICAL_CASES: Record<string, HiddenClinicalCase> = {
  covid19_v1: {
    id: 'covid19_v1',
    diagnosis: 'COVID-19',
    category: 'respiratory',
    publicPatient: {
      portraitKey: 'patient_01',
      displayName: 'คุณธนกฤต',
      age: 24,
      sex: 'ชาย',
      chiefComplaint: 'มีไข้ ไอ แล้วก็เจ็บคอมาสองวันครับ',
      appearance: 'รู้สึกตัวดี ดูอ่อนเพลียเล็กน้อย สามารถพูดเป็นประโยคยาวได้',
      vitalSigns: {
        temperature: '38.1 °C',
        heartRate: '96 /min',
        respiratoryRate: '19 /min',
        bloodPressure: '118/74 mmHg',
        spo2: '97%',
      },
    },
    caseTruth: {
      onsetAndTimeline: 'เริ่มมีอาการเมื่อประมาณ 2 วันก่อน โดยเริ่มจากรู้สึกครั่นเนื้อครั่นตัวและเจ็บคอ แล้วตามด้วยมีไข้และไอ',
      symptoms: [
        'มีไข้วัดได้ 38.1 °C',
        'ไอแห้งๆ เป็นหลัก ไม่มีเสมหะข้น',
        'เจ็บคอและคัดจมูกเล็กน้อย',
        'ปวดศีรษะเล็กน้อย',
        'อ่อนเพลียและปวดเมื่อยตัวเล็กน้อยถึงปานกลาง',
      ],
      pertinentNegatives: [
        'ไม่มีอาการหอบเหนื่อยหรือหายใจลำบากขณะพัก',
        'ไม่มีอาการเจ็บแน่นหน้าอก',
        'ไม่มีคลื่นไส้ อาเจียน หรือท้องเสีย',
        'การรับรู้กลิ่นและรสชาติยังคงปกติ',
      ],
      exposureHistory: [
        'เพื่อนร่วมห้องพัก (Roommate) เริ่มมีไข้และไอคล้ายกันเมื่อ 3 วันก่อน และเพิ่งตรวจ ATK พบผลบวก',
      ],
      underlyingAndMedications: [
        'ไม่มีโรคประจำตัวสำคัญ',
        'ไม่มียาที่ต้องรับประทานประจำ ได้รับวัคซีน COVID-19 ครบโดสพื้นฐานเมื่อ 2 ปีก่อน',
      ],
      allergyHistory: ['ไม่มีประวัติแพ้ยาหรือแพ้อาหารที่ทราบ'],
      detailedStory:
        'ผู้ป่วยเป็นชายอายุ 24 ปี เริ่มมีอาการไม่สบาย 2 วันก่อน เริ่มจากเจ็บคอ ครั่นเนื้อครั่นตัว มีไข้ต่ำๆ ถึงปานกลาง และไอแห้งๆ เพื่อนร่วมห้องเพิ่งมีอาการทางเดินหายใจและผลตรวจเป็นโควิด ผู้ป่วยไม่มีอาการหอบเหนื่อย เดินไปไหนมาไหนได้ปกติ รับประทานอาหารได้ การรับกลิ่นยังได้กลิ่นปกติ',
    },
    evaluationChecklist: [
      {
        key: 'onset_duration',
        labelTh: 'ระยะเวลาและการเริ่มต้นของอาการ (Onset & Duration)',
        description: 'ซักถามว่าเริ่มเป็นมานานกี่วัน อาการเริ่มอย่างไร',
        weight: 10,
        critical: true,
      },
      {
        key: 'fever_character',
        labelTh: 'ลักษณะไข้และอาการหนาวสั่น (Fever & Chills)',
        description: 'ซักประวัติเรื่องไข้ อุณหภูมิ มีหนาวสั่นร่วมด้วยหรือไม่',
        weight: 10,
        critical: true,
      },
      {
        key: 'cough_sputum',
        labelTh: 'ลักษณะการไอและเสมหะ (Cough & Sputum)',
        description: 'ถามลักษณะการไอ ไอแห้งหรือมีเสมหะ สีของเสมหะ',
        weight: 10,
        critical: true,
      },
      {
        key: 'upper_airway',
        labelTh: 'อาการทางเดินหายใจส่วนบน (Sore throat, Rhinorrhea, Congestion)',
        description: 'ซักถามเจ็บคอ น้ำมูก คัดจมูก จาม',
        weight: 10,
        critical: false,
      },
      {
        key: 'dyspnea_redflags',
        labelTh: 'อาการหอบเหนื่อยและเจ็บหน้าอก (Dyspnea & Chest Pain - Red Flags)',
        description: 'ประเมินสัญญาณอันตราย หายใจลำบาก เหนื่อยหอบ เจ็บแน่นหน้าอก',
        weight: 15,
        critical: true,
      },
      {
        key: 'systemic_symptoms',
        labelTh: 'อาการร่วมทางกาย (Myalgia, Fatigue, Headache, Taste/Smell)',
        description: 'ถามอาการปวดเมื่อยกล้ามเนื้อ อ่อนเพลีย ปวดศีรษะ หรือการรับรส/กลิ่นเปลี่ยน',
        weight: 10,
        critical: false,
      },
      {
        key: 'gi_symptoms',
        labelTh: 'อาการทางระบบทางเดินอาหาร (GI Symptoms)',
        description: 'ถามคลื่นไส้ อาเจียน ท้องเสีย ท้องอืด',
        weight: 5,
        critical: false,
      },
      {
        key: 'sick_contact',
        labelTh: 'ประวัติสัมผัสผู้ป่วยและการแพร่ระบาด (Exposure & Sick Contact)',
        description: 'ถามประวัติคนใกล้ชิด เพื่อนร่วมบ้าน/ที่ทำงานมีอาการป่วยหรือติดเชื้อหรือไม่',
        weight: 15,
        critical: true,
      },
      {
        key: 'vaccination_history',
        labelTh: 'ประวัติวัคซีน (COVID-19 & Flu Vaccination)',
        description: 'ถามประวัติการฉีดวัคซีนป้องกันโรคทางเดินหายใจ',
        weight: 5,
        critical: false,
      },
      {
        key: 'underlying_allergy',
        labelTh: 'โรคประจำตัว ยาประจำ และประวัติแพ้ยา (Comorbidities, Meds, Allergy)',
        description: 'ถามโรคประจำตัว การใช้ยา และการแพ้ยา',
        weight: 10,
        critical: false,
      },
    ],
    redFlags: ['หายใจเหนื่อยหอบ', 'เจ็บแน่นหน้าอก', 'SpO2 ต่ำกว่า 95%', 'สับสน ซึมลง'],
    scientificReasoning:
      'ผู้ป่วยมีอาการไข้ เจ็บคอ ไอแห้ง อ่อนเพลีย ร่วมกับประวัติสัมผัสใกล้ชิดผู้ป่วยโรคทางเดินหายใจ (เพื่อนร่วมห้อง) ซึ่งตรงกับลักษณะ clinical presentation ของ COVID-19 แม้ว่าอาการจะมีความคล้ายคลึงกับ Influenza หรือ Common Cold แต่ระยะฟักตัว 2-3 วัน และประวัติ contact ชัดเจนเป็นข้อบ่งชี้สำคัญที่ต้องแยกโรคด้วยการตรวจ ATK/RT-PCR',
  },

  influenza_v1: {
    id: 'influenza_v1',
    diagnosis: 'Influenza',
    category: 'respiratory',
    publicPatient: {
      portraitKey: 'patient_02',
      displayName: 'คุณพิมพ์ชนก',
      age: 21,
      sex: 'หญิง',
      chiefComplaint: 'ตั้งแต่เมื่อคืนไข้ขึ้น ปวดเมื่อยไปหมด แล้วก็ไอค่ะ',
      appearance: 'รู้สึกตัวดี ดูอ่อนเพลียและไม่สบายชัดเจน หน้าตาอิดโรย',
      vitalSigns: {
        temperature: '39.0 °C',
        heartRate: '106 /min',
        respiratoryRate: '20 /min',
        bloodPressure: '110/70 mmHg',
        spo2: '98%',
      },
    },
    caseTruth: {
      onsetAndTimeline: 'เมื่อวานตอนกลางวันยังเรียนปกติ พอช่วงค่ำเริ่มหนาวสั่นและไข้พุ่งสูงขึ้นอย่างรวดเร็ว (Abrupt onset) ภายในไม่กี่ชั่วโมง',
      symptoms: [
        'ไข้สูงมาก วัดได้ 39.0 °C ร่วมกับหนาวสั่น',
        'ปวดเมื่อยกล้ามเนื้อและปวดกระดูกทั่วตัวอย่างรุนแรง (Marked myalgia)',
        'ปวดศีรษะบริเวณหน้าผากและเบ้าตา',
        'อ่อนเพลียหมดแรง ลุกแทบไม่ไหว (Severe prostration/fatigue)',
        'ไอแห้งๆ และเจ็บคอเล็กน้อย',
        'มีน้ำมูกใสและคัดจมูกเล็กน้อย',
      ],
      pertinentNegatives: [
        'ไม่มีอาการหอบเหนื่อยขณะพัก หรือหายใจมีเสียงหวีด',
        'ไม่มีเจ็บแน่นหน้าอก',
        'ไม่มีคลื่นไส้ อาเจียน หรือท้องเสีย',
        'การรับกลิ่นและรสชาติยังปกติ',
      ],
      exposureHistory: [
        'เพื่อนในกลุ่มที่มหาวิทยาลัย 2 คนมีไข้สูงนอนพักอยู่หอพักเมื่อ 2 วันก่อน',
      ],
      underlyingAndMedications: [
        'ไม่มีโรคประจำตัวสำคัญ',
        'ไม่ได้ฉีดวัคซีนไข้หวัดใหญ่ประจำปีนี้',
        'กินยาลดไข้พาราเซตามอลไป 1 เม็ดเมื่อเช้า ไข้ลงเล็กน้อยแล้วกลับมาสูงอีก',
      ],
      allergyHistory: ['ไม่มีประวัติแพ้ยา'],
      detailedStory:
        'ผู้ป่วยหญิงอายุ 21 ปี มีอาการเริ่มฉับพลันช่วงค่ำวานนี้ด้วยไข้สูง หนาวสั่น ปวดเมื่อยตัวรุนแรง ปวดศีรษะ และอ่อนเพลียมาก มีไอแห้งและเจ็บคอเล็กน้อย เพื่อนในห้องเรียนมีอาการป่วยคล้ายกัน ไม่ได้รับวัคซีนไข้หวัดใหญ่ปีนี้',
    },
    evaluationChecklist: [
      {
        key: 'abrupt_onset',
        labelTh: 'ลักษณะการเริ่มต้นที่ฉับพลันและระยะเวลา (Abrupt Onset & Timeline)',
        description: 'ซักถามการเริ่มมีอาการอย่างรวดเร็ว (ภายในไม่กี่ชั่วโมง) หรือค่อยเป็นค่อยไป',
        weight: 15,
        critical: true,
      },
      {
        key: 'high_fever_chills',
        labelTh: 'ไข้สูงและหนาวสั่น (High Fever & Chills)',
        description: 'ถามระดับความสูงของไข้ และอาการหนาวสั่นสะท้าน',
        weight: 15,
        critical: true,
      },
      {
        key: 'severe_myalgia',
        labelTh: 'อาการปวดเมื่อยกล้ามเนื้อและปวดศีรษะ (Prominent Myalgia & Headache)',
        description: 'ถามความรุนแรงของอาการปวดเมื่อยตัวและปวดศีรษะ',
        weight: 15,
        critical: true,
      },
      {
        key: 'fatigue_prostration',
        labelTh: 'ความอ่อนเพลียและหมดแรง (Fatigue & Malaise)',
        description: 'ถามผลกระทบต่อกิจกรรม ความเพลียและหมดแรง',
        weight: 10,
        critical: false,
      },
      {
        key: 'respiratory_symptoms',
        labelTh: 'อาการทางระบบทางเดินหายใจ (Cough, Sore throat, Rhinorrhea)',
        description: 'ถามลักษณะการไอ เจ็บคอ น้ำมูก',
        weight: 10,
        critical: false,
      },
      {
        key: 'dyspnea_redflags',
        labelTh: 'การคัดกรองอาการรุนแรง (Dyspnea & Chest Pain - Red Flags)',
        description: 'ประเมินว่ามีอาการหอบเหนื่อย แน่นหน้าอก หรือหายใจเร็วหรือไม่',
        weight: 15,
        critical: true,
      },
      {
        key: 'exposure_history',
        labelTh: 'ประวัติการสัมผัสผู้ป่วยใกล้ชิด (Exposure & Clustering)',
        description: 'ถามประวัติเพื่อนในกลุ่มหรือคนรอบข้างมีอาการคล้ายกันหรือไม่',
        weight: 10,
        critical: false,
      },
      {
        key: 'vaccination_history',
        labelTh: 'ประวัติวัคซีนไข้หวัดใหญ่ (Influenza Vaccine Status)',
        description: 'ถามว่าเคยได้รับวัคซีนไข้หวัดใหญ่ประจำปีหรือไม่',
        weight: 5,
        critical: false,
      },
      {
        key: 'underlying_allergy_meds',
        labelTh: 'โรคประจำตัว การใช้ยา และการแพ้ยา (Underlying, Medications & Allergies)',
        description: 'ถามโรคประจำตัว ยาลดไข้ที่ทาน และประวัติแพ้ยา',
        weight: 5,
        critical: false,
      },
    ],
    redFlags: ['ไข้สูงลอยไม่ลดลง', 'หายใจหอบเหนื่อย', 'เจ็บหน้าอก', 'ขาดน้ำรุนแรง'],
    scientificReasoning:
      'ลักษณะเด่นของ Influenza (ไข้หวัดใหญ่) คือการเริ่มต้นที่ฉับพลัน (Abrupt onset) ภายในเวลาไม่กี่ชั่วโมง พร้อมไข้สูง (High grade fever) หนาวสั่น และอาการทั่วร่างกายที่รุนแรงโดดเด่น เช่น ปวดเมื่อยกล้ามเนื้อรุนแรง (Prominent myalgia) ปวดศีรษะ และอ่อนเพลียมาก ต่างจาก Common Cold ที่อาการค่อยเป็นค่อยไปและเด่นที่ทางเดินหายใจส่วนบน',
  },

  common_cold_v1: {
    id: 'common_cold_v1',
    diagnosis: 'Common Cold',
    category: 'respiratory',
    publicPatient: {
      portraitKey: 'patient_03',
      displayName: 'คุณณัฐดนัย',
      age: 20,
      sex: 'ชาย',
      chiefComplaint: 'น้ำมูกไหล คัดจมูก แล้วก็จามบ่อยครับ',
      appearance: 'รู้สึกตัวดี พูดคุยได้คล่องแคล่ว ไม่ดูป่วยหนักหรืออิดโรย',
      vitalSigns: {
        temperature: '37.2 °C',
        heartRate: '82 /min',
        respiratoryRate: '18 /min',
        bloodPressure: '120/76 mmHg',
        spo2: '99%',
      },
    },
    caseTruth: {
      onsetAndTimeline: 'ค่อยๆ เริ่มมีอาการมา 2 วัน เริ่มจากระคายคอ จาม แล้วตามด้วยน้ำมูกไหลใสๆ คัดจมูก',
      symptoms: [
        'น้ำมูกใส ไหลตลอด',
        'คัดจมูก แน่นจมูกทั้งสองข้าง',
        'จามบ่อย',
        'เจ็บคอหรือระคายคอเล็กน้อย',
        'ไอแห้งเล็กน้อย คันคอ',
        'มีไข้ต่ำๆ หรือรู้สึกอุ่นๆ เท่านั้น วัดได้ 37.2 °C',
      ],
      pertinentNegatives: [
        'ไม่มีไข้สูง และไม่มีอาการหนาวสั่น',
        'ไม่มีปวดเมื่อยกล้ามเนื้อรุนแรง มีแค่เมื่อยตัวเล็กน้อย',
        'ไม่อ่อนเพลียมาก ยังไปเรียนและทำกิจกรรมได้ตามปกติ',
        'ไม่มีอาการหอบเหนื่อย หรือเจ็บแน่นหน้าอก',
        'ไม่มีคลื่นไส้ อาเจียน หรือท้องเสีย',
        'รับประทานอาหารได้ปกติ',
      ],
      exposureHistory: [
        'ช่วงนี้อากาศเปลี่ยน ฝนตกบ่อย ไม่มีประวัติใกล้ชิดคนป่วยหนัก',
      ],
      underlyingAndMedications: [
        'ไม่มีโรคประจำตัวสำคัญ',
        'ทานยาลดน้ำมูก CPM ไป 1 เม็ด รู้สึกง่วงเล็กน้อย',
      ],
      allergyHistory: ['ไม่มีประวัติแพ้ยา'],
      detailedStory:
        'ผู้ป่วยชายอายุ 20 ปี มีอาการค่อยเป็นค่อยไป 2 วัน เด่นที่อาการทางเดินหายใจส่วนบน ได้แก่ น้ำมูกใส คัดจมูก จาม และระคายคอ ไม่มีไข้สูง ไม่อ่อนเพลีย ไม่มีอาการหอบเหนื่อย สภาพทั่วไปดูแข็งแรงดี',
    },
    evaluationChecklist: [
      {
        key: 'onset_progression',
        labelTh: 'การเริ่มต้นและระยะเวลาที่เป็น (Gradual Onset & Duration)',
        description: 'ถามระยะเวลาและลักษณะการเริ่มที่เป็นแบบค่อยเป็นค่อยไป',
        weight: 10,
        critical: false,
      },
      {
        key: 'rhinorrhea_congestion',
        labelTh: 'อาการน้ำมูก คัดจมูก และจาม (Rhinorrhea, Congestion & Sneezing)',
        description: 'ซักถามลักษณะน้ำมูก (ใส/ข้น) อาการคัดจมูก และการจาม',
        weight: 20,
        critical: true,
      },
      {
        key: 'throat_cough',
        labelTh: 'อาการเจ็บคอและไอ (Sore Throat & Cough Character)',
        description: 'ถามอาการเจ็บคอ ระคายคอ และลักษณะการไอ',
        weight: 15,
        critical: true,
      },
      {
        key: 'fever_assessment',
        labelTh: 'การประเมินไข้ (Fever Assessment - Absence of high fever)',
        description: 'ถามเรื่องไข้ มีไข้สูงหรือหนาวสั่นหรือไม่ (Pertinent negative)',
        weight: 15,
        critical: true,
      },
      {
        key: 'systemic_severity',
        labelTh: 'การประเมินอาการทางร่างกาย (Absence of severe myalgia/fatigue)',
        description: 'ถามว่ามีปวดเมื่อยรุนแรง หรืออ่อนเพลียหมดแรงหรือไม่',
        weight: 15,
        critical: true,
      },
      {
        key: 'respiratory_redflags',
        labelTh: 'การคัดกรองสัญญาณอันตราย (Dyspnea & Chest Pain Screen)',
        description: 'ประเมินอาการเหนื่อยหอบ หายใจลำบาก หรือเจ็บหน้าอก',
        weight: 15,
        critical: true,
      },
      {
        key: 'medication_allergy',
        labelTh: 'ประวัติยาที่ใช้และโรคประจำตัว (Medications, Allergy, Underlying)',
        description: 'ถามการใช้ยาแก้แพ้/ลดน้ำมูก ประวัติโรคประจำตัว และการแพ้ยา',
        weight: 10,
        critical: false,
      },
    ],
    redFlags: ['หายใจหอบเหนื่อย', 'เจ็บแน่นหน้าอก', 'ไข้สูงเกิน 3 วัน', 'กลืนลำบากมาก'],
    scientificReasoning:
      'Common Cold (ไข้หวัดธรรมดา) มักเกิดจาก Rhinovirus และไวรัสทางเดินหายใจอื่นๆ โดยมีลักษณะเด่นคืออาการทางเดินหายใจส่วนบน (Rhinorrhea, Nasal congestion, Sneezing, Sore throat) ที่ค่อยๆ เป็น (Gradual onset) โดยไม่มีไข้สูงหรืออาการทั่วตัวรุนแรง (Minimal systemic symptoms / mild malaise) ซึ่งแตกต่างอย่างชัดเจนจากไข้หวัดใหญ่และโควิด-19',
  },

  appendicitis_v1: {
    id: 'appendicitis_v1',
    diagnosis: 'Acute Appendicitis',
    category: 'abdominal',
    publicPatient: {
      portraitKey: 'patient_04',
      displayName: 'คุณกิตติ',
      age: 20,
      sex: 'ชาย',
      chiefComplaint: 'ปวดท้องมากครับ',
      appearance: 'รู้สึกตัวดี สีหน้าไม่สบาย นั่งค่อนข้างนิ่ง งอตัวเล็กน้อย พยายามไม่ขยับตัวแรง',
      vitalSigns: {
        temperature: '37.8 °C',
        heartRate: '102 /min',
        respiratoryRate: '20 /min',
        bloodPressure: '118/72 mmHg',
        spo2: '99%',
      },
    },
    caseTruth: {
      onsetAndTimeline: 'เริ่มมีอาการปวดท้องเมื่อประมาณ 12 ชั่วโมงก่อน ช่วงแรกเริ่มปวดตื้อๆ แน่นๆ บริเวณรอบสะดือ (Periumbilical area) จากนั้นประมาณ 4-6 ชั่วโมงต่อมา อาการปวดย้ายตำแหน่งมาชัดเจนที่ท้องน้อยข้างขวา (Right Lower Quadrant - RLQ)',
      symptoms: [
        'ปวดท้องน้อยด้านขวา (RLQ pain) อย่างต่อเนื่องและรุนแรงขึ้นเรื่อยๆ (Constant & worsening pain)',
        'ระดับความปวด 7/10',
        'อาการปวดมากขึ้นชัดเจนเวลาเดิน ขยับตัว ไอ หรือเวลารถสะเทือน (Aggravated by movement/cough)',
        'รู้สึกสบายขึ้นเวลานอนงอเข่าอยู่นิ่งๆ',
        'เบื่ออาหารอย่างมาก (Anorexia) กินอะไรไม่ลงตั้งแต่เมื่อคืน',
        'มีอาการคลื่นไส้ และอาเจียนออกมา 1 ครั้ง',
        'มีไข้ต่ำๆ วัดได้ 37.8 °C',
      ],
      pertinentNegatives: [
        'ไม่มีอาการท้องเสีย ถ่ายเหลว หรือถ่ายเป็นมูกเลือด',
        'ไม่มีอาการปัสสาวะแสบขัด ปัสสาวะบ่อย หรือปัสสาวะมีเลือดปน',
        'ไม่มีอาการปวดร้าวไปที่หลังหรือขาหนีบ',
        'ไม่มีประวัติได้รับอุบัติเหตุกระทบกระแทกหน้าท้อง',
      ],
      exposureHistory: ['ไม่มีประวัติกินอาหารผิดสำแดงร่วมกับผู้อื่น'],
      underlyingAndMedications: [
        'ไม่มีโรคประจำตัว ไม่เคยผ่าตัดช่องท้อง',
        'ทานยาพาราเซตามอลไป 1 เม็ดไม่ดีขึ้น ยังไม่ได้ทานยาแก้ปวดเกร็งท้อง',
      ],
      allergyHistory: ['ไม่มีประวัติแพ้ยาที่ทราบ'],
      detailedStory:
        'ผู้ป่วยชายอายุ 20 ปี เริ่มปวดท้องรอบสะดือ 12 ชม. ก่อน แล้วย้ายมาปวดท้องน้อยขวาอย่างต่อเนื่อง ปวดมากขึ้นเวลาขยับตัว ไอ หรือเดิน มีเบื่ออาหาร คลื่นไส้ อาเจียน 1 ครั้ง และไข้ต่ำๆ ไม่มีอาการทางเดินปัสสาวะหรือท้องเสีย',
    },
    evaluationChecklist: [
      {
        key: 'pain_onset_migration',
        labelTh: 'ตำแหน่งและการย้ายที่ของอาการปวด (Pain Location & Migration)',
        description: 'ซักถามจุดเริ่มต้นของอาการปวด (รอบสะดือ) และการย้ายตำแหน่งมาที่ท้องขวาล่าง (RLQ)',
        weight: 20,
        critical: true,
      },
      {
        key: 'pain_character_severity',
        labelTh: 'ลักษณะ ความต่อเนื่อง และความรุนแรงของอาการปวด (Character, Duration & Severity)',
        description: 'ถามลักษณะปวดตื้อ/ปวดบิด ปวดตลอดเวลาหรือเป็นพักๆ และคะแนนความปวด',
        weight: 10,
        critical: true,
      },
      {
        key: 'aggravating_relieving',
        labelTh: 'ปัจจัยกระตุ้นและบรรเทา (Aggravating & Relieving Factors / Movement pain)',
        description: 'ถามว่าปวดมากขึ้นเวลาเดิน ขยับตัว ไอ หรือกระแทกหรือไม่',
        weight: 15,
        critical: true,
      },
      {
        key: 'anorexia_nausea_vomiting',
        labelTh: 'อาการเบื่ออาหาร คลื่นไส้ อาเจียน (Anorexia, Nausea, Vomiting)',
        description: 'ถามความอยากอาหาร อาการคลื่นไส้ และการอาเจียน (Classic triad)',
        weight: 15,
        critical: true,
      },
      {
        key: 'fever_assessment',
        labelTh: 'ประวัติไข้ (Low-grade fever)',
        description: 'ถามประวัติไข้ หรือความรู้สึกร้อนผ่าวหนาวสั่น',
        weight: 10,
        critical: false,
      },
      {
        key: 'bowel_urinary_symptoms',
        labelTh: 'อาการทางระบบขับถ่ายและทางเดินปัสสาวะ (Bowel & Urinary Pertinent Negatives)',
        description: 'ถามเรื่องท้องเสีย ถ่ายดำ และอาการปัสสาวะแสบขัด (เพื่อแยกโรคระบบอื่น)',
        weight: 15,
        critical: true,
      },
      {
        key: 'past_history_meds_allergies',
        labelTh: 'ประวัติการผ่าตัด โรคประจำตัว ยา และการแพ้ยา (Past History, Meds, Allergy)',
        description: 'ถามประวัติเคยผ่าตัดช่องท้อง การใช้ยาแก้ปวด และการแพ้ยา',
        weight: 15,
        critical: false,
      },
    ],
    redFlags: ['ปวดท้องรุนแรงเฉียบพลัน', 'หน้าท้องแข็งเกร็ง (Board-like rigidity)', 'ไข้สูง หนาวสั่น', 'ชีพจรเต้นเร็ว'],
    scientificReasoning:
      'Acute Appendicitis มีประวัติคลาสสิกที่สำคัญมากคือการย้ายที่ของอาการปวด (Pain migration) จาก Visceral pain รอบสะดือ (T10 dermatome) ไปเป็น Somatic pain ที่ท้องน้อยขวา (Right Lower Quadrant) ร่วมกับอาการปวดระคายเคืองเยื่อบุช่องท้องที่ปวดมากขึ้นเมื่อขยับตัวหรือไอ (Peritoneal irritation) และมีอาการทางระบบอาหารร่วมด้วย ได้แก่ เบื่ออาหาร (Anorexia) คลื่นไส้ อาเจียน และไข้ต่ำๆ',
  },

  gastritis_v1: {
    id: 'gastritis_v1',
    diagnosis: 'Gastritis',
    category: 'abdominal',
    publicPatient: {
      portraitKey: 'patient_05',
      displayName: 'คุณศิริพร',
      age: 28,
      sex: 'หญิง',
      chiefComplaint: 'ปวดแสบ ๆ ตรงลิ้นปี่ค่ะ แล้วก็คลื่นไส้',
      appearance: 'รู้สึกตัวดี สีหน้าไม่สบายเล็กน้อย ไม่ซีด ไม่ดูป่วยหนักฉุกเฉิน',
      vitalSigns: {
        temperature: '36.9 °C',
        heartRate: '84 /min',
        respiratoryRate: '18 /min',
        bloodPressure: '116/72 mmHg',
        spo2: '99%',
      },
    },
    caseTruth: {
      onsetAndTimeline: 'มีอาการปวดแสบ จุกแน่นลิ้นปี่มาประมาณ 2 วัน เป็นๆ หายๆ มักเป็นช่วงท้องว่างหรือก่อนมื้ออาหาร',
      symptoms: [
        'ปวดแสบและจุกแน่นบริเวณใต้ลิ้นปี่ (Epigastric burning & discomfort)',
        'ระดับความปวด 4-5/10',
        'สัมพันธ์กับมื้ออาหาร โดยมักปวดแสบมากขึ้นเวลาหิวหรือท้องว่าง และดีขึ้นชั่วคราวหลังดื่มนมหรือทานอาหารเล็กน้อย',
        'มีอาการคลื่นไส้ ผะอืดผะอม แต่ยังไม่อาเจียน',
        'อิ่มเร็วกว่าปกติ และเรอบ่อย (Early satiety & belching)',
        'เบื่ออาหารเล็กน้อยจากความกลัวปวดแสบท้อง',
      ],
      pertinentNegatives: [
        'ไม่มีไข้',
        'ไม่มีอาการปวดท้องน้อยด้านขวา หรือปวดรอบสะดือ',
        'ไม่มีอาเจียนเป็นเลือด หรืออาเจียนสีกาแฟ (No hematemesis / coffee-ground emesis)',
        'ไม่มีอุจจาระสีดำเหนียวคล้ายยางมะตอย หรือถ่ายเป็นเลือด (No melena / hematochezia)',
        'ไม่มีอาการหน้ามืด เป็นลม หรือน้ำหนักลดผิดปกติ',
        'ไม่มีปวดร้าวทะลุไปข้างหลัง',
      ],
      exposureHistory: [
        'ช่วง 1-2 สัปดาห์ที่ผ่านมาทำงานหนัก มีความเครียดสูง และทานยาแก้ปวดกลุ่ม NSAID (Ibuprofen) บ่อยๆ จากอาการปวดตึงคอบ่า',
        'ดื่มกาแฟเข้มข้นวันละ 2-3 แก้ว และดื่มแอลกอฮอล์สังสรรค์เป็นครั้งคราว',
      ],
      underlyingAndMedications: [
        'ไม่มีโรคประจำตัวร้ายแรง',
        'ใช้ยา Ibuprofen 400 mg วันละ 2-3 ครั้งมาเกือบสัปดาห์',
        'ทานยาลดกรดแบบน้ำไปช้อนนึง รู้สึกสบายท้องขึ้นชั่วคราว',
      ],
      allergyHistory: ['ไม่มีประวัติแพ้ยา'],
      detailedStory:
        'ผู้ป่วยหญิงอายุ 28 ปี มีอาการปวดแสบจุกแน่นใต้ลิ้นปี่ 2 วัน สัมพันธ์กับมื้ออาหาร คลื่นไส้ อิ่มเร็ว มีประวัติสำคัญคือทานยาแก้ปวด NSAID ติดต่อกันเนื่องจากปวดกล้ามเนื้อ ร่วมกับดื่มกาแฟเข้มข้นและความเครียด ไม่มีสัญญาณเลือดออกในทางเดินอาหาร (ไม่มีอาเจียนเป็นเลือด ไม่ถ่ายดำ)',
    },
    evaluationChecklist: [
      {
        key: 'epigastric_location_character',
        labelTh: 'ตำแหน่งและลักษณะของอาการปวด (Epigastric Location & Burning Character)',
        description: 'ถามตำแหน่งที่ปวดชัดเจน (ลิ้นปี่) และลักษณะปวดแสบ จุก หรือแน่น',
        weight: 15,
        critical: true,
      },
      {
        key: 'relation_to_meals',
        labelTh: 'ความสัมพันธ์กับมื้ออาหาร (Relation to Food & Meals)',
        description: 'ถามว่าปวดก่อน/หลังอาหาร เวลาหิว หรือดีขึ้นเมื่อทานอาหาร',
        weight: 15,
        critical: true,
      },
      {
        key: 'dyspeptic_symptoms',
        labelTh: 'อาการร่วมทางกระเพาะอาหาร (Nausea, Early Satiety, Bloating, Belching)',
        description: 'ถามคลื่นไส้ เรอเปรี้ยว อิ่มเร็ว แน่นท้อง',
        weight: 10,
        critical: false,
      },
      {
        key: 'nsaid_medication_risk',
        labelTh: 'ประวัติการใช้ยาแก้ปวด NSAIDs และสารระคายเคือง (NSAIDs, Aspirin, Steroids)',
        description: 'ถามการใช้ยาแก้ปวดข้อ/กล้ามเนื้อ ยาชุด หรือยาระคายเคืองกระเพาะอาหาร',
        weight: 20,
        critical: true,
      },
      {
        key: 'lifestyle_triggers',
        labelTh: 'ปัจจัยกระตุ้นจากการใช้ชีวิต (Coffee, Alcohol, Smoking, Stress)',
        description: 'ถามการดื่มกาแฟ แอลกอฮอล์ สูบบุหรี่ หรือความเครียด',
        weight: 10,
        critical: false,
      },
      {
        key: 'gi_bleeding_redflags',
        labelTh: 'การคัดกรองภาวะเลือดออกในทางเดินอาหาร (Hematemesis & Melena Red Flags)',
        description: 'ถามประวัติอาเจียนเป็นเลือด ถ่ายดำ ถ่ายเป็นเลือด หรือหน้ามืดเป็นลม',
        weight: 20,
        critical: true,
      },
      {
        key: 'past_history_allergies',
        labelTh: 'ประวัติโรคทางเดินอาหารเดิม และการแพ้ยา (Past GI History & Drug Allergies)',
        description: 'ถามประวัติเคยเป็นแผลในกระเพาะอาหารมาก่อน และประวัติแพ้ยา',
        weight: 10,
        critical: false,
      },
    ],
    redFlags: ['อาเจียนเป็นเลือด (Hematemesis)', 'ถ่ายดำยางมะตอย (Melena)', 'ปวดรุนแรงเฉียบพลันทะลุหลัง', 'หน้ามืด เป็นลม ช็อก'],
    scientificReasoning:
      'Gastritis (กระเพาะอาหารอักเสบ) มีลักษณะเด่นคืออาการปวดแสบจุกแน่นบริเวณใต้ลิ้นปี่ (Epigastric burning) สัมพันธ์กับมื้ออาหารและกรดในกระเพาะ ร่วมกับประวัติเสี่ยงสำคัญอย่างยิ่งคือการใช้ยาแก้ปวดกลุ่ม NSAIDs ซึ่งยับยั้งเอนไซม์ COX-1 ทำให้การสร้าง Prostaglandin ปกป้องเยื่อบุกระเพาะลดลง และต้องคัดกรอง Red flags สำคัญของภาวะแทรกซ้อน เช่น เลือดออกในทางเดินอาหาร (Hematemesis / Melena)',
  },
};
