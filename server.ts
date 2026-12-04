import express from "express";
import path from "path";
import fs from "fs";
import * as XLSX from "xlsx";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini SDK with telemetry header
const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    })
  : null;

// Spreadsheet IDs for each Matthayom grade level
const SHEET_IDS: Record<string, string> = {
  "1": "1ZxF3e_bi0rhH5nDn8dHy1p89RXTP51Inndmic4MXIDo", // ม.1
  "2": "1KrAirWa2x-OV-BHsXjJrsiRWnYx5wZPRZRV2zYCwGrg", // ม.2
  "3": "1rYQ3OMVhDU_Bz9nFrBFkpPS9CmFkHS9bXjAQC6RBWGE", // ม.3
  "4": "1Z-2oefFbNTf0754LH_xvMoIQGSJDJh_-DvErULOMIrQ", // ม.4
  "5": "1oYsvpzhh5ik_6SA-3CioRRa42iYhkfzkiyK0EnsX2uQ", // ม.5
  "6": "1AxzwlBNTQTIaTvszkXiLWgyAXOIrYJVn8K4AEBTLDK8", // ม.6
};

// Infraction rules dictionary
const INFRACTION_RULES: Record<string, { desc: string; points: number; category: string }> = {
  // Minor (สถานเบา) - 100 level
  "101": { desc: "ไม่ตั้งใจ หรือไม่เข้าร่วมกิจกรรมขณะมีการเรียนการสอน", points: 5, category: "สถานเบา" },
  "102": { desc: "ไม่มีหนังสือหรือเอกสารการเรียน", points: 5, category: "สถานเบา" },
  "103": { desc: "ไม่ส่งการบ้านหรืองานที่ได้รับมอบหมาย", points: 5, category: "สถานเบา" },
  "104": { desc: "ใส่คอนแทคเลนส์แฟชั่น", points: 5, category: "สถานเบา" },
  "105": { desc: "ไว้เล็บยาวหรือทําสีเล็บ", points: 5, category: "สถานเบา" },
  "106": { desc: "ใช้เครื่องสำอางแต่งหน้า หรืออุปกรณ์แต่งหน้าอื่น ๆ เช่น ติดขนตาปลอม", points: 5, category: "สถานเบา" },
  "107": { desc: "มาโรงเรียนสาย โดยไม่มีเหตุอันสมควร", points: 5, category: "สถานเบา" },
  "108": { desc: "ไม่ทิ้งขยะในบริเวณที่กำหนด/ ถังขยะ", points: 5, category: "สถานเบา" },
  "109": { desc: "ซื้อ/รับประทานอาหาร นอกเวลาที่กำหนด", points: 5, category: "สถานเบา" },
  "110": { desc: "ไม่ปักอักษรย่อโรงเรียน/ ชื่อ-นามสกุล/ เลขประจำตัว/ ชั้น/ เครื่องหมายอื่น ๆ ตามที่โรงเรียนกำหนด", points: 5, category: "สถานเบา" },
  "111": { desc: "ใส่เสื้อผิดระเบียบ หรือปล่อยชายเสื้อออกนอกกางเกง/ กระโปรง ทั้งในและนอกโรงเรียน", points: 5, category: "สถานเบา" },
  "112": { desc: "สวมใส่กางเกง/ กระโปรง/ ถุงเท้า/ รองเท้า/ เข็มขัด ผิดระเบียบ", points: 5, category: "สถานเบา" },
  "113": { desc: "สวมใส่เครื่องประดับที่ไม่เกี่ยวข้องกับเครื่องแบบนักเรียน", points: 5, category: "สถานเบา" },
  "114": { desc: "ใส่ชุดพละศึกษาไม่ตรงตามวันเรียนที่กำหนด", points: 5, category: "สถานเบา" },
  "115": { desc: "ไม่สวมใส่เครื่องแบบลูกเสือ/ เนตรนารี/ ยุวกาชาด/ นศท. ตามวันเรียนที่กำหนด", points: 5, category: "สถานเบา" },
  "116": { desc: "แต่งเครื่องแบบ นศท. ไม่ถูกต้องตามแบบวินัยทหาร", points: 5, category: "สถานเบา" },
  "117": { desc: "ใช้กระเป๋านักเรียนผิดระเบียบ", points: 5, category: "สถานเบา" },
  "118": { desc: "ทรงผมผิดระเบียบหรือย้อมสีผม", points: 5, category: "สถานเบา" },
  "119": { desc: "เล่นหรือส่งเสียงอึกทึก ก่อความรำคาญ ขณะมีการเรียนการสอน หรือมีกิจกรรมส่วนร่วม", points: 5, category: "สถานเบา" },
  "120": { desc: "เล่นในบริเวณพื้นที่ห้ามเล่น/ เล่นกีฬาในห้องเรียน หรือบนอาคารเรียน", points: 5, category: "สถานเบา" },
  "121": { desc: "กระทำความผิดสถานเบาอื่นๆ (ระบุ)", points: 5, category: "สถานเบา" },

  // Moderate (สถานกลาง) - 200 level
  "201": { desc: "ไม่ส่งจดหมายจากทางโรงเรียนให้ผู้ปกครองรับทราบ", points: 10, category: "สถานกลาง" },
  "202": { desc: "ไม่เข้าร่วมกิจกรรมหน้าเสาธง/ กิจกรรมต่างๆ ของโรงเรียนโดยไม่มีเหตุอันสมควร", points: 10, category: "สถานกลาง" },
  "203": { desc: "หลบหนีการเรียน", points: 10, category: "สถานกลาง" },
  "204": { desc: "ขับขี่รถยนต์ รถจักรยานยนต์ในบริเวณโรงเรียนโดยไม่ได้รับอนุญาต", points: 10, category: "สถานกลาง" },
  "205": { desc: "กระทำการใด ๆ ที่ก่อให้เกิดความสกปรกตามผนัง ตึก/ อาคาร/ สถานที่ต่าง ๆ ในโรงเรียน", points: 10, category: "สถานกลาง" },
  "206": { desc: "เล่นโทรศัพท์ในเวลาเรียนหรือขณะทำกิจกรรมโดยไม่ได้รับอนุญาต", points: 10, category: "สถานกลาง" },
  "207": { desc: "ขาดเรียน โดยไม่มีเหตุอันสมควร", points: 10, category: "สถานกลาง" },
  "208": { desc: "ยุยง ให้ผู้อื่นกระทำความผิด", points: 10, category: "สถานกลาง" },
  "209": { desc: "กระทำความผิดขั้นสถานกลางอื่นๆ (ระบุ)", points: 10, category: "สถานกลาง" },

  // Major (สถานหนัก) - 300 level
  "301": { desc: "ไม่แสดงความเคารพ และไม่มีสัมมาคารวะต่อครูและบุคลากรทางการศึกษา", points: 20, category: "สถานหนัก" },
  "302": { desc: "ไม่เข้าพบครู เมื่อครูเรียกพบหรือนัดหมาย", points: 20, category: "สถานหนัก" },
  "303": { desc: "ขัดคำสั่ง/ ไม่ปฏิบัติตามคำแนะนำของครูเกี่ยวกับการเรียนหรือกิจกรรมของทางโรงเรียน", points: 20, category: "สถานหนัก" },
  "304": { desc: "กลั่นแกล้ง รังแก ข่มขู่ บุคคลอื่นให้เกิดความเสียหาย", points: 20, category: "สถานหนัก" },
  "305": { desc: "ทะเลาะวิวาทเล็กน้อย ไม่มีผู้บาดเจ็บหรือได้รับอันตราย", points: 20, category: "สถานหนัก" },
  "306": { desc: "ออกนอกบริเวณโรงเรียนโดยไม่ได้รับอนุญาต", points: 20, category: "สถานหนัก" },
  "307": { desc: "มั่วสุมในห้องต่าง ๆ ทั้งในและนอกเวลาเรียน", points: 20, category: "สถานหนัก" },
  "308": { desc: "ทำลายทรัพย์สินของผู้อื่น หรือของโรงเรียนจนได้รับความเสียหาย", points: 20, category: "สถานหนัก" },
  "309": { desc: "ดื่มสุรา หรือสิ่งมึนเมาในสถานศึกษา", points: 20, category: "สถานหนัก" },
  "310": { desc: "มั่วสุมในสถานที่ที่ไม่เหมาะสม ในเวลาเรียน", points: 25, category: "สถานหนัก" },
  "311": { desc: "บังคับ ข่มขู่ผู้อื่น ประสงค์ร้ายหรือประสงค์ต่อทรัพย์หรือเจตนาอื่นใดที่ไม่ได้รับความยินยอม", points: 25, category: "สถานหนัก" },
  "312": { desc: "มีพฤติกรรมเชิงชู้สาว ไม่เหมาะสมต่อการเป็นนักเรียน", points: 25, category: "สถานหนัก" },
  "313": { desc: "ทรงผมผิดระเบียบ ให้ดำเนินการแก้ไขแต่ไม่ดำเนินการหรือหลบหนีการตรวจผม", points: 25, category: "สถานหนัก" },
  "314": { desc: "ทะเลาะวิวาท/ ทำร้ายร่างกายรุนแรง จนผู้อื่นได้รับบาดเจ็บ", points: 25, category: "สถานหนัก" },
  "315": { desc: "เล่นการพนันทุกชนิด", points: 25, category: "สถานหนัก" },
  "316": { desc: "มีสื่อลามก อนาจารทุกชนิดอยู่ในครอบครอง", points: 25, category: "สถานหนัก" },
  "317": { desc: "มั่วสุม สูบบุหรี่/ บุหรี่ไฟฟ้า หรือมีอุปกรณ์สูบบุหรี่/ บุหรี่ไฟฟ้า อยู่ในครอบครอง", points: 25, category: "สถานหนัก" },
  "318": { desc: "กระทำการที่ไม่เหมาะสม เป็นปฏิปักษ์ต่อการเป็นนักเรียน เช่น มั่วสุม รวมกลุ่มก่อกวน ฯลฯ", points: 25, category: "สถานหนัก" },
  "319": { desc: "ใช้กิริยา วาจา หยาบคาย ไม่สุภาพ โดยการพูด เขียนและแสดงท่าทาง", points: 25, category: "สถานหนัก" },
  "320": { desc: "เสพสารเสพติดทุกชนิด มีสารเสพติดอยู่ในครอบครองหรือมีอุปกรณ์ประกอบการเสพอื่น ๆ อยู่ในครอบครอง", points: 25, category: "สถานหนัก" },
  "321": { desc: "ไม่แจ้งผู้ปกครอง เมื่อฝ่ายปกครองต้องการพบ ในกรณีที่นักเรียนกระทำความผิดต่าง ๆ", points: 25, category: "สถานหนัก" },
  "322": { desc: "กระทําความผิดสถานหนักอื่น ๆ (ระบุ)", points: 25, category: "สถานหนัก" },

  // Severe (สถานร้ายแรง) - 400 level
  "401": { desc: "แสดงกิริยาวาจาไม่สุภาพ/ ก้าวร้าว/ ดูหมิ่น/ ทำร้ายครูและบุคลากรทางการศึกษา", points: 50, category: "สถานร้ายแรง" },
  "402": { desc: "ก่อเหตุทะเลาะวิวาทภายนอกโรงเรียน ทำให้สถานศึกษาเสื่อมเสียชื่อเสียง", points: 50, category: "สถานร้ายแรง" },
  "403": { desc: "ทะเลาะวิวาท/ ทําร้ายร่างกาย/ รุมทำร้ายผู้อื่น จนได้รับบาดเจ็บสาหัส", points: 50, category: "สถานร้ายแรง" },
  "404": { desc: "เผยแพร่ข้อความ/ ภาพ/ วิดีโอ หรือเสียงที่ไม่เหมาะสม ทำให้โรงเรียนหรือบุคคลอื่นเสื่อมเสียชื่อเสียง", points: 50, category: "สถานร้ายแรง" },
  "405": { desc: "มีอาวุธทุกชนิดในครอบครอง หรือใช้อาวุธทำร้ายผู้อื่น จนได้รับบาดเจ็บ", points: 50, category: "สถานร้ายแรง" },
  "406": { desc: "หลบหนีการกระทําผิด ทั้งที่ทําผิดกฎระเบียบชัดเจน เป็นผู้จัดหา หรือจำหน่ายสารเสพติดทุกชนิด", points: 50, category: "สถานร้ายแรง" },
  "407": { desc: "ลักทรัพย์ ของมีค่า โดยเตรียมการหรือวางแผนไว้ก่อน", points: 50, category: "สถานร้ายแรง" },
  "408": { desc: "เป็นผู้จัดหา หรือค้าประเวณี", points: 50, category: "สถานร้ายแรง" },
  "409": { desc: "ยุยง หรือสร้างความแตกแยก ความสามัคคี", points: 50, category: "สถานร้ายแรง" },
  "410": { desc: "ให้การเท็จ บ่ายเบี่ยงไม่ยอมรับ หรือให้การซักทอด บุคคลอื่น ในกรณีที่ไม่ได้กระทำความผิดร่วมกัน", points: 50, category: "สถานร้ายแรง" },
  "411": { desc: "กระทำความผิดสถานร้ายแรงอื่นๆ (ระบุ)", points: 50, category: "สถานร้ายแรง" },
};

