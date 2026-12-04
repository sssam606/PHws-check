import React, { useState } from "react";
import {
  Printer,
  Download,
  Copy,
  Check,
  FileText,
  ScrollText,
  ChevronDown,
  ArrowLeft,
  Settings2,
  Award,
  Users,
  Building,
  CheckCircle2,
  Calendar,
  PenTool,
  SlidersHorizontal,
  Hash
} from "lucide-react";
import { ClassRankingItem } from "./ClassroomRankingView";
import { getBangkokDateParts } from "../utils/thaiDate";

interface OfficialSchoolReportViewProps {
  rankedClassrooms: ClassRankingItem[];
  allClassrooms: ClassRankingItem[];
  overallMetrics: {
    avgScore: number;
    totalStudents: number;
    perfectTotal: number;
    perfectPct: number;
  };
  selectedGradeFilter: string;
  onClose?: () => void;
}

// Convert Arabic digits to Thai digits
export function toThaiNumerals(val: string | number): string {
  const thaiDigits = ["๐", "๑", "๒", "๓", "๔", "๕", "๖", "๗", "๘", "๙"];
  return String(val).replace(/[0-9]/g, (w) => thaiDigits[+w]);
}

// Crisp Royal Thai Garuda SVG Vector for Official Government Documents
export function GarudaEmblem({ className = "w-16 h-16" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 200 200"
      className={className}
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g fill="#991b1b">
        {/* Crown & Aureole */}
        <path d="M100 12 L105 28 L113 25 L108 38 L118 39 L109 49 L122 53 L108 61 L100 48 L92 61 L78 53 L91 49 L82 39 L92 38 L87 25 L95 28 Z" />
        {/* Head & Beak */}
        <path d="M93 50 Q100 45 107 50 Q112 58 107 68 Q100 74 93 68 Q88 58 93 50 Z" />
        <path d="M100 60 L108 65 L100 74 L92 65 Z" fill="#7f1d1d" />
        {/* Torso & Pectorals */}
        <path d="M85 70 Q100 66 115 70 Q122 88 116 110 Q100 118 84 110 Q78 88 85 70 Z" />
        {/* Ornaments / Sangwan */}
        <path d="M90 73 L110 102 M110 73 L90 102" stroke="#fef08a" strokeWidth="2.5" />
        {/* Spread Wings Left */}
        <path d="M82 72 C65 65, 40 70, 20 85 C32 95, 45 98, 55 96 C40 105, 26 114, 15 130 C30 134, 48 132, 60 125 C45 138, 35 152, 28 170 C46 166, 62 155, 75 140 C68 152, 62 165, 58 180 C75 172, 85 155, 90 135 Z" />
        {/* Spread Wings Right */}
        <path d="M118 72 C135 65, 160 70, 180 85 C168 95, 155 98, 145 96 C160 105, 174 114, 185 130 C170 134, 152 132, 140 125 C155 138, 165 152, 172 170 C154 166, 138 155, 125 140 C132 152, 138 165, 142 180 C125 172, 115 155, 110 135 Z" />
        {/* Waist & Tail Feathers */}
        <path d="M92 110 L108 110 L115 145 L120 185 L108 178 L100 190 L92 178 L80 185 L85 145 Z" />
        {/* Talons & Legs */}
        <path d="M84 118 C78 128, 72 142, 68 155 C73 156, 80 152, 84 146 C80 156, 78 165, 76 172 C84 168, 88 158, 90 148 Z" />
        <path d="M116 118 C122 128, 128 142, 132 155 C127 156, 120 152, 116 146 C120 156, 122 165, 124 172 C116 168, 112 158, 110 148 Z" />
      </g>
    </svg>
  );
}

// Phromphiramwittaya School Crest / Seal
export function PhromSchoolLogo({ className = "w-16 h-16" }: { className?: string }) {
  return (
    <div className={`relative flex items-center justify-center shrink-0 ${className}`}>
      <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm">
        {/* Outer Circular Border */}
        <circle cx="50" cy="50" r="47" fill="#ffffff" stroke="#1e3a8a" strokeWidth="2.5" />
        <circle cx="50" cy="50" r="43" fill="none" stroke="#dc2626" strokeWidth="1" strokeDasharray="2 2" />
        
        {/* Decorative Lotus Petals (Symbol of Phromphiram) */}
        <path
          d="M50 15 C45 28, 35 38, 25 45 C35 48, 45 42, 50 35 C55 42, 65 48, 75 45 C65 38, 55 28, 50 15 Z"
          fill="#1e3a8a"
        />
        <path
          d="M50 25 C47 33, 40 40, 32 45 C40 47, 48 43, 50 37 C52 43, 60 47, 68 45 C60 40, 53 33, 50 25 Z"
          fill="#fbbf24"
        />

        {/* Center Torch & Flame (Wisdom & Discipline) */}
        <path
          d="M50 32 Q53 40 50 48 Q47 40 50 32 Z"
          fill="#ef4444"
        />
        <path
          d="M48 48 L52 48 L53 65 L47 65 Z"
          fill="#d97706"
        />

        {/* Open Book of Knowledge */}
        <path
          d="M32 60 Q42 58 50 63 Q58 58 68 60 L66 73 Q58 70 50 74 Q42 70 34 73 Z"
          fill="#1e40af"
        />
        <path
          d="M34 62 Q42 60 49 64 L49 72 Q42 69 35 71 Z"
          fill="#ffffff"
        />
        <path
          d="M66 62 Q58 60 51 64 L51 72 Q58 69 65 71 Z"
          fill="#ffffff"
        />

        {/* Ribbon Banner at Bottom */}
        <path
          d="M20 78 Q50 85 80 78 L83 85 Q50 92 17 85 Z"
          fill="#dc2626"
        />
        <text
          x="50"
          y="83.5"
          textAnchor="middle"
          fontSize="4.5"
          fontWeight="bold"
          fill="#ffffff"
          fontFamily="Sarabun, sans-serif"
        >
          โรงเรียนพรหมพิรามวิทยา
        </text>
      </svg>
    </div>
  );
}

