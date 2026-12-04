export const THAI_MONTHS = [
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
] as const;

export const THAI_MONTH_ABBR: Record<string, string> = {
  มกราคม: "ม.ค.",
  กุมภาพันธ์: "ก.พ.",
  มีนาคม: "มี.ค.",
  เมษายน: "เม.ย.",
  พฤษภาคม: "พ.ค.",
  มิถุนายน: "มิ.ย.",
  กรกฎาคม: "ก.ค.",
  สิงหาคม: "ส.ค.",
  กันยายน: "ก.ย.",
  ตุลาคม: "ต.ค.",
  พฤศจิกายน: "พ.ย.",
  ธันวาคม: "ธ.ค.",
};

export const ACADEMIC_MONTHS_ORDER = [
  "พฤษภาคม",
  "มิถุนายน",
  "กรกฎาคม",
  "สิงหาคม",
  "กันยายน",
  "ตุลาคม",
  "พฤศจิกายน",
  "ธันวาคม",
  "มกราคม",
  "กุมภาพันธ์",
  "มีนาคม",
] as const;

export interface BangkokDateParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  dateKey: string; // YYYY-MM-DD in Asia/Bangkok
  buddhistYear: number;
  academicYear: string;
  semester: "1" | "2";
  thaiMonthName: string;
  thaiMonthAbbr: string;
  thaiDateLong: string; // e.g. "4 ธันวาคม 2569"
  thaiDateTime: string;
}

export function getBangkokDateParts(date: Date = new Date()): BangkokDateParts {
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

  const year = parseInt(map.year, 10) || date.getFullYear();
  const month = parseInt(map.month, 10) || date.getMonth() + 1;
  const day = parseInt(map.day, 10) || date.getDate();

  const dateKey = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const buddhistYear = year + 543;

  // Thai secondary school academic calendar:
  // Term 1: May (5) - Oct (10) -> academicYear = buddhistYear
  // Term 2: Nov (11) - Dec (12) -> academicYear = buddhistYear
  // Term 2 (continued): Jan (1) - Apr (4) -> academicYear = buddhistYear - 1
  const semester: "1" | "2" = month >= 5 && month <= 10 ? "1" : "2";
  const academicYearNum = month >= 5 ? buddhistYear : buddhistYear - 1;

  const thaiMonthName = THAI_MONTHS[month - 1] || "มกราคม";
  const thaiMonthAbbr = THAI_MONTH_ABBR[thaiMonthName] || thaiMonthName;
  const thaiDateLong = `${day} ${thaiMonthName} ${buddhistYear}`;

  const thaiDateTime = date.toLocaleString("th-TH", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  return {
    year,
    month,
    day,
    dateKey,
    buddhistYear,
    academicYear: String(academicYearNum),
    semester,
    thaiMonthName,
    thaiMonthAbbr,
    thaiDateLong,
    thaiDateTime,
  };
}

export function getBangkokDateKey(isoOrDate?: string | Date | null): string {
  if (!isoOrDate) return "";
  const d = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  if (isNaN(d.getTime())) return "";
  return getBangkokDateParts(d).dateKey;
}

export function isBangkokToday(isoOrDate?: string | Date | null): boolean {
  const key = getBangkokDateKey(isoOrDate);
  if (!key) return false;
  return key === getBangkokDateParts(new Date()).dateKey;
}

export function formatBangkokDateTime(isoOrDate?: string | Date | null): string {
  if (!isoOrDate) return "-";
  const d = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  if (isNaN(d.getTime())) return "-";
  return d.toLocaleString("th-TH", {
    timeZone: "Asia/Bangkok",
  });
}

export function formatBangkokTimeOnly(isoOrDate?: string | Date | null): string {
  if (!isoOrDate) return "-";
  const d = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  if (isNaN(d.getTime())) return "-";
  return d.toLocaleTimeString("th-TH", {
    timeZone: "Asia/Bangkok",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}