// Helper to clean space-broken strings into valid numbers
function cleanValue(val: any): string {
  if (val === undefined || val === null) return "";
  return String(val).replace(/\s+/g, "").trim();
}

const THAI_MONTHS_BY_INDEX = [
  "มกราคม",
  "กุมภาพันธ์",
  "มีนาคม",
  "เมษายน",
  "พฤษภาคม",
  "มิถุนายน",
  "กรกฎาคม",
  "สิงหาคม",
  "กันยายน",
  "ตุลาคม",
  "พฤศจิกายน",
  "ธันวาคม",
];

function getBangkokDateInfo(date: Date = new Date()) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const parts = formatter.formatToParts(date);
  const map: Record<string, string> = {};
  for (const p of parts) {
    map[p.type] = p.value;
  }
  const year = parseInt(map.year, 10) || date.getUTCFullYear();
  const month = parseInt(map.month, 10) || date.getUTCMonth() + 1;
  const day = parseInt(map.day, 10) || date.getUTCDate();
  const dateKey = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const buddhistYear = year + 543;
  const semester = month >= 5 && month <= 10 ? "1" : "2";
  const academicYear = String(month >= 5 ? buddhistYear : buddhistYear - 1);
  const thaiMonthName = THAI_MONTHS_BY_INDEX[month - 1] || "มกราคม";
  const formattedDate = `${day} ${thaiMonthName} ${buddhistYear}`;
  const formattedTime = `${map.hour || "00"}:${map.minute || "00"}:${map.second || "00"}`;

  return {
    year,
    month,
    day,
    dateKey,
    buddhistYear,
    academicYear,
    semester,
    thaiMonthName,
    formattedDate,
    formattedTime,
  };
}