export default function OfficialSchoolReportView({
  rankedClassrooms,
  allClassrooms,
  overallMetrics,
  selectedGradeFilter,
  onClose,
}: OfficialSchoolReportViewProps) {
  // Form Mode: "form_01" (แบบ รร.พ.พ. ๐๑) or "memorandum" (บันทึกข้อความ)
  const [formMode, setFormMode] = useState<"form_01" | "memorandum">("form_01");
  const [useThaiNumerals, setUseThaiNumerals] = useState<boolean>(true);
  const [copiedSuccess, setCopiedSuccess] = useState<boolean>(false);

  const bangkokNow = getBangkokDateParts();

  // Editable Form Metadata initialized dynamically from current Bangkok date & academic calendar
  const [semester, setSemester] = useState<string>(bangkokNow.semester);
  const [academicYear, setAcademicYear] = useState<string>(bangkokNow.academicYear);
  const [reportDate, setReportDate] = useState<string>(bangkokNow.thaiDateLong);
  const [docRefNo, setDocRefNo] = useState<string>("ศธ ๐๔๓๒๘.๓๒/พิเศษ");
  const [reporterName, setReporterName] = useState<string>("นายสมคิด รักษ์วินัย");
  const [reporterPosition, setReporterPosition] = useState<string>("ครูผู้รับผิดชอบงานสารสนเทศและระบบดูแลช่วยเหลือนักเรียน");
  const [headStudentAffairs, setHeadStudentAffairs] = useState<string>("นายประเสริฐ คุณธรรมดี");
  const [directorName, setDirectorName] = useState<string>("ดร.วิชาญ เกียรติบูรพา");

  // Format number with current numeral preference
  const fmtNum = (num: number | string, decimals?: number): string => {
    let s = typeof num === "number" ? (decimals !== undefined ? num.toFixed(decimals) : String(num)) : num;
    return useThaiNumerals ? toThaiNumerals(s) : s;
  };

  const gradeScopeText =
    selectedGradeFilter === "all"
      ? "ทุกระดับชั้น (มัธยมศึกษาปีที่ ๑ - ๖)"
      : `ระดับชั้นมัธยมศึกษาปีที่ ${useThaiNumerals ? toThaiNumerals(selectedGradeFilter) : selectedGradeFilter}`;

  // Top 3 Winners
  const winners = rankedClassrooms.slice(0, 3);

  // Level Champions (Best class of each grade)
  const gradeChampions = [1, 2, 3, 4, 5, 6].map((g) => {
    const list = allClassrooms.filter((c) => c.grade === String(g));
    const sorted = [...list].sort((a, b) => {
      if (b.avgConductScore !== a.avgConductScore) return b.avgConductScore - a.avgConductScore;
      return b.perfectRate - a.perfectRate;
    });
    return {
      grade: String(g),
      champion: sorted[0] || null,
    };
  }).filter((item) => item.champion !== null);

  // Print Handler
  const handlePrint = () => {
    window.print();
  };

  // Copy Memo / Form text for E-Saraban or LINE
  const handleCopyText = () => {
    let text = "";
    if (formMode === "memorandum") {
      text = `บันทึกข้อความ\nส่วนราชการ: กลุ่มบริหารกิจการนักเรียน โรงเรียนพรหมพิรามวิทยา โทร. ๐-๕๕๓๖-๙๑๓๓\nที่: ${docRefNo}  วันที่: ${reportDate}\nเรื่อง: รายงานผลการประเมินคะแนนความประพฤติและการจัดอันดับห้องเรียน ประจำภาคเรียนที่ ${semester} ปีการศึกษา ${academicYear}\nเรียน: ผู้อำนวยการโรงเรียนพรหมพิรามวิทยา\n\n`;
      text += `๑. ต้นเรื่อง: ด้วยกลุ่มบริหารกิจการนักเรียน ได้ดำเนินการติดตามและประเมินผลคะแนนความประพฤติของนักเรียนตามระเบียบโรงเรียนพรหมพิรามวิทยา เพื่อเสริมสร้างวินัยเชิงบวกในสถานศึกษา\n\n`;
      text += `๒. ข้อเท็จจริง: ผลการจัดอันดับห้องเรียนประจำขอบเขต ${gradeScopeText} สรุปสาระสำคัญได้ดังนี้:\n`;
      text += `- จำนวนห้องเรียนที่ได้รับการประเมิน: ${rankedClassrooms.length} ห้องเรียน\n`;
      text += `- จำนวนนักเรียนทั้งหมด: ${overallMetrics.totalStudents} คน\n`;
      text += `- คะแนนความประพฤติเฉลี่ยรวมทั้งโรงเรียน: ${overallMetrics.avgScore.toFixed(2)}/100 คะแนน\n`;
      text += `- นักเรียนที่มีความประพฤติดีเยี่ยม (๑๐๐ คะแนนเต็ม): ${overallMetrics.perfectTotal} คน (${overallMetrics.perfectPct.toFixed(1)}%)\n\n`;
      text += `🏆 ผลการจัดอันดับห้องเรียนวินัยดีเด่นสูงสุด ๓ อันดับแรก:\n`;
      winners.forEach((w, i) => {
        text += `อันดับที่ ${i + 1}: ห้อง ${w.className} คะแนนเฉลี่ย ${w.avgConductScore.toFixed(2)} (ครูที่ปรึกษา: ${w.advisorsText})\n`;
      });
      text += `\n๓. ข้อพิจารณาและข้อเสนอแนะ: จึงเรียนมาเพื่อโปรดทราบ และพิจารณาให้ความเห็นชอบ ๑) มอบเกียรติบัตรยกย่องเชิดชูเกียรติแก่ห้องเรียนและครูที่ปรึกษา ๒) กำชับติดตามนักเรียนกลุ่มเฝ้าระวังต่อไป\n\n(ลงชื่อ) ....................................................\n( ${reporterName} )\n${reporterPosition}`;
    } else {
      text = `แบบรายงานข้อมูลผลการประเมินคะแนนความประพฤติและการจัดอันดับห้องเรียน (แบบ รร.พ.พ. ๐๑)\nโรงเรียนพรหมพิรามวิทยา สพม.พิษณุโลก อุตรดิตถ์\nขอบเขต: ${gradeScopeText} ภาคเรียนที่ ${semester} ปีการศึกษา ${academicYear}\n\n`;
      text += `สรุปภาพรวม: ห้องเรียนทั้งหมด ${rankedClassrooms.length} ห้อง, นักเรียน ${overallMetrics.totalStudents} คน, คะแนนเฉลี่ย ${overallMetrics.avgScore.toFixed(2)}/100\n`;
      text += `ห้องเรียนอันดับ ๑: ${rankedClassrooms[0]?.className} (ครูที่ปรึกษา: ${rankedClassrooms[0]?.advisorsText})\n`;
    }

    navigator.clipboard.writeText(text).then(() => {
      setCopiedSuccess(true);
      setTimeout(() => setCopiedSuccess(false), 3000);
    });
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Toast */}
      {copiedSuccess && (
        <div className="fixed top-4 right-4 z-50 bg-slate-900 text-white px-4 py-3 rounded-lg shadow-xl flex items-center gap-2 border border-slate-700 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <div className="text-xs font-medium">
            คัดลอกเนื้อหารายงานตามแบบราชการสำเร็จแล้ว! สามารถนำไปวางในระบบสารบรรณหรือส่งทางข้อความได้ทันที
          </div>
        </div>
      )}

      {/* Control Banner: Form Switcher, Number System, Customization & Actions */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs no-print">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          
          {/* Form Mode Selector */}
          <div className="flex flex-wrap items-center gap-2">
            {onClose && (
              <button
                onClick={onClose}
                className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                title="ย้อนกลับไปหน้ารวม"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>กลับแดชบอร์ด</span>
              </button>
            )}

            <div className="bg-slate-100 p-1 rounded-lg flex items-center gap-1 border border-slate-200">
              <button
                onClick={() => setFormMode("form_01")}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  formMode === "form_01"
                    ? "bg-white text-blue-800 shadow-xs border border-slate-200"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <FileText className="w-3.5 h-3.5 text-blue-600" />
                <span>แบบรายงานราชการ (แบบ รร.พ.พ. ๐๑)</span>
              </button>

              <button
                onClick={() => setFormMode("memorandum")}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  formMode === "memorandum"
                    ? "bg-white text-red-800 shadow-xs border border-slate-200"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <ScrollText className="w-3.5 h-3.5 text-red-600" />
                <span>บันทึกข้อความราชการ (เสนอ ผอ.)</span>
              </button>
            </div>

            {/* Numeral Toggle: Thai vs Arabic */}
            <button
              onClick={() => setUseThaiNumerals(!useThaiNumerals)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer border ${
                useThaiNumerals
                  ? "bg-amber-50 text-amber-900 border-amber-300"
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
              }`}
              title="สลับการแสดงผลตัวเลขอารบิก / ตัวเลขไทยตามระเบียบงานสารบรรณ"
            >
              <Hash className="w-3.5 h-3.5 text-amber-600" />
              <span>{useThaiNumerals ? "ตัวเลขไทย (๑ ๒ ๓)" : "เลขอารบิก (1 2 3)"}</span>
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleCopyText}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer border border-slate-200"
              title="คัดลอกเนื้อหาสำหรับใช้ในระบบ E-Saraban หรือกลุ่มงาน"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>คัดลอกข้อความ</span>
            </button>

            <button
              onClick={handlePrint}
              className="px-3.5 py-1.5 bg-blue-700 hover:bg-blue-800 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
              title="พิมพ์แบบฟอร์มราชการขนาด A4 หรือบันทึกเป็น PDF ทางการ"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>พิมพ์แบบฟอร์มราชการ (A4 / PDF)</span>
            </button>
          </div>

        </div>

        {/* Collapsible Metadata Customization Drawer */}
        <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-[11px]">
          <div>
            <label className="text-slate-500 font-semibold block mb-0.5">ภาคเรียนที่</label>
            <input
              type="text"
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-medium"
            />
          </div>
          <div>
            <label className="text-slate-500 font-semibold block mb-0.5">ปีการศึกษา</label>
            <input
              type="text"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-medium"
            />
          </div>
          <div>
            <label className="text-slate-500 font-semibold block mb-0.5">วันที่ออกเอกสาร</label>
            <input
              type="text"
              value={reportDate}
              onChange={(e) => setReportDate(e.target.value)}
              className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-medium"
            />
          </div>
          <div>
            <label className="text-slate-500 font-semibold block mb-0.5">เลขที่หนังสือ / แบบรายงาน</label>
            <input
              type="text"
              value={docRefNo}
              onChange={(e) => setDocRefNo(e.target.value)}
              className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-medium"
            />
          </div>
          <div>
            <label className="text-slate-500 font-semibold block mb-0.5">ผู้จัดทำรายงาน</label>
            <input
              type="text"
              value={reporterName}
              onChange={(e) => setReporterName(e.target.value)}
              className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-medium"
            />
          </div>
          <div>
            <label className="text-slate-500 font-semibold block mb-0.5">ผู้อำนวยการโรงเรียน</label>
            <input
              type="text"
              value={directorName}
              onChange={(e) => setDirectorName(e.target.value)}
              className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-medium"
            />
          </div>
        </div>
      </div>

      {/* OFFICIAL PAPER DOCUMENT CONTAINER (A4 Standard View & Print) */}
      <div className="bg-slate-200/60 p-2 sm:p-6 rounded-2xl flex justify-center overflow-x-auto print:p-0 print:bg-white print:overflow-visible">
        <div
          id="official-school-document"
          className="bg-white text-slate-900 shadow-xl border border-slate-300 w-full max-w-[850px] p-8 sm:p-12 print:shadow-none print:border-none print:p-0 print:max-w-none print:w-full font-sans transition-all"
          style={{ minHeight: "1123px" }}
        >

          {/* ========================================================================= */}
          {/* FORMAT 1: แบบรายงานข้อมูลราชการ (แบบ รร.พ.พ. ๐๑) */}
          {/* ========================================================================= */}
          {formMode === "form_01" && (
            <div className="space-y-6">
              
              {/* Official Header */}
              <div className="text-center border-b-2 border-slate-800 pb-5">
                <div className="flex justify-center items-center gap-4 mb-2">
                  <PhromSchoolLogo className="w-16 h-16 sm:w-20 sm:h-20" />
                  <div className="text-center">
                    <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-tight">
                      โรงเรียนพรหมพิรามวิทยา
                    </h1>
                    <p className="text-xs sm:text-sm font-semibold text-slate-700 mt-0.5">
                      สำนักงานเขตพื้นที่การศึกษามัธยมศึกษาพิษณุโลก อุตรดิตถ์
                    </p>
                    <p className="text-[11px] text-slate-500">
                      สำนักงานคณะกรรมการการศึกษาขั้นพื้นฐาน กระทรวงศึกษาธิการ
                    </p>
                  </div>
                </div>

                <div className="inline-block mt-3 px-4 py-1 bg-slate-100 border border-slate-300 rounded-md">
                  <span className="text-xs sm:text-sm font-extrabold text-blue-900">
                    แบบรายงานข้อมูลผลการประเมินคะแนนความประพฤติและการจัดอันดับห้องเรียน
                  </span>
                  <span className="text-[10px] sm:text-xs text-slate-500 block font-normal">
                    (แบบฟอร์มสารสนเทศวินัยเชิงบวก รร.พ.พ. - กจ. {fmtNum("01")})
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1 text-xs text-slate-700 mt-2 font-medium">
                  <span>
                    <strong>ขอบเขตข้อมูล:</strong> {gradeScopeText}
                  </span>
                  <span>
                    <strong>ภาคเรียนที่:</strong> {fmtNum(semester)} <strong>ปีการศึกษา:</strong> {fmtNum(academicYear)}
                  </span>
                  <span>
                    <strong>วันที่ประมวลผล:</strong> {reportDate}
                  </span>
                </div>
              </div>

              {/* Administrative Summary Box (ข้อมูลสรุปเชิงบริหาร) */}
              <div className="border border-slate-300 rounded-lg p-3.5 bg-slate-50/80">
                <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-1.5 border-b border-slate-200 pb-1">
                  <Building className="w-3.5 h-3.5 text-blue-700" />
                  <span>สารสนเทศสรุปภาพรวมเชิงปริมาณ (School Executive Summary)</span>
                </h3>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-xs">
                  <div className="bg-white p-2 rounded border border-slate-200">
                    <span className="text-[11px] text-slate-500 block">ห้องเรียนที่ประเมิน</span>
                    <span className="text-sm sm:text-base font-extrabold text-slate-800">
                      {fmtNum(rankedClassrooms.length)} <span className="text-[10px] font-normal">ห้อง</span>
                    </span>
                  </div>
                  <div className="bg-white p-2 rounded border border-slate-200">
                    <span className="text-[11px] text-slate-500 block">นักเรียนทั้งหมด</span>
                    <span className="text-sm sm:text-base font-extrabold text-slate-800">
                      {fmtNum(overallMetrics.totalStudents)} <span className="text-[10px] font-normal">คน</span>
                    </span>
                  </div>
                  <div className="bg-white p-2 rounded border border-slate-200">
                    <span className="text-[11px] text-slate-500 block">คะแนนความประพฤติเฉลี่ย</span>
                    <span className="text-sm sm:text-base font-extrabold text-blue-700">
                      {fmtNum(overallMetrics.avgScore, 2)} <span className="text-[10px] font-normal">/ {fmtNum(100)}</span>
                    </span>
                  </div>
                  <div className="bg-white p-2 rounded border border-slate-200">
                    <span className="text-[11px] text-slate-500 block">นักเรียนคะแนนเต็ม ๑๐๐</span>
                    <span className="text-sm sm:text-base font-extrabold text-emerald-700">
                      {fmtNum(overallMetrics.perfectTotal)} <span className="text-[10px] font-normal">คน ({fmtNum(overallMetrics.perfectPct, 1)}%)</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Hall of Fame / Top Podium Classes (ทำเนียบห้องเรียนวินัยดีเด่น) */}
              <div className="border border-slate-300 rounded-lg p-3 bg-white">
                <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-1.5 border-b border-slate-200 pb-1">
                  <Award className="w-3.5 h-3.5 text-amber-600" />
                  <span>ผลการจัดอันดับห้องเรียนวินัยดีเด่น เพื่อเสนอรับเกียรติบัตรยกย่องเชิดชูเกียรติ</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  {winners.map((w, idx) => {
                    const awardTitles = ["รางวัลชนะเลิศอันดับ ๑", "รางวัลรองชนะเลิศอันดับ ๑", "รางวัลรองชนะเลิศอันดับ ๒"];
                    const medals = ["🥇", "🥈", "🥉"];
                    return (
                      <div
                        key={w.id}
                        className="border border-slate-300 p-2.5 rounded bg-slate-50/50 flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                            <span>{medals[idx]} {awardTitles[idx]}</span>
                            <span className="font-extrabold text-blue-900 text-xs">{w.className}</span>
                          </div>
                          <p className="text-[11px] text-slate-600 mt-1">
                            <strong>ครูที่ปรึกษา:</strong> {w.advisorsText}
                          </p>
                        </div>
                        <div className="mt-2 pt-1 border-t border-slate-200 text-[10px] flex justify-between text-slate-600">
                          <span>คะแนนเฉลี่ย: <strong>{fmtNum(w.avgConductScore, 2)}</strong></span>
                          <span>เต็มร้อย: <strong>{fmtNum(w.perfectRate, 1)}%</strong></span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Level Champions (Best of each Grade Level) */}
                {selectedGradeFilter === "all" && gradeChampions.length > 0 && (
                  <div className="mt-2.5 pt-2 border-t border-slate-200">
                    <span className="text-[11px] font-bold text-slate-700 block mb-1">
                      ⭐ ห้องเรียนวินัยดีเด่นประจำระดับชั้น (ม.๑ - ม.๖):
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-1.5 text-[10px]">
                      {gradeChampions.map(({ grade, champion }) => (
                        <div key={grade} className="bg-slate-100 p-1.5 rounded border border-slate-200 text-center">
                          <span className="font-bold text-slate-700 block">ม.{fmtNum(grade)} ดีเด่น</span>
                          <span className="font-extrabold text-blue-800 text-xs block">{champion.className}</span>
                          <span className="text-slate-500 block text-[9px]">{fmtNum(champion.avgConductScore, 2)} คะแนน</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Official Table (ตารางข้อมูลตามแบบราชการ รร.พ.พ.) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                    ตารางรายละเอียดผลการประเมินคะแนนความประพฤติรายห้องเรียนและครูที่ปรึกษา
                  </h3>
                  <span className="text-[10px] text-slate-500">
                    (จำนวน {fmtNum(rankedClassrooms.length)} ห้องเรียน)
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse border-2 border-slate-800 text-[10px] leading-tight">
                    <thead>
                      <tr className="bg-slate-200/90 text-slate-900 border-b-2 border-slate-800 font-bold text-center">
                        <th className="py-2 px-1 border-r border-slate-400 w-8">ที่</th>
                        <th className="py-2 px-1.5 border-r border-slate-400 w-14">ห้องเรียน</th>
                        <th className="py-2 px-2 border-r border-slate-400 text-left">ครูที่ปรึกษาประจำชั้นเรียน</th>
                        <th className="py-2 px-1 border-r border-slate-400 w-12">นร. (คน)</th>
                        <th className="py-2 px-1.5 border-r border-slate-400 w-16">เต็ม ๑๐๐ (คน / %)</th>
                        <th className="py-2 px-1 border-r border-slate-400 w-12">แต่งกาย</th>
                        <th className="py-2 px-1 border-r border-slate-400 w-12">มาสาย</th>
                        <th className="py-2 px-1 border-r border-slate-400 w-12">วินัย</th>
                        <th className="py-2 px-1 border-r border-slate-400 w-14">ตัดเฉลี่ย</th>
                        <th className="py-2 px-1.5 border-r border-slate-400 w-16">คะแนนเฉลี่ย</th>
                        <th className="py-2 px-1 border-r border-slate-400 w-12">เฝ้าระวัง</th>
                        <th className="py-2 px-1.5 w-16">ระดับผล</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-300">
                      {rankedClassrooms.map((c, idx) => {
                        let evalLevel = "ดีเยี่ยม";
                        if (c.avgConductScore < 75) evalLevel = "ปรับปรุง";
                        else if (c.avgConductScore < 85) evalLevel = "เฝ้าระวัง";
                        else if (c.avgConductScore < 95) evalLevel = "ดีมาก";

                        return (
                          <tr key={c.id} className="hover:bg-slate-50">
                            <td className="py-1 px-1 text-center border-r border-slate-300 font-semibold">
                              {fmtNum(idx + 1)}
                            </td>
                            <td className="py-1 px-1.5 text-center border-r border-slate-300 font-bold">
                              {c.className}
                            </td>
                            <td className="py-1 px-2 border-r border-slate-300">
                              {c.advisorsText}
                            </td>
                            <td className="py-1 px-1 text-center border-r border-slate-300">
                              {fmtNum(c.totalStudents)}
                            </td>
                            <td className="py-1 px-1.5 text-center border-r border-slate-300">
                              {fmtNum(c.perfectCount)} ({fmtNum(c.perfectRate, 0)}%)
                            </td>
                            <td className="py-1 px-1 text-center border-r border-slate-300 text-slate-700">
                              {fmtNum(c.avgDressCode, 1)}
                            </td>
                            <td className="py-1 px-1 text-center border-r border-slate-300 text-slate-700">
                              {fmtNum(c.avgTardiness, 1)}
                            </td>
                            <td className="py-1 px-1 text-center border-r border-slate-300 text-slate-700">
                              {fmtNum(c.avgBehavior, 1)}
                            </td>
                            <td className="py-1 px-1 text-center border-r border-slate-300 font-medium">
                              -{fmtNum(c.avgDeductions, 2)}
                            </td>
                            <td className="py-1 px-1.5 text-center border-r border-slate-300 font-extrabold text-blue-900">
                              {fmtNum(c.avgConductScore, 2)}
                            </td>
                            <td className="py-1 px-1 text-center border-r border-slate-300 font-medium text-rose-700">
                              {c.atRiskCount > 0 ? fmtNum(c.atRiskCount) : "-"}
                            </td>
                            <td className="py-1 px-1.5 text-center font-bold text-[9px]">
                              {evalLevel}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Official 4-Level Certification & Signatures Block */}
              <div className="pt-6 border-t-2 border-slate-800 space-y-6 page-break-inside-avoid">
                <div className="text-[11px] text-slate-700 font-medium">
                  <strong>ข้อสังเกตและข้อเสนอแนะเชิงพัฒนาระบบวินัยนักเรียน:</strong>
                  <div className="mt-1 p-2.5 border border-dashed border-slate-300 rounded bg-slate-50/50 leading-relaxed text-[10px]">
                    จากการประเมินผลคะแนนความประพฤติ พบว่าห้องเรียนที่มีสถิติคะแนนความประพฤติระดับดีเยี่ยมส่วนใหญ่ เกิดจากการที่ครูที่ปรึกษาให้ความใส่ใจกำกับดูแลการเข้าแถว การเช็คชื่อ และการจัดกิจกรรมโฮมรูมสม่ำเสมอ สำหรับห้องเรียนที่มีนักเรียนกลุ่มเฝ้าระวัง งานระบบดูแลช่วยเหลือนักเรียนได้ประสานงานครูที่ปรึกษาเพื่อร่วมกันจัดกิจกรรมจิตวิทยาเชิงบวกและการเสริมสร้างทักษะชีวิตต่อไป
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-center text-xs text-slate-800 pt-2">
                  {/* Tier 1: Reporter */}
                  <div className="space-y-10">
                    <p className="font-bold text-[11px] text-slate-700">๑. ผู้รายงาน / ผู้ประมวลผล</p>
                    <div className="space-y-1">
                      <p>ลงชื่อ..........................................................</p>
                      <p className="font-medium">({reporterName})</p>
                      <p className="text-[10px] text-slate-600">{reporterPosition}</p>
                      <p className="text-[10px] text-slate-500">วันที่ {reportDate}</p>
                    </div>
                  </div>

                  {/* Tier 2: Head of Student Affairs */}
                  <div className="space-y-10">
                    <p className="font-bold text-[11px] text-slate-700">๒. ผู้ตรวจสอบ / ผู้เห็นชอบ</p>
                    <div className="space-y-1">
                      <p>ลงชื่อ..........................................................</p>
                      <p className="font-medium">({headStudentAffairs})</p>
                      <p className="text-[10px] text-slate-600">หัวหน้ากลุ่มบริหารกิจการนักเรียน</p>
                      <p className="text-[10px] text-slate-500">วันที่ ........ / .................... / {fmtNum(academicYear)}</p>
                    </div>
                  </div>

                  {/* Tier 3: School Director */}
                  <div className="space-y-8 border border-slate-300 p-3 rounded bg-slate-50/70 text-left">
                    <p className="font-bold text-[11px] text-slate-800 text-center">๓. ความเห็น / ข้อสั่งการผู้อำนวยการ</p>
                    <div className="space-y-1 text-[10px] text-slate-700">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input type="checkbox" defaultChecked className="rounded border-slate-300" />
                        <span>ทราบและเห็นชอบตามเสนอ</span>
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input type="checkbox" defaultChecked className="rounded border-slate-300" />
                        <span>มอบเกียรติบัตรยกย่องเชิดชูเกียรติ</span>
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input type="checkbox" className="rounded border-slate-300" />
                        <span>มอบงานระบบดูแลฯ ติดตามกลุ่มเฝ้าระวัง</span>
                      </label>
                    </div>
                    <div className="space-y-1 text-center pt-2">
                      <p>ลงชื่อ..........................................................</p>
                      <p className="font-bold">({directorName})</p>
                      <p className="text-[10px] text-slate-600">ผู้อำนวยการโรงเรียนพรหมพิรามวิทยา</p>
                    </div>
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* ========================================================================= */}
          {/* FORMAT 2: บันทึกข้อความราชการ (Official Memorandum Form - ตราครุฑ) */}
          {/* ========================================================================= */}
          {formMode === "memorandum" && (
            <div className="space-y-6">
              
              {/* Garuda & Heading */}
              <div className="relative">
                <div className="flex items-start">
                  <GarudaEmblem className="w-20 h-20 sm:w-24 sm:h-24 shrink-0" />
                  <div className="flex-1 text-center pr-12 pt-4">
                    <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-wider font-sans">
                      บันทึกข้อความ
                    </h1>
                  </div>
                </div>
              </div>

              {/* Memorandum Standard Headers */}
              <div className="border-b-2 border-slate-800 pb-3 space-y-2 text-xs sm:text-sm text-slate-900">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <p>
                    <strong>ส่วนราชการ:</strong> กลุ่มบริหารกิจการนักเรียน โรงเรียนพรหมพิรามวิทยา โทร. ๐-๕๕๓๖-๙๑๓๓
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <p>
                    <strong>ที่:</strong> {docRefNo}
                  </p>
                  <p className="sm:text-right">
                    <strong>วันที่:</strong> {reportDate}
                  </p>
                </div>
                <div>
                  <p>
                    <strong>เรื่อง:</strong> รายงานผลการประเมินคะแนนความประพฤติและการจัดอันดับห้องเรียน ประจำภาคเรียนที่ {fmtNum(semester)} ปีการศึกษา {fmtNum(academicYear)}
                  </p>
                </div>
                <div className="pt-1">
                  <p>
                    <strong>เรียน:</strong> ผู้อำนวยการโรงเรียนพรหมพิรามวิทยา
                  </p>
                </div>
              </div>

              {/* Memorandum Body Paragraphs (ระเบียบงานสารบรรณ ๓ ส่วน: ต้นเรื่อง, ข้อเท็จจริง, ข้อเสนอแนะ) */}
              <div className="space-y-4 text-xs sm:text-sm text-slate-800 leading-relaxed text-justify">
                
                {/* Paragraph 1: Background */}
                <p className="indent-8">
                  ตามที่กลุ่มบริหารกิจการนักเรียน โรงเรียนพรหมพิรามวิทยา ได้ดำเนินโครงการเสริมสร้างวินัยและคุณลักษณะอันพึงประสงค์ของนักเรียน ตามระเบียบโรงเรียนพรหมพิรามวิทยา ว่าด้วยคะแนนความประพฤติและการเสริมสร้างวินัยเชิงบวก ประจำปีการศึกษา {fmtNum(academicYear)} นั้น เพื่อให้การกำกับดูแล การพัฒนาวินัย และการยกย่องเชิดชูเกียรติห้องเรียนต้นแบบเป็นไปด้วยความเรียบร้อยและมีประสิทธิภาพ
                </p>

                {/* Paragraph 2: Findings & Data Facts */}
                <p className="indent-8">
                  ในการนี้ กลุ่มบริหารกิจการนักเรียน ได้ดำเนินการรวบรวมและประมวลผลข้อมูลคะแนนความประพฤติของนักเรียนทุกระดับชั้น ผ่านระบบสารสนเทศคะแนนความประพฤติโรงเรียนพรหมพิรามวิทยา ขอบเขต <strong>{gradeScopeText}</strong> ประจำภาคเรียนที่ {fmtNum(semester)} ปีการศึกษา {fmtNum(academicYear)} โดยมีสาระสำคัญสรุปได้ดังนี้:
                </p>

                <div className="pl-6 space-y-1.5 text-xs sm:text-[13px]">
                  <p>
                    <strong>๑. สถิติภาพรวม:</strong> มีห้องเรียนที่เข้ารับการประเมินจำนวน {fmtNum(rankedClassrooms.length)} ห้องเรียน นักเรียนทั้งหมดจำนวน {fmtNum(overallMetrics.totalStudents)} คน มีคะแนนความประพฤติเฉลี่ยรวมของสถานศึกษาเท่ากับ <strong>{fmtNum(overallMetrics.avgScore, 2)}</strong> คะแนน (จากคะแนนเต็ม ๑๐๐ คะแนน) และมีนักเรียนที่สามารถรักษาวินัยยอดเยี่ยม (๑๐๐ คะแนนเต็ม) จำนวน <strong>{fmtNum(overallMetrics.perfectTotal)}</strong> คน คิดเป็นร้อยละ {fmtNum(overallMetrics.perfectPct, 1)}
                  </p>
                  <p>
                    <strong>๒. ผลการจัดอันดับห้องเรียนวินัยดีเด่นสูงสุด ๓ อันดับแรก:</strong>
                  </p>
                  <div className="pl-4 space-y-1 py-1">
                    {winners.map((w, i) => {
                      const ranks = ["อันดับที่ ๑ (ชนะเลิศ):", "อันดับที่ ๒ (รองชนะเลิศอันดับ ๑):", "อันดับที่ ๓ (รองชนะเลิศอันดับ ๒):"];
                      return (
                        <p key={w.id}>
                          - <strong>{ranks[i]}</strong> ห้องเรียน <strong>{w.className}</strong> คะแนนเฉลี่ย <strong>{fmtNum(w.avgConductScore, 2)}</strong> คะแนน (นักเรียนคะแนนเต็ม ๑๐๐ คิดเป็น {fmtNum(w.perfectRate, 1)}%) ครูที่ปรึกษาประจำชั้นเรียนได้แก่ <strong>{w.advisorsText}</strong>
                        </p>
                      );
                    })}
                  </div>
                  <p>
                    <strong>๓. นักเรียนกลุ่มเฝ้าระวังพฤติกรรม:</strong> มีนักเรียนที่ถูกตัดคะแนนสะสมเกินกว่า ๒๐ คะแนนขึ้นไป จำนวนรวมทั้งสิ้น {fmtNum(rankedClassrooms.reduce((acc, c) => acc + c.atRiskCount, 0))} คน ซึ่งงานระบบดูแลช่วยเหลือนักเรียนได้แจ้งข้อมูลแก่ครูที่ปรึกษาเพื่อประสานงานผู้ปกครองแล้ว
                  </p>
                </div>

                {/* Paragraph 3: Recommendation & Request */}
                <p className="indent-8">
                  จึงเรียนมาเพื่อโปรดทราบ และพิจารณาให้ความเห็นชอบ:
                </p>
                <div className="pl-6 space-y-1 text-xs sm:text-[13px]">
                  <p>๑. มอบเกียรติบัตรยกย่องเชิดชูเกียรติแก่ห้องเรียนและครูที่ปรึกษาที่ได้รับรางวัลวินัยดีเด่น ในกิจกรรมหน้าเสาธงของสถานศึกษา</p>
                  <p>๒. มอบหมายครูที่ปรึกษาและกลุ่มงานระบบดูแลช่วยเหลือนักเรียน ติดตามปรับพฤติกรรมเชิงบวกแก่นักเรียนกลุ่มเฝ้าระวังต่อไป</p>
                </div>

              </div>

              {/* Signature Block for Memo */}
              <div className="pt-10 flex flex-col items-end text-xs sm:text-sm text-slate-800 page-break-inside-avoid">
                <div className="w-72 text-center space-y-1">
                  <p>ลงชื่อ..........................................................</p>
                  <p className="font-bold">({reporterName})</p>
                  <p className="text-xs text-slate-600">{reporterPosition}</p>
                </div>
              </div>

              {/* Administrative Disposition / Endorsement Block */}
              <div className="pt-8 border-t-2 border-slate-300 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-800 page-break-inside-avoid">
                {/* Head of Student Affairs Endorsement */}
                <div className="border border-slate-300 p-3 rounded bg-slate-50/50 space-y-3">
                  <p className="font-bold text-slate-800">ความเห็นของหัวหน้ากลุ่มบริหารกิจการนักเรียน</p>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    ได้ตรวจสอบความถูกต้องของข้อมูลคะแนนความประพฤติแล้ว เห็นควรอนุมัติให้จัดพิธีมอบเกียรติบัตรยกย่องเชิดชูเกียรติตามเสนอ
                  </p>
                  <div className="text-center pt-2 space-y-1">
                    <p>ลงชื่อ..........................................................</p>
                    <p className="font-medium">({headStudentAffairs})</p>
                    <p className="text-[10px] text-slate-500">หัวหน้ากลุ่มบริหารกิจการนักเรียน</p>
                  </div>
                </div>

                {/* Director Order */}
                <div className="border border-slate-300 p-3 rounded bg-slate-50/50 space-y-2">
                  <p className="font-bold text-slate-800">คำสั่งการ / ข้อสั่งการผู้อำนวยการ</p>
                  <div className="space-y-1 text-[11px]">
                    <p>[ ✓ ] ทราบและเห็นชอบตามเสนอ</p>
                    <p>[ ✓ ] อนุมัติจัดพิธีมอบเกียรติบัตรและประกาศยกย่องเชิดชูเกียรติ</p>
                  </div>
                  <div className="text-center pt-3 space-y-1">
                    <p>ลงชื่อ..........................................................</p>
                    <p className="font-bold">({directorName})</p>
                    <p className="text-[10px] text-slate-600">ผู้อำนวยการโรงเรียนพรหมพิรามวิทยา</p>
                  </div>
                </div>
              </div>

            </div>
          )}

        </div>
      </div>
    </div>
  );
}