function isCacheStale(lastUpdatedIso: string | undefined | null, maxAgeMs: number): boolean {
  if (!lastUpdatedIso) return true;
  const parsed = new Date(lastUpdatedIso);
  if (isNaN(parsed.getTime())) return true;
  const cacheBangkok = getBangkokDateInfo(parsed);
  const nowBangkok = getBangkokDateInfo(new Date());
  if (cacheBangkok.dateKey !== nowBangkok.dateKey) {
    return true;
  }
  return Date.now() - parsed.getTime() > maxAgeMs;
}

const GRADES_MAX_AGE_MS = 15 * 60 * 1000; // 15 minutes
const LATECHECK_MAX_AGE_MS = 5 * 60 * 1000; // 5 minutes
const AUTO_SYNC_CHECK_INTERVAL_MS = 3 * 60 * 1000; // Check every 3 minutes

const syncStatusState: {
  lastAutoSyncAttemptAt: string | null;
  lastAutoSyncSuccessAt: string | null;
  lastError: string | null;
} = {
  lastAutoSyncAttemptAt: null,
  lastAutoSyncSuccessAt: null,
  lastError: null,
};

// Helper to recalculate school-wide metrics from current grades in cache
function recalculateSummary(cacheData: any) {
  const summary = {
    totalStudents: 0,
    perfectScoreCount: 0,
    atRiskCount: 0, // < 80 points (or 20+ deduction)
    severeRiskCount: 0, // < 60 points (or 40+ deduction)
    totalDeductions: 0,
    totalAdditions: 0,
    infractionsDistribution: {
      dressCode: 0,
      tardiness: 0,
      behavior: 0,
    },
  };

  for (const gradeKey of Object.keys(cacheData.grades || {})) {
    const gradeObj = cacheData.grades[gradeKey];
    for (const classKey of Object.keys(gradeObj.classes || {})) {
      const cls = gradeObj.classes[classKey];
      for (const s of cls.students || []) {
        summary.totalStudents++;
        summary.totalDeductions += (s.dressCodeDeducted + s.tardinessDeducted + s.behaviorDeducted);
        summary.totalAdditions += s.restoredPoints;
        summary.infractionsDistribution.dressCode += s.dressCodeDeducted;
        summary.infractionsDistribution.tardiness += s.tardinessDeducted;
        summary.infractionsDistribution.behavior += s.behaviorDeducted;

        if (s.remainingScore === 0) {
          summary.perfectScoreCount++;
        } else if (s.remainingScore >= 40) {
          summary.severeRiskCount++;
        } else if (s.remainingScore >= 20) {
          summary.atRiskCount++;
        }
      }
    }
  }

  cacheData.summary = summary;
  return summary;
}

// Parse a single grade workbook buffer
function parseWorkbookForGrade(grade: string, buffer: ArrayBuffer) {
  const workbook = XLSX.read(new Uint8Array(buffer), {
    type: "array",
    cellFormula: false,
    cellHTML: false,
    cellText: false,
    cellStyles: false,
  });

  const gradeData: any = {
    gradeName: `มัธยมศึกษาปีที่ ${grade}`,
    classes: {},
  };

  // 1. Parse "data" tab for advisors and student counts
  const dataSheet = workbook.Sheets["data"];
  const classMetadata: Record<string, { advisors: string[]; targetCount: number }> = {};
  if (dataSheet) {
    const dataRows = XLSX.utils.sheet_to_json(dataSheet, { header: 1 }) as any[][];
    for (let r = 3; r < dataRows.length; r++) {
      const row = dataRows[r];
      if (row && row[3] !== undefined && row[3] !== null && !isNaN(Number(row[3]))) {
        const roomNum = cleanValue(row[3]);
        const targetCount = Number(row[4]) || 0;
        const advisors = [cleanValue(row[5]), cleanValue(row[6])].filter(Boolean);
        classMetadata[`${grade}.${roomNum}`] = { targetCount, advisors };
      }
    }
  }

  // 2. Parse individual class sheets (e.g. "1.1", "6.2")
  const classTabNames = workbook.SheetNames.filter((name) => /^\d+\.\d+$/.test(name));
  for (const tabName of classTabNames) {
    const sheet = workbook.Sheets[tabName];
    if (!sheet) continue;

    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as any[][];
    const students: any[] = [];
    const metadata = classMetadata[tabName] || { advisors: [], targetCount: 0 };

    for (let r = 6; r < rows.length; r++) {
      const row = rows[r];
      if (!row || row[0] === undefined || isNaN(Number(row[0])) || !row[1]) {
        continue;
      }

      const id = cleanValue(row[1]);
      const no = Number(row[0]);
      const prefix = cleanValue(row[2]);
      const firstName = cleanValue(row[3]);
      const lastName = cleanValue(row[4]);

      const dressCodeDeducted = Math.max(0, Number(row[5]) || 0);
      const tardinessDeducted = Math.max(0, Number(row[6]) || 0);
      const behaviorDeducted = Math.max(0, Number(row[7]) || 0);
      const restoredPoints = Math.max(0, Number(row[8]) || 0);

      const netDeducted = Math.max(0, dressCodeDeducted + tardinessDeducted + behaviorDeducted - restoredPoints);
      const remainingScore = netDeducted;

      const monthlyTardiness: Record<string, number> = {};
      const monthsHeaders = ["มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม", "มกราคม", "กุมภาพันธ์", "มีนาคม"];
      for (let mIdx = 0; mIdx < monthsHeaders.length; mIdx++) {
        const colIndex = 45 + mIdx;
        const val = row[colIndex];
        if (val !== undefined && val !== "" && !isNaN(Number(val))) {
          monthlyTardiness[monthsHeaders[mIdx]] = Number(val);
        }
      }

      const infractionsList: any[] = [];
      for (let c = 58; c <= 68; c += 2) {
        const codeRaw = cleanValue(row[c]);
        const pointsRaw = Number(row[c + 1]) || 0;
        if (codeRaw && codeRaw !== "0") {
          let lookupCode = codeRaw;
          if (codeRaw.length === 2) {
            const catDigit = codeRaw[0];
            const itemDigit = codeRaw[1];
            lookupCode = `${catDigit}0${itemDigit}`;
          } else if (codeRaw.length === 3 && codeRaw[1] === " ") {
            lookupCode = codeRaw.replace(/\s+/g, "");
          }

          const rule = INFRACTION_RULES[lookupCode];
          infractionsList.push({
            code: codeRaw,
            normalizedCode: lookupCode,
            points: pointsRaw || (rule ? rule.points : 5),
            description: rule ? rule.desc : `พฤติกรรมไม่เหมาะสม (หมวด ${codeRaw})`,
            category: rule ? rule.category : "อื่นๆ",
          });
        }
      }

      students.push({
        id,
        no,
        prefix,
        firstName,
        lastName,
        dressCodeDeducted,
        tardinessDeducted,
        behaviorDeducted,
        restoredPoints,
        netDeducted,
        remainingScore,
        monthlyTardiness,
        infractions: infractionsList,
        note: cleanValue(row[10]),
      });
    }

    students.sort((a, b) => a.no - b.no);

    gradeData.classes[tabName] = {
      className: `ชั้น ม.${tabName}`,
      room: tabName.split(".")[1],
      advisors: metadata.advisors,
      targetCount: metadata.targetCount || students.length,
      students,
    };
  }

  return gradeData;
}

// Read current cached data or initialize empty
function getOrCreateCache() {
  const cachePath = path.join(process.cwd(), "data-cache.json");
  if (fs.existsSync(cachePath)) {
    try {
      return JSON.parse(fs.readFileSync(cachePath, "utf-8"));
    } catch (e) {
      console.error("Failed to read existing cache, creating new", e);
    }
  }
  return {
    lastUpdated: new Date().toISOString(),
    grades: {},
    summary: {
      totalStudents: 0,
      perfectScoreCount: 0,
      atRiskCount: 0,
      severeRiskCount: 0,
      totalDeductions: 0,
      totalAdditions: 0,
      infractionsDistribution: { dressCode: 0, tardiness: 0, behavior: 0 },
    },
  };
}

// Fetch and parse a single grade fast (takes ~2-3 seconds)
async function fetchAndParseSingleGrade(grade: string) {
  const sheetId = SHEET_IDS[grade];
  if (!sheetId) throw new Error(`ไม่พบรหัสเอกสารระดับชั้น ม.${grade}`);

  console.log(`[QuickSync] Fetching Matthayom ${grade}...`);
  const url = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=xlsx&_t=${Date.now()}`;
  const res = await fetch(url, {
    headers: {
      "Cache-Control": "no-cache, no-store, must-revalidate",
      "Pragma": "no-cache",
    },
  });
  if (!res.ok) throw new Error(`Google Sheets HTTP error: ${res.status}`);

  const buffer = await res.arrayBuffer();
  const gradeData = parseWorkbookForGrade(grade, buffer);

  const cacheData = getOrCreateCache();
  cacheData.grades[grade] = gradeData;
  cacheData.lastUpdated = new Date().toISOString();
  recalculateSummary(cacheData);

  fs.writeFileSync(
    path.join(process.cwd(), "data-cache.json"),
    JSON.stringify(cacheData, null, 2),
    "utf-8"
  );
  console.log(`[QuickSync] Successfully updated Matthayom ${grade}!`);
  return cacheData;
}

// Concurrency locks to avoid duplicate concurrent downloads
let ongoingFullRefresh: Promise<any> | null = null;
let ongoingLateCheckRefresh: Promise<any> | null = null;

// Parse all 6 google sheets data in parallel and write cache
async function fetchAndParseAllGrades() {
  if (ongoingFullRefresh) {
    console.log("Full refresh already in progress, waiting for existing job...");
    return await ongoingFullRefresh;
  }

  ongoingFullRefresh = (async () => {
    try {
      console.log("Starting parallel download of all 6 grade workbooks...");
      const grades = ["1", "2", "3", "4", "5", "6"];
      
      const downloadPromises = grades.map(async (grade) => {
        const sheetId = SHEET_IDS[grade];
        const url = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=xlsx&_t=${Date.now()}`;
        const res = await fetch(url, {
          headers: {
            "Cache-Control": "no-cache, no-store, must-revalidate",
            "Pragma": "no-cache",
          },
        });
        if (!res.ok) throw new Error(`Matthayom ${grade} HTTP error ${res.status}`);
        const buffer = await res.arrayBuffer();
        return { grade, buffer };
      });

      const downloadedWorkbooks = await Promise.all(downloadPromises);
      console.log("All 6 grade workbooks downloaded! Parsing sheets...");

      const cacheData = getOrCreateCache();
      cacheData.lastUpdated = new Date().toISOString();

      for (const item of downloadedWorkbooks) {
        try {
          cacheData.grades[item.grade] = parseWorkbookForGrade(item.grade, item.buffer);
        } catch (parseErr: any) {
          console.error(`Error parsing Matthayom ${item.grade}:`, parseErr.message);
        }
      }

      recalculateSummary(cacheData);

      fs.writeFileSync(
        path.join(process.cwd(), "data-cache.json"),
        JSON.stringify(cacheData, null, 2),
        "utf-8"
      );
      syncStatusState.lastAutoSyncSuccessAt = cacheData.lastUpdated;
      syncStatusState.lastError = null;
      console.log("Successfully cached all parsed spreadsheets in parallel!");
      return cacheData;
    } catch (err: any) {
      syncStatusState.lastError = err?.message || "Failed to sync grades";
      throw err;
    } finally {
      ongoingFullRefresh = null;
    }
  })();

  return await ongoingFullRefresh;
}

// Parse Google Sheets CSV for LateCheck (tardiness statistics with student mappings)
async function fetchAndParseLateCheck() {
  if (ongoingLateCheckRefresh) {
    console.log("LateCheck refresh already in progress, waiting for existing job...");
    return await ongoingLateCheckRefresh;
  }

  ongoingLateCheckRefresh = (async () => {
    try {
      console.log("Fetching StudentLateSummary mapping and LateCheck spreadsheets in parallel...");
      const cacheBust = Date.now();
      const mappingUrl = `https://docs.google.com/spreadsheets/d/12lUSQttFq9YtwYq5YtCKV23vWDkfO9B03INtWVKhf5s/export?format=csv&gid=201795942&_t=${cacheBust}`;
      const rawUrl = `https://docs.google.com/spreadsheets/d/12lUSQttFq9YtwYq5YtCKV23vWDkfO9B03INtWVKhf5s/export?format=csv&gid=1894484700&_t=${cacheBust}`;

  const fetchOptions = {
    cache: "no-store" as RequestCache,
    headers: {
      "Cache-Control": "no-cache, no-store, must-revalidate",
      "Pragma": "no-cache",
    },
  };

  const [mappingRes, rawRes] = await Promise.all([
    fetch(mappingUrl, fetchOptions),
    fetch(rawUrl, fetchOptions)
  ]);

  if (!mappingRes.ok) throw new Error(`Failed to fetch StudentLateSummary: HTTP ${mappingRes.status}`);
  if (!rawRes.ok) throw new Error(`Failed to fetch LateCheck raw sheet: HTTP ${rawRes.status}`);

  const [mappingText, csvText] = await Promise.all([
    mappingRes.text(),
    rawRes.text()
  ]);

  // 1. Build Student Mapping dictionary from StudentLateSummary
  const studentMapping: Record<string, { name: string; className: string }> = {};
  const mappingLines = mappingText.split("\n");
  for (let i = 1; i < mappingLines.length; i++) {
    const line = mappingLines[i].trim();
    if (!line) continue;
    const parts = line.split(",");
    const studentId = parts[0] ? parts[0].trim() : "";
    const rawName = parts[1] ? parts[1].trim() : "";
    const className = parts[2] ? parts[2].trim() : "";

    if (!studentId) continue;

    // Clean name: e.g. "17471 เด็กชาย กรวิชญ์ ทองน้อย 1.1" -> "เด็กชาย กรวิชญ์ ทองน้อย"
    let cleanName = rawName;
    if (rawName.startsWith(studentId)) {
      cleanName = rawName.substring(studentId.length).trim();
    }
    if (className && cleanName.endsWith(className)) {
      cleanName = cleanName.substring(0, cleanName.length - className.length).trim();
    }

    studentMapping[studentId] = {
      name: cleanName,
      className: className,
    };
  }
  
  // 2. Parse raw latecheck logs
  const lines = csvText.split("\n");
  const records: any[] = [];
  
  const monthlyFrequency: Record<string, number> = {
    "พฤษภาคม": 0,
    "มิถุนายน": 0,
    "กรกฎาคม": 0,
    "สิงหาคม": 0,
    "กันยายน": 0,
    "ตุลาคม": 0,
    "พฤศจิกายน": 0,
    "ธันวาคม": 0,
    "มกราคม": 0,
    "กุมภาพันธ์": 0,
    "มีนาคม": 0,
  };

  const studentCounts: Record<string, number> = {};
  const timeCounts: Record<string, number> = {
    "ก่อน 07:45": 0,
    "07:45 - 07:49": 0,
    "07:50 - 07:54": 0,
    "07:55 - 07:59": 0,
    "08:00 เป็นต้นไป": 0,
  };

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
    // Parse CSV line
    const parts = line.split(",");
    const id = parts[0] ? parts[0].trim() : "";
    const studentId = parts[1] ? parts[1].trim() : "";
    const dateStr = parts[2] ? parts[2].trim() : "";
    const timeStr = parts[3] ? parts[3].trim() : "";
    const minutesStr = parts[4] ? parts[4].trim() : "";
    const reason = parts[5] ? parts[5].trim() : "";
    const status = parts[6] ? parts[6].trim() : "";

    if (!studentId || !dateStr) continue;

    // Detect month
    let month = "";
    const dateParts = dateStr.split("/");
    if (dateParts.length >= 2) {
      const monthPart = dateParts[1].trim();
      const mNum = parseInt(monthPart);
      if (monthPart === "5" || mNum === 5 || monthPart === "พฤษภาคม") month = "พฤษภาคม";
      else if (monthPart === "6" || mNum === 6 || monthPart === "มิถุนายน") month = "มิถุนายน";
      else if (monthPart === "7" || mNum === 7 || monthPart === "กรกฎาคม") month = "กรกฎาคม";
      else if (monthPart === "8" || mNum === 8 || monthPart === "สิงหาคม") month = "สิงหาคม";
      else if (monthPart === "9" || mNum === 9 || monthPart === "กันยายน") month = "กันยายน";
      else if (monthPart === "10" || mNum === 10 || monthPart === "ตุลาคม") month = "ตุลาคม";
      else if (monthPart === "11" || mNum === 11 || monthPart === "พฤศจิกายน") month = "พฤศจิกายน";
      else if (monthPart === "12" || mNum === 12 || monthPart === "ธันวาคม") month = "ธันวาคม";
      else if (monthPart === "1" || mNum === 1 || monthPart === "มกราคม") month = "มกราคม";
      else if (monthPart === "2" || mNum === 2 || monthPart === "กุมภาพันธ์") month = "กุมภาพันธ์";
      else if (monthPart === "3" || mNum === 3 || monthPart === "มีนาคม") month = "มีนาคม";
    }

    if (month) {
      monthlyFrequency[month] = (monthlyFrequency[month] || 0) + 1;
    }

    // Student counts
    studentCounts[studentId] = (studentCounts[studentId] || 0) + 1;

    // Time distribution
    if (timeStr) {
      const timeParts = timeStr.split(":");
      if (timeParts.length >= 2) {
        const hour = parseInt(timeParts[0]);
        const minute = parseInt(timeParts[1]);
        if (!isNaN(hour) && !isNaN(minute)) {
          const totalMinutes = hour * 60 + minute;
          const cutoff = 7 * 60 + 45; // 07:45
          if (totalMinutes < cutoff) {
            timeCounts["ก่อน 07:45"]++;
          } else if (totalMinutes < 7 * 60 + 50) {
            timeCounts["07:45 - 07:49"]++;
          } else if (totalMinutes < 7 * 60 + 55) {
            timeCounts["07:50 - 07:54"]++;
          } else if (totalMinutes < 8 * 60) {
            timeCounts["07:55 - 07:59"]++;
          } else {
            timeCounts["08:00 เป็นต้นไป"]++;
          }
        }
      }
    }

    const studentInfo = studentMapping[studentId] || { name: `นักเรียนรหัส ${studentId}`, className: "-" };

    records.push({
      id,
      studentId,
      studentName: studentInfo.name,
      className: studentInfo.className,
      date: dateStr,
      time: timeStr,
      minutes: minutesStr,
      reason,
      status,
      month,
    });
  }

  // Sort records strictly descending (latest/newest date and time first)
  const thaiMonthWeights: Record<string, number> = {
    "พฤษภาคม": 5, "มิถุนายน": 6, "กรกฎาคม": 7, "สิงหาคม": 8, "กันยายน": 9,
    "ตุลาคม": 10, "พฤศจิกายน": 11, "ธันวาคม": 12, "มกราคม": 13, "กุมภาพันธ์": 14, "มีนาคม": 15
  };
  function getRecordDateScore(dateStr: string, timeStr: string): number {
    if (!dateStr) return 0;
    const parts = dateStr.split("/");
    const day = parseInt(parts[0]) || 1;
    const mStr = (parts[1] || "").trim();
    let m = thaiMonthWeights[mStr] || parseInt(mStr) || 1;
    if (m < 5) m += 12; // Term 2 months after new year
    const year = parseInt(parts[2]) || 2569;
    let timeScore = 0;
    if (timeStr) {
      const tp = timeStr.split(":");
      timeScore = (parseInt(tp[0]) || 0) * 3600 + (parseInt(tp[1]) || 0) * 60 + (parseInt(tp[2]) || 0);
    }
    return year * 100000000 + m * 1000000 + day * 10000 + timeScore;
  }

  records.sort((a, b) => getRecordDateScore(b.date, b.time) - getRecordDateScore(a.date, a.time));

  // Cumulative Frequency calculation
  const monthsOrdered = [
    "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", 
    "พฤศจิกายน", "ธันวาคม", "มกราคม", "กุมภาพันธ์", "มีนาคม"
  ];
  
  let cumulative = 0;
  const cumulativeTrend: Record<string, number> = {};
  
  monthsOrdered.forEach((m) => {
    cumulative += monthlyFrequency[m];
    cumulativeTrend[m] = cumulative;
  });

  const topStudents = Object.entries(studentCounts)
    .map(([studentId, count]) => {
      const studentInfo = studentMapping[studentId] || { name: `นักเรียนรหัส ${studentId}`, className: "-" };
      return {
        studentId,
        studentName: studentInfo.name,
        className: studentInfo.className,
        count,
      };
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  // Active months with records > 0
  const activeMonths = monthsOrdered.filter((m) => (monthlyFrequency[m] || 0) > 0);

  // Current month: strictly use Asia/Bangkok calendar month, or latest active month
  const bangkokNow = getBangkokDateInfo(new Date());
  const nowCalendarMonth = bangkokNow.thaiMonthName;
  const currentMonth = (monthlyFrequency[nowCalendarMonth] && monthlyFrequency[nowCalendarMonth] > 0)
    ? nowCalendarMonth
    : (activeMonths[activeMonths.length - 1] || nowCalendarMonth);
  const currentMonthCount = monthlyFrequency[currentMonth] || 0;

  const peak = Object.entries(monthlyFrequency).reduce((a, b) => (b[1] > a[1] ? b : a), ["-", 0]);
  const peakMonth = peak[0];
  const peakMonthCount = peak[1];

  const latestRecord = records[0] || null;
  const latestRecordDate = latestRecord ? latestRecord.date : "";
  const latestRecordTime = latestRecord ? latestRecord.time : "";
  const averagePerMonth = Math.round(records.length / (activeMonths.length || 1));

  const parsedData = {
    lastUpdated: new Date().toISOString(),
    summary: {
      totalLateRecords: records.length,
      currentMonth,
      currentMonthCount,
      peakMonth,
      peakMonthCount,
      activeMonthsCount: activeMonths.length,
      activeMonths,
      academicYear: bangkokNow.academicYear,
      semester: bangkokNow.semester,
      averagePerMonth,
      latestRecordDate,
      latestRecordTime,
    },
    monthlyFrequency,
    cumulativeTrend,
    timeDistribution: Object.entries(timeCounts).map(([range, count]) => ({ range, count })),
    topStudents,
    records, // Send all parsed records sorted newest first
  };

  fs.writeFileSync(
    path.join(process.cwd(), "latecheck-cache.json"),
    JSON.stringify(parsedData, null, 2),
    "utf-8"
  );
  syncStatusState.lastAutoSyncSuccessAt = parsedData.lastUpdated;
  syncStatusState.lastError = null;
  console.log(`Successfully cached LateCheck dataset with ${records.length} records! Latest record: ${latestRecordDate} ${latestRecordTime}, Current month: ${currentMonth} (${currentMonthCount} records)`);
  return parsedData;
    } catch (err: any) {
      syncStatusState.lastError = err?.message || "Failed to sync LateCheck";
      throw err;
    } finally {
      ongoingLateCheckRefresh = null;
    }
  })();

  return await ongoingLateCheckRefresh;
}

function readCacheMeta(fileName: string): { exists: boolean; lastUpdated: string | null; parsed: any | null } {
  const filePath = path.join(process.cwd(), fileName);
  if (!fs.existsSync(filePath)) {
    return { exists: false, lastUpdated: null, parsed: null };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf-8"));
    return {
      exists: true,
      lastUpdated: parsed?.lastUpdated || null,
      parsed,
    };
  } catch {
    return { exists: false, lastUpdated: null, parsed: null };
  }
}

function getSyncStatusPayload() {
  const bangkokNow = getBangkokDateInfo(new Date());
  const dataMeta = readCacheMeta("data-cache.json");
  const lcMeta = readCacheMeta("latecheck-cache.json");

  const isDataToday = dataMeta.lastUpdated
    ? getBangkokDateInfo(new Date(dataMeta.lastUpdated)).dateKey === bangkokNow.dateKey
    : false;
  const isLatecheckToday = lcMeta.lastUpdated
    ? getBangkokDateInfo(new Date(lcMeta.lastUpdated)).dateKey === bangkokNow.dateKey
    : false;

  return {
    isSyncing: Boolean(ongoingFullRefresh || ongoingLateCheckRefresh),
    isGradesSyncing: Boolean(ongoingFullRefresh),
    isLatecheckSyncing: Boolean(ongoingLateCheckRefresh),
    dataLastUpdated: dataMeta.lastUpdated,
    latecheckLastUpdated: lcMeta.lastUpdated,
    isDataToday,
    isLatecheckToday,
    isDataStale: !dataMeta.exists || isCacheStale(dataMeta.lastUpdated, GRADES_MAX_AGE_MS),
    isLatecheckStale: !lcMeta.exists || isCacheStale(lcMeta.lastUpdated, LATECHECK_MAX_AGE_MS),
    serverBangkokDate: bangkokNow.dateKey,
    serverBangkokDateFormatted: bangkokNow.formattedDate,
    serverBangkokTime: bangkokNow.formattedTime,
    academicYear: bangkokNow.academicYear,
    semester: bangkokNow.semester,
    currentThaiMonth: bangkokNow.thaiMonthName,
    lastAutoSyncAttemptAt: syncStatusState.lastAutoSyncAttemptAt,
    lastAutoSyncSuccessAt: syncStatusState.lastAutoSyncSuccessAt,
    lastError: syncStatusState.lastError,
  };
}

function triggerBackgroundAutoSync(force = false) {
  const dataMeta = readCacheMeta("data-cache.json");
  const lcMeta = readCacheMeta("latecheck-cache.json");
  const needGrades = force || !dataMeta.exists || isCacheStale(dataMeta.lastUpdated, GRADES_MAX_AGE_MS);
  const needLatecheck = force || !lcMeta.exists || isCacheStale(lcMeta.lastUpdated, LATECHECK_MAX_AGE_MS);

  if (needGrades || needLatecheck) {
    syncStatusState.lastAutoSyncAttemptAt = new Date().toISOString();
  }

  if (needGrades && !ongoingFullRefresh) {
    console.log("[AutoSync] Grades cache is missing or stale for today (Asia/Bangkok); syncing in background...");
    fetchAndParseAllGrades().catch((err: any) => {
      console.error("[AutoSync] Background grades sync failed:", err?.message);
    });
  }

  if (needLatecheck && !ongoingLateCheckRefresh) {
    console.log("[AutoSync] LateCheck cache is missing or stale for today (Asia/Bangkok); syncing in background...");
    fetchAndParseLateCheck().catch((err: any) => {
      console.error("[AutoSync] Background LateCheck sync failed:", err?.message);
    });
  }
}

// Route: Sync status for real-time auto-sync UI
app.get("/api/sync-status", (req, res) => {
  res.json(getSyncStatusPayload());
});

// Route: Trigger non-blocking auto-sync check if stale
app.post("/api/auto-sync", (req, res) => {
  const force = req.query.force === "true";
  triggerBackgroundAutoSync(force);
  res.json(getSyncStatusPayload());
});

// Route: Get cached student datasets (auto-refreshes in background if stale)
app.get("/api/students", async (req, res) => {
  const cachePath = path.join(process.cwd(), "data-cache.json");
  const forceRefresh = req.query.refresh === "true";

  if (forceRefresh || !fs.existsSync(cachePath)) {
    try {
      const data = await fetchAndParseAllGrades();
      return res.json(data);
    } catch (err: any) {
      if (fs.existsSync(cachePath)) {
        const fallback = JSON.parse(fs.readFileSync(cachePath, "utf-8"));
        return res.json(fallback);
      }
      return res.status(500).json({ error: "Failed to load sheets data on initial setup." });
    }
  }

  const raw = fs.readFileSync(cachePath, "utf-8");
  const parsed = JSON.parse(raw);

  // If cache is from a previous Bangkok day or older than GRADES_MAX_AGE_MS, trigger non-blocking sync
  if (isCacheStale(parsed?.lastUpdated, GRADES_MAX_AGE_MS)) {
    triggerBackgroundAutoSync(false);
  }

  res.json(parsed);
});

// Route: Get cached LateCheck dataset (auto-refreshes synchronously if stale or from past Bangkok day)
app.get("/api/latecheck", async (req, res) => {
  const cachePath = path.join(process.cwd(), "latecheck-cache.json");
  const forceRefresh = req.query.refresh === "true";

  if (forceRefresh || !fs.existsSync(cachePath)) {
    try {
      const data = await fetchAndParseLateCheck();
      return res.json(data);
    } catch (err: any) {
      if (fs.existsSync(cachePath)) {
        return res.json(JSON.parse(fs.readFileSync(cachePath, "utf-8")));
      }
      return res.status(500).json({ error: "Failed to load LateCheck data: " + err.message });
    }
  }

  try {
    const raw = fs.readFileSync(cachePath, "utf-8");
    const parsed = JSON.parse(raw);
    const bangkokNow = getBangkokDateInfo(new Date());
    const needsUpgrade =
      !parsed.summary ||
      !parsed.summary.currentMonth ||
      !parsed.summary.activeMonths ||
      !parsed.records ||
      parsed.records.length < 500 ||
      isCacheStale(parsed.lastUpdated, LATECHECK_MAX_AGE_MS) ||
      (parsed.summary.currentMonth !== bangkokNow.thaiMonthName &&
        getBangkokDateInfo(new Date(parsed.lastUpdated)).dateKey !== bangkokNow.dateKey);

    if (needsUpgrade) {
      try {
        const freshData = await fetchAndParseLateCheck();
        return res.json(freshData);
      } catch (refreshErr: any) {
        console.error("[LateCheck] Refresh failed, serving cached fallback:", refreshErr.message);
        return res.json(parsed);
      }
    }
    res.json(parsed);
  } catch (err) {
    try {
      const data = await fetchAndParseLateCheck();
      return res.json(data);
    } catch (fetchErr: any) {
      return res.status(500).json({ error: "Failed to load LateCheck data: " + fetchErr.message });
    }
  }
});

// Route: Manual sync with Google Sheets
app.get("/api/refresh", async (req, res) => {
  const gradeQuery = typeof req.query.grade === "string" ? req.query.grade.trim() : null;
  const typeQuery = typeof req.query.type === "string" ? req.query.type.trim() : null;

  try {
    if (gradeQuery && SHEET_IDS[gradeQuery]) {
      console.log(`[API Refresh] Single grade refresh requested for Matthayom ${gradeQuery}`);
      const data = await fetchAndParseSingleGrade(gradeQuery);
      return res.json({
        success: true,
        mode: "single_grade",
        grade: gradeQuery,
        data,
        message: `อัปเดตข้อมูล มัธยมศึกษาปีที่ ${gradeQuery} เรียบร้อยแล้ว`,
      });
    }

    if (typeQuery === "latecheck") {
      console.log(`[API Refresh] LateCheck-only refresh requested`);
      const latecheckData = await fetchAndParseLateCheck();
      const currentCache = getOrCreateCache();
      return res.json({
        success: true,
        mode: "latecheck",
        data: currentCache,
        latecheckData,
        message: "อัปเดตข้อมูลสถิติการมาสาย (LateCheck) เรียบร้อยแล้ว",
      });
    }

    // Full refresh of all grades and LateCheck in parallel
    console.log(`[API Refresh] Full refresh requested for all grades`);
    const [data, latecheckData] = await Promise.all([
      fetchAndParseAllGrades(),
      fetchAndParseLateCheck().catch((lcErr: any) => {
        console.error("Failed to parse latecheck during refresh:", lcErr.message);
        return null;
      }),
    ]);

    res.json({
      success: true,
      mode: "all",
      data,
      latecheckData,
      message: "อัปเดตข้อมูลครบทุกระดับชั้นและสถิติการมาสายเรียบร้อยแล้ว",
    });
  } catch (err: any) {
    console.error("[API Refresh] Error:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Route: AI-powered Behavior Insights using Gemini SDK
app.post("/api/ai-insights", async (req, res) => {
  if (!ai) {
    return res.json({
      insights: "ระบบแนะนำอัตโนมัติ (AI Insights) ไม่สามารถระบุข้อมูลวิเคราะห์แบบเจาะลึกได้ในขณะนี้ เนื่องจากยังไม่ได้กรอก API Key ในแถบเครื่องมือ Secrets อย่างไรก็ดี ขอแนะนำให้ผู้ควบคุมดูแลตรวจเช็กความถี่ของการแต่งกายผิดระเบียบและการมาสายอย่างสม่ำเสมอ เพื่อลดอัตราความประพฤติที่มีความเสี่ยงสะสม"
    });
  }

  const { metrics } = req.body;
  if (!metrics) {
    return res.status(400).json({ error: "Missing metrics for AI processing" });
  }

  try {
    const prompt = `
    คุณคือผู้เชี่ยวชาญด้านจิตวิทยาเด็กและการแนะแนวพฤติกรรมในโรงเรียนไทย (ครูแนะแนวและผู้ควบคุมวินัยนักเรียน)
    ข้อมูลความประพฤตินักเรียนโรงเรียนพรหมพิรามวิทยา มีรายละเอียดสถิติประเด็นปัญหาหลักๆ ดังนี้:
    - จำนวนนักเรียนทั้งหมด: ${metrics.totalStudents} คน
    - สัดส่วนคะแนนที่ลดลงจากเรื่อง แต่งกายผิดระเบียบ: ${metrics.dressCodePoints} คะแนน
    - สัดส่วนคะแนนที่ลดลงจากเรื่อง การมาโรงเรียนสาย: ${metrics.tardinessPoints} คะแนน
    - สัดส่วนคะแนนที่เกิดจากความผิดวินัย/พฤติกรรมอื่นๆ: ${metrics.behaviorPoints} คะแนน
    - จำนวนนักเรียนที่พฤติกรรมดีเยี่ยม (คะแนนสะสม 0 คะแนน): ${metrics.perfectCount} คน
    - จำนวนนักเรียนที่อยู่ในเกณฑ์เฝ้าระวังพฤติกรรม (คะแนนสะสม 20-40 คะแนน): ${metrics.atRiskCount} คน
    - จำนวนนักเรียนที่มีความเสี่ยงสูงมากที่จะได้รับการว่ากล่าวตักเตือนหรือวิกฤต (คะแนนสะสมตั้งแต่ 40 คะแนนขึ้นไป): ${metrics.severeRiskCount} คน

    ช่วยทำการสรุปผลกระทบ (ภาพรวมของโรงเรียน) แนะนำแนวทางแก้ไขปัญหาที่เจาะจง คัดกรองนักเรียนแบบแบ่งส่วนพฤติกรรม และร่างมาตรการเชิงบวกในการช่วยฟื้นฟูคะแนน (เช่น การบำเพ็ญประโยชน์) เพื่อช่วยเหลือครูที่ปรึกษาในการแนะแนวนักเรียนได้อย่างมีประสิทธิภาพสูงสุด
    โปรดเขียนตอบเป็นภาษาไทยอย่างสุภาพ เป็นทางการ น่าเชื่อถือ และแบ่งหัวข้อให้ชัดเจน เข้าใจง่าย เพื่อให้ครูที่ปรึกษานำไปปฏิบัติได้จริง
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "คุณคือครูแนะแนวอาวุโสและที่ปรึกษาด้านการจัดการพฤติกรรมเชิงบวก (Positive Behavior Intervention and Support) ที่เชี่ยวชาญและเข้าใจบริบทของวัยรุ่นไทยในโรงเรียนมัธยมศึกษาอย่างลึกซึ้ง",
      },
    });

    res.json({ insights: response.text });
  } catch (err: any) {
    res.status(500).json({ error: "Failed to generate AI insights: " + err.message });
  }
});

// Configure Vite or production static server
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
    // Automatically sync stale or past-day caches to current Bangkok date on startup
    triggerBackgroundAutoSync(false);
    setInterval(() => {
      triggerBackgroundAutoSync(false);
    }, AUTO_SYNC_CHECK_INTERVAL_MS);
  });
}

startServer();
