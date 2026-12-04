import React, { useState, useMemo } from "react";
import {
  Trophy,
  Award,
  Medal,
  Download,
  Printer,
  Copy,
  Check,
  Search,
  ChevronDown,
  ArrowUpDown,
  Users,
  GraduationCap,
  ShieldAlert,
  ArrowRight,
  Sparkles,
  Info,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  ScrollText,
  Building
} from "lucide-react";
import { DashboardData, Student } from "../types";
import OfficialSchoolReportView from "./OfficialSchoolReportView";
import { getBangkokDateParts } from "../utils/thaiDate";

interface ClassroomRankingViewProps {
  data: DashboardData;
  onSelectClassroom?: (grade: string, room: string) => void;
}

export interface ClassRankingItem {
  id: string; // e.g. "1.1"
  grade: string; // e.g. "1"
  room: string; // e.g. "1"
  className: string; // e.g. "ม.1/1"
  advisors: string[];
  advisorsText: string;
  totalStudents: number;
  perfectCount: number;
  perfectRate: number; // percentage
  atRiskCount: number;
  severeRiskCount: number;
  totalDeductions: number;
  totalRestored: number;
  netDeductions: number;
  avgDeductions: number; // average deduction points per student
  avgConductScore: number; // 100 - avgDeductions
  dressCodeSum: number;
  tardinessSum: number;
  behaviorSum: number;
  avgDressCode: number;
  avgTardiness: number;
  avgBehavior: number;
}

export function cleanAdvisorName(name: string): string {
  if (!name) return "";
  let s = name.replace(/^\.+/, "").trim();

  // Format Thai & English prefixes nicely with a readable space
  if (s.startsWith("นางสาว") && s.length > 6 && s[6] !== " ") {
    s = "นางสาว " + s.slice(6);
  } else if (s.startsWith("ว่าที่ร้อยตรี") && s.length > 13 && s[13] !== " ") {
    s = "ว่าที่ร้อยตรี " + s.slice(13);
  } else if (s.startsWith("นาง") && s.length > 3 && s[3] !== " ") {
    s = "นาง " + s.slice(3);
  } else if (s.startsWith("นาย") && s.length > 3 && s[3] !== " ") {
    s = "นาย " + s.slice(3);
  } else if (s.startsWith("Mr.") && s.length > 3 && s[3] !== " ") {
    s = "Mr. " + s.slice(3);
  } else if (s.startsWith("Mrs.") && s.length > 4 && s[4] !== " ") {
    s = "Mrs. " + s.slice(4);
  } else if (s.startsWith("Ms.") && s.length > 3 && s[3] !== " ") {
    s = "Ms. " + s.slice(3);
  } else if (s.startsWith("ดร.") && s.length > 3 && s[3] !== " ") {
    s = "ดร. " + s.slice(3);
  }

  // Format English names e.g. RandyA.Camfuli -> Randy A. Camfuli
  s = s.replace(/\.([A-Za-z])/g, ". $1");

  return s.trim();
}

export default function ClassroomRankingView({ data, onSelectClassroom }: ClassroomRankingViewProps) {
  const [viewMode, setViewMode] = useState<"dashboard" | "official_report">("dashboard");
  const [selectedGradeFilter, setSelectedGradeFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"best" | "perfect_rate" | "worst" | "room">("best");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [copiedNotification, setCopiedNotification] = useState<boolean>(false);
  const [isPrinting, setIsPrinting] = useState<boolean>(false);
  const bangkokNow = getBangkokDateParts();

  // Compile all classrooms metrics
  const allClassrooms = useMemo<ClassRankingItem[]>(() => {
    const list: ClassRankingItem[] = [];

    if (!data?.grades) return list;

    Object.entries(data.grades).forEach(([gradeKey, gradeData]) => {
      if (!gradeData?.classes) return;

      Object.entries(gradeData.classes).forEach(([classKey, classRoom]) => {
        const students: Student[] = classRoom.students || [];
        const total = students.length || classRoom.targetCount || 0;
        const roomNum = classRoom.room || classKey.split(".")[1] || "1";

        let perfect = 0;
        let atRisk = 0;
        let severeRisk = 0;
        let dressCode = 0;
        let tardiness = 0;
        let behavior = 0;
        let restored = 0;
        let netDeductions = 0;

        students.forEach((s) => {
          dressCode += Number(s.dressCodeDeducted) || 0;
          tardiness += Number(s.tardinessDeducted) || 0;
          behavior += Number(s.behaviorDeducted) || 0;
          restored += Number(s.restoredPoints) || 0;
          netDeductions += Number(s.remainingScore) || 0;

          if (s.remainingScore === 0) {
            perfect++;
          } else if (s.remainingScore >= 40) {
            severeRisk++;
          } else if (s.remainingScore >= 20) {
            atRisk++;
          }
        });

        const avgDed = total > 0 ? netDeductions / total : 0;
        const avgScore = Math.max(0, 100 - avgDed);
        const perfectPercent = total > 0 ? (perfect / total) * 100 : 0;

        const cleanedAdvisors = (classRoom.advisors || []).map(cleanAdvisorName).filter(Boolean);
        const advisorsStr = cleanedAdvisors.length > 0
          ? cleanedAdvisors.join(" และ ")
          : "ไม่มีผู้บันทึกในฐานข้อมูล";

        list.push({
          id: classKey,
          grade: gradeKey,
          room: roomNum,
          className: `ม.${gradeKey}/${roomNum}`,
          advisors: cleanedAdvisors,
          advisorsText: advisorsStr,
          totalStudents: total,
          perfectCount: perfect,
          perfectRate: perfectPercent,
          atRiskCount: atRisk,
          severeRiskCount: severeRisk,
          totalDeductions: dressCode + tardiness + behavior,
          totalRestored: restored,
          netDeductions,
          avgDeductions: avgDed,
          avgConductScore: avgScore,
          dressCodeSum: dressCode,
          tardinessSum: tardiness,
          behaviorSum: behavior,
          avgDressCode: total > 0 ? dressCode / total : 0,
          avgTardiness: total > 0 ? tardiness / total : 0,
          avgBehavior: total > 0 ? behavior / total : 0,
        });
      });
    });

    return list;
  }, [data]);

  // Filter & Sort classrooms
  const rankedClassrooms = useMemo(() => {
    let filtered = [...allClassrooms];

    // Grade filter
    if (selectedGradeFilter !== "all") {
      filtered = filtered.filter((c) => c.grade === selectedGradeFilter);
    }

    // Search query filter (by class name e.g. "1/1" or advisor name)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      filtered = filtered.filter((c) => {
        return (
          c.className.toLowerCase().includes(q) ||
          c.advisorsText.toLowerCase().includes(q) ||
          c.advisors.some((adv) => adv.toLowerCase().includes(q))
        );
      });
    }

    // Sorting
    filtered.sort((a, b) => {
      if (sortBy === "best") {
        // Higher conduct score first; if tied, higher perfect rate first
        if (b.avgConductScore !== a.avgConductScore) {
          return b.avgConductScore - a.avgConductScore;
        }
        return b.perfectRate - a.perfectRate;
      }
      if (sortBy === "perfect_rate") {
        if (b.perfectRate !== a.perfectRate) {
          return b.perfectRate - a.perfectRate;
        }
        return b.avgConductScore - a.avgConductScore;
      }
      if (sortBy === "worst") {
        // High deductions first (needs intervention)
        return b.avgDeductions - a.avgDeductions;
      }
      if (sortBy === "room") {
        // Natural grade and room ordering: 1.1 -> 6.7
        const gradeDiff = Number(a.grade) - Number(b.grade);
        if (gradeDiff !== 0) return gradeDiff;
        return Number(a.room) - Number(b.room);
      }
      return 0;
    });

    return filtered;
  }, [allClassrooms, selectedGradeFilter, sortBy, searchQuery]);

  // Calculate Overall School Average
  const overallMetrics = useMemo(() => {
    const totalRooms = allClassrooms.length;
    if (totalRooms === 0) return { avgScore: 100, totalStudents: 0, perfectTotal: 0, perfectPct: 0 };
    
    let sumScore = 0;
    let studentsCount = 0;
    let perfectCount = 0;

    allClassrooms.forEach((c) => {
      sumScore += c.avgConductScore;
      studentsCount += c.totalStudents;
      perfectCount += c.perfectCount;
    });

    return {
      avgScore: sumScore / totalRooms,
      totalStudents: studentsCount,
      perfectTotal: perfectCount,
      perfectPct: studentsCount > 0 ? (perfectCount / studentsCount) * 100 : 0,
    };
  }, [allClassrooms]);

  // Top 3 Podium Classes
  const topPodium = useMemo(() => {
    // Top 3 from the best conduct ranking of current filter
    const sorted = [...allClassrooms].sort((a, b) => {
      if (b.avgConductScore !== a.avgConductScore) return b.avgConductScore - a.avgConductScore;
      return b.perfectRate - a.perfectRate;
    });
    return sorted.slice(0, 3);
  }, [allClassrooms]);

  // Handler: Export CSV Report
  const handleExportCSV = () => {
    const headers = [
      "อันดับ",
      "ห้องเรียน",
      "ระดับชั้น",
      "ครูที่ปรึกษา",
      "จำนวนนักเรียนทั้งหมด (คน)",
      "นักเรียนคะแนนเต็ม 100 (คน)",
      "ร้อยละคะแนนเต็ม (%)",
      "คะแนนถูกตัดเฉลี่ยต่อคน",
      "คะแนนความประพฤติเฉลี่ย (เต็ม 100)",
      "แต่งกายเฉลี่ย (+)",
      "มาสายเฉลี่ย (+)",
      "วินัยอื่นๆเฉลี่ย (+)",
      "คะแนนแก้ไขเฉลี่ย (-)",
      "นักเรียนกลุ่มเฝ้าระวัง (คน)",
      "ระดับผลการประเมิน"
    ];

    const rows = rankedClassrooms.map((c, index) => {
      let rating = "ดีเยี่ยม";
      if (c.avgConductScore < 70) rating = "ต้องปรับปรุงเร่งด่วน";
      else if (c.avgConductScore < 85) rating = "เฝ้าระวัง";
      else if (c.avgConductScore < 95) rating = "ดี";

      return [
        index + 1,
        `"${c.className}"`,
        `"มัธยมศึกษาปีที่ ${c.grade}"`,
        `"${c.advisorsText.replace(/"/g, '""')}"`,
        c.totalStudents,
        c.perfectCount,
        c.perfectRate.toFixed(2),
        c.avgDeductions.toFixed(2),
        c.avgConductScore.toFixed(2),
        c.avgDressCode.toFixed(2),
        c.avgTardiness.toFixed(2),
        c.avgBehavior.toFixed(2),
        (c.totalStudents > 0 ? c.totalRestored / c.totalStudents : 0).toFixed(2),
        c.atRiskCount,
        `"${rating}"`
      ].join(",");
    });

    // Add BOM for Thai characters in Excel and official school title headers
    const filterTitle = selectedGradeFilter === "all" ? "ทุกระดับชั้น (มัธยมศึกษาปีที่ 1 - 6)" : `ระดับชั้นมัธยมศึกษาปีที่ ${selectedGradeFilter}`;
    const reportDateStr = bangkokNow.thaiDateLong;
    const titleRows = [
      `"โรงเรียนพรหมพิรามวิทยา สำนักงานเขตพื้นที่การศึกษามัธยมศึกษาพิษณุโลก อุตรดิตถ์"`,
      `"แบบรายงานข้อมูลผลการประเมินคะแนนความประพฤติและการจัดอันดับห้องเรียน (แบบ รร.พ.พ. ๐๑)"`,
      `"ขอบเขตข้อมูล: ${filterTitle} | ภาคเรียนที่ ${bangkokNow.semester} ปีการศึกษา ${bangkokNow.academicYear} | วันที่ออกรายงาน: ${reportDateStr}"`,
      `"สรุปภาพรวม: จำนวน ${rankedClassrooms.length} ห้องเรียน | นักเรียนทั้งหมด ${overallMetrics.totalStudents} คน | คะแนนเฉลี่ยโรงเรียน ${overallMetrics.avgScore.toFixed(2)}/100"`,
      `""`
    ];
    const csvContent = "\uFEFF" + [...titleRows, headers.join(","), ...rows].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    const dateStr = bangkokNow.dateKey;
    link.setAttribute("download", `แบบรายงานราชการจัดอันดับห้องเรียน_รร.พรหมพิรามวิทยา_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Handler: Copy Report Text for LINE / Messages
  const handleCopySummaryText = () => {
    const filterTitle = selectedGradeFilter === "all" ? "ทุกระดับชั้น (ม.1 - ม.6)" : `มัธยมศึกษาปีที่ ${selectedGradeFilter}`;
    const top5 = rankedClassrooms.slice(0, 5);

    let text = `📋 รายงานจัดอันดับห้องเรียน ด้านคะแนนความประพฤติ\n`;
    text += `โรงเรียนพรหมพิรามวิทยา ภาคเรียนที่ ${bangkokNow.semester} ปีการศึกษา ${bangkokNow.academicYear}\n`;
    text += `ขอบเขตรายงาน: ${filterTitle}\n`;
    text += `วันที่ออกรายงาน: ${bangkokNow.thaiDateLong}\n\n`;

    text += `🏆 5 อันดับห้องเรียนวินัยดีเด่นสูงสุด:\n`;
    top5.forEach((c, idx) => {
      const medals = ["🥇", "🥈", "🥉", "4.", "5."];
      text += `${medals[idx]} ${c.className} | คะแนนเฉลี่ย: ${c.avgConductScore.toFixed(2)}/100 (เต็มร้อย: ${c.perfectRate.toFixed(1)}%)\n`;
      text += `   ครูที่ปรึกษา: ${c.advisorsText}\n`;
    });

    text += `\n📊 ภาพรวม: จำนวน ${rankedClassrooms.length} ห้องเรียน | นักเรียนทั้งหมด ${overallMetrics.totalStudents} คน | สถิติคอยน์วินัยดีเยี่ยมสะสม ${overallMetrics.perfectTotal} คน\n`;
    text += `\n#ระบบบันทึกคะแนนความประพฤตินักเรียน #โรงเรียนพรหมพิรามวิทยา`;

    navigator.clipboard.writeText(text).then(() => {
      setCopiedNotification(true);
      setTimeout(() => setCopiedNotification(false), 3000);
    });
  };

  // Handler: Print Official Report
  const handlePrintReport = () => {
    setIsPrinting(true);
    setTimeout(() => {
      window.print();
      setIsPrinting(false);
    }, 150);
  };

  return (
    <div className={`flex flex-col gap-3 ${isPrinting ? "print-ranking-active" : ""}`}>
      
      {/* Toast Notification for Copied Message */}
      {copiedNotification && (
        <div className="fixed top-4 right-4 z-50 bg-slate-900 text-white px-4 py-3 rounded-lg shadow-xl flex items-center gap-2 border border-slate-700 animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <div className="text-xs font-medium">
            คัดลอกข้อความสรุปรายงานสำเร็จแล้ว! สามารถนำไปวางส่งใน LINE หรือกลุ่มผู้บริหารได้ทันที
          </div>
        </div>
      )}

      {/* Top Header Mode Toggle: Interactive Dashboard vs Official Government Form */}
      <div className="bg-white border border-[#e5e7eb] rounded-xl p-2.5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 no-print">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setViewMode("dashboard")}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              viewMode === "dashboard"
                ? "bg-[#2563eb] text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            <Trophy className="w-4 h-4" />
            <span>แดชบอร์ดจัดอันดับห้องเรียน</span>
          </button>
          
          <button
            onClick={() => setViewMode("official_report")}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              viewMode === "official_report"
                ? "bg-slate-900 text-white shadow-xs"
                : "text-slate-700 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            <FileText className="w-4 h-4 text-amber-400" />
            <span>แบบฟอร์มรายงานราชการ รร.พรหมพิรามวิทยา</span>
            <span className="text-[10px] bg-amber-400 text-slate-950 px-1.5 py-0.5 rounded-full font-extrabold uppercase tracking-wide">
              แบบฟอร์มทางการ
            </span>
          </button>
        </div>

        <div className="text-[11px] text-slate-500 font-medium flex items-center gap-2">
          <span>โรงเรียนพรหมพิรามวิทยา สพม.พิษณุโลก อุตรดิตถ์</span>
          <span className="hidden sm:inline px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px]">
            ภาคเรียนที่ {bangkokNow.semester} ปีการศึกษา {bangkokNow.academicYear}
          </span>
        </div>
      </div>

      {/* Render View Depending on Mode */}
      {viewMode === "official_report" ? (
        <OfficialSchoolReportView
          rankedClassrooms={rankedClassrooms}
          allClassrooms={allClassrooms}
          overallMetrics={overallMetrics}
          selectedGradeFilter={selectedGradeFilter}
          onClose={() => setViewMode("dashboard")}
        />
      ) : (
        <>
          {/* Top Podium & Highlights Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {topPodium.map((podiumClass, idx) => {
          const rankColors = [
            { bg: "bg-amber-50/70 border-amber-200", badge: "bg-amber-500 text-white", label: "อันดับ 1 (ยอดเยี่ยม)", medal: "🥇" },
            { bg: "bg-slate-100/70 border-slate-300", badge: "bg-slate-600 text-white", label: "อันดับ 2 (ดีเด่น)", medal: "🥈" },
            { bg: "bg-orange-50/70 border-orange-200", badge: "bg-orange-600 text-white", label: "อันดับ 3 (ดีเด่น)", medal: "🥉" },
          ];
          const cfg = rankColors[idx] || rankColors[0];

          return (
            <div
              key={podiumClass.id}
              className={`border rounded-lg p-3 shadow-xs flex flex-col justify-between ${cfg.bg}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${cfg.badge} flex items-center gap-1`}>
                    <span>{cfg.medal}</span>
                    <span>{cfg.label}</span>
                  </span>
                  <span className="text-xs font-extrabold text-slate-800 font-display">
                    {podiumClass.className}
                  </span>
                </div>

                <div className="mt-2 space-y-1">
                  <div className="text-[10px] text-slate-500 font-medium flex items-center gap-1">
                    <GraduationCap className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                    <span>ครูที่ปรึกษา:</span>
                  </div>
                  <div className="text-xs font-bold text-slate-800 leading-tight">
                    {podiumClass.advisorsText}
                  </div>
                </div>
              </div>

              <div className="mt-3 pt-2 border-t border-slate-200/80 flex items-center justify-between text-xs">
                <div>
                  <span className="text-[10px] text-slate-500 block">คะแนนเฉลี่ย</span>
                  <span className="font-extrabold text-[#2563eb] text-sm">
                    {podiumClass.avgConductScore.toFixed(2)}
                    <span className="text-[10px] text-slate-400 font-normal"> /100</span>
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-500 block">คะแนนเต็ม 100</span>
                  <span className="font-bold text-emerald-600">
                    {podiumClass.perfectRate.toFixed(1)}% <span className="text-[10px] text-slate-400">({podiumClass.perfectCount} คน)</span>
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Control Toolbar: Filters, Sorting, Search, and Action Buttons */}
      <div className="bg-white border border-[#e5e7eb] rounded-lg p-3 shadow-[0_1px_2px_rgba(0,0,0,0.05)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        
        {/* Left: Filter dropdowns */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Grade filter */}
          <div className="w-36">
            <label className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block mb-0.5">
              ระดับชั้น
            </label>
            <div className="relative">
              <select
                value={selectedGradeFilter}
                onChange={(e) => setSelectedGradeFilter(e.target.value)}
                className="w-full pl-2 pr-7 py-1.5 bg-slate-50 border border-slate-200 rounded text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500 appearance-none cursor-pointer"
              >
                <option value="all">ทุกระดับชั้น (ม.1 - ม.6)</option>
                <option value="1">มัธยมศึกษาปีที่ 1</option>
                <option value="2">มัธยมศึกษาปีที่ 2</option>
                <option value="3">มัธยมศึกษาปีที่ 3</option>
                <option value="4">มัธยมศึกษาปีที่ 4</option>
                <option value="5">มัธยมศึกษาปีที่ 5</option>
                <option value="6">มัธยมศึกษาปีที่ 6</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2 pointer-events-none" />
            </div>
          </div>

          {/* Sort order */}
          <div className="w-48">
            <label className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block mb-0.5">
              เกณฑ์การจัดอันดับ
            </label>
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="w-full pl-2 pr-7 py-1.5 bg-slate-50 border border-slate-200 rounded text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500 appearance-none cursor-pointer"
              >
                <option value="best">🏆 คะแนนความประพฤติดีที่สุด (วินัยยอดเยี่ยม)</option>
                <option value="perfect_rate">⭐ สัดส่วนคะแนนเต็ม 100 สูงสุด</option>
                <option value="worst">⚠️ คะแนนถูกตัดเฉลี่ยมากที่สุด (เฝ้าระวัง)</option>
                <option value="room">🔢 เรียงตามห้องเรียน (ม.1/1 - ม.6/6)</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2 pointer-events-none" />
            </div>
          </div>

          {/* Search box */}
          <div className="w-44">
            <label className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block mb-0.5">
              ค้นหาห้อง / ครูที่ปรึกษา
            </label>
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ชื่อห้อง หรือชื่อครู..."
                className="w-full pl-7 pr-2 py-1.5 bg-slate-50 border border-slate-200 rounded text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-2" />
            </div>
          </div>
        </div>

        {/* Right: Export and Reporting Actions */}
        <div className="flex flex-wrap items-center gap-1.5 self-end lg:self-end">
          <button
            onClick={() => setViewMode("official_report")}
            className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-xs border border-slate-700"
            title="เปิดแบบฟอร์มรายงานข้อมูลราชการ โรงเรียนพรหมพิรามวิทยา (แบบ รร.พ.พ. ๐๑ และบันทึกข้อความ)"
          >
            <FileText className="w-3.5 h-3.5 text-amber-400" />
            <span>แบบฟอร์มราชการ</span>
          </button>

          <button
            onClick={handleCopySummaryText}
            className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer border border-slate-200 shadow-xs"
            title="คัดลอกสรุปสำหรับส่งใน LINE หรือช่องทางสื่อสาร"
          >
            <Copy className="w-3.5 h-3.5 text-slate-600" />
            <span>คัดลอกส่ง LINE</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
            title="ดาวน์โหลดไฟล์รายงาน Excel / CSV พร้อมชื่อครูที่ปรึกษา"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>ส่งออก Excel/CSV</span>
          </button>

          <button
            onClick={handlePrintReport}
            className="px-2.5 py-1.5 bg-[#2563eb] hover:bg-blue-700 text-white rounded text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
            title="พิมพ์รายงานทางการหรือบันทึกเป็น PDF"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>พิมพ์รายงาน PDF</span>
          </button>
        </div>

      </div>

      {/* Main Ranking Table Card */}
      <div className="bg-white border border-[#e5e7eb] rounded-lg overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
        <div className="bg-[#f8fafc] border-b border-[#e5e7eb] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-slate-800 text-xs md:text-sm font-display flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500" />
              <span>ตารางจัดอันดับห้องเรียน ด้านคะแนนความประพฤติและวินัยนักเรียน</span>
            </h3>
            <p className="text-[11px] text-slate-500 font-light mt-0.5">
              แสดงผลรวมคะแนนความประพฤติเฉลี่ย สัดส่วนนักเรียนคะแนนเต็ม และรายชื่อครูที่ปรึกษาประจำห้องเรียน (พบ {rankedClassrooms.length} ห้องเรียน)
            </p>
          </div>
          
          <div className="text-right">
            <span className="text-[10px] text-slate-400 block">คะแนนเฉลี่ยรวมทุกห้อง</span>
            <span className="text-xs font-extrabold text-slate-700 font-mono">
              {overallMetrics.avgScore.toFixed(2)} / 100 คะแนน
            </span>
          </div>
        </div>

        {rankedClassrooms.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#f8fafc] text-slate-600 font-bold border-b border-[#e5e7eb] text-[10px] uppercase tracking-wider">
                  <th className="py-2.5 px-3 text-center w-12">อันดับ</th>
                  <th className="py-2.5 px-3 w-24">ห้องเรียน</th>
                  <th className="py-2.5 px-3">ครูที่ปรึกษาประจำห้องเรียน</th>
                  <th className="py-2.5 px-3 text-center w-24">นักเรียน (คน)</th>
                  <th className="py-2.5 px-3 text-center w-32">คะแนนเต็ม 100</th>
                  <th className="py-2.5 px-3 text-center w-28">ตัดเฉลี่ย/คน</th>
                  <th className="py-2.5 px-3 text-center w-36">คะแนนเฉลี่ยสะสม</th>
                  <th className="py-2.5 px-3 text-center w-24">เฝ้าระวัง</th>
                  <th className="py-2.5 px-3 text-center w-28">การจัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rankedClassrooms.map((c, index) => {
                  const rank = index + 1;
                  
                  // Score badge styling
                  let scoreBadgeClass = "bg-emerald-50 text-emerald-700 border-emerald-200";
                  let scoreLabel = "วินัยดีเยี่ยม";
                  if (c.avgConductScore < 75) {
                    scoreBadgeClass = "bg-rose-50 text-rose-700 border-rose-200";
                    scoreLabel = "ต้องดูแลเป็นพิเศษ";
                  } else if (c.avgConductScore < 85) {
                    scoreBadgeClass = "bg-amber-50 text-amber-700 border-amber-200";
                    scoreLabel = "เฝ้าระวัง";
                  } else if (c.avgConductScore < 95) {
                    scoreBadgeClass = "bg-blue-50 text-blue-700 border-blue-200";
                    scoreLabel = "วินัยดีมาก";
                  }

                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70 transition">
                      {/* Rank */}
                      <td className="py-2 px-3 text-center font-mono">
                        {rank === 1 ? (
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-100 text-amber-800 font-extrabold text-xs shadow-xs border border-amber-300">
                            1
                          </span>
                        ) : rank === 2 ? (
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-200 text-slate-800 font-extrabold text-xs shadow-xs border border-slate-300">
                            2
                          </span>
                        ) : rank === 3 ? (
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-orange-100 text-orange-800 font-extrabold text-xs shadow-xs border border-orange-300">
                            3
                          </span>
                        ) : (
                          <span className="text-slate-400 font-semibold">{rank}</span>
                        )}
                      </td>

                      {/* Classroom */}
                      <td className="py-2 px-3 font-bold text-slate-800 font-display">
                        <span className="inline-block px-2 py-0.5 bg-slate-100 border border-slate-200 rounded text-xs">
                          {c.className}
                        </span>
                      </td>

                      {/* Advisors - Explicitly emphasized */}
                      <td className="py-2 px-3">
                        <div className="flex items-center gap-1.5 text-slate-800 font-medium">
                          <Users className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                          <span className="text-xs font-semibold">{c.advisorsText}</span>
                        </div>
                      </td>

                      {/* Total Students */}
                      <td className="py-2 px-3 text-center font-mono text-slate-600">
                        {c.totalStudents}
                      </td>

                      {/* Perfect Score 100 Rate */}
                      <td className="py-2 px-3 text-center">
                        <div className="flex flex-col items-center">
                          <span className="font-bold text-emerald-700 font-mono text-xs">
                            {c.perfectCount} คน <span className="text-[10px] text-slate-500 font-normal">({c.perfectRate.toFixed(1)}%)</span>
                          </span>
                          <div className="w-20 bg-slate-100 h-1.5 rounded-full overflow-hidden mt-1">
                            <div
                              className="bg-emerald-500 h-full rounded-full"
                              style={{ width: `${Math.min(100, Math.max(0, c.perfectRate))}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      {/* Average Deductions */}
                      <td className="py-2 px-3 text-center font-mono font-medium text-slate-700">
                        {c.avgDeductions > 0 ? (
                          <span className="text-rose-600 font-bold">-{c.avgDeductions.toFixed(2)}</span>
                        ) : (
                          <span className="text-emerald-600">0.00</span>
                        )}
                      </td>

                      {/* Average Conduct Score (Out of 100) */}
                      <td className="py-2 px-3 text-center">
                        <div className="inline-flex flex-col items-center">
                          <span className={`px-2 py-0.5 rounded border text-xs font-extrabold font-mono ${scoreBadgeClass}`}>
                            {c.avgConductScore.toFixed(2)} / 100
                          </span>
                          <span className="text-[9px] text-slate-400 mt-0.5">{scoreLabel}</span>
                        </div>
                      </td>

                      {/* At Risk count */}
                      <td className="py-2 px-3 text-center">
                        {c.atRiskCount > 0 ? (
                          <span className="inline-block px-1.5 py-0.5 rounded text-[10px] bg-rose-50 text-rose-700 border border-rose-200 font-bold font-mono">
                            {c.atRiskCount} คน
                          </span>
                        ) : (
                          <span className="text-slate-300 font-mono text-[11px]">-</span>
                        )}
                      </td>

                      {/* Action to Jump to Classroom Details */}
                      <td className="py-2 px-3 text-center">
                        <button
                          onClick={() => onSelectClassroom && onSelectClassroom(c.grade, c.room)}
                          className="px-2 py-1 bg-slate-100 hover:bg-blue-50 hover:text-[#2563eb] text-slate-600 rounded text-[10px] font-semibold inline-flex items-center gap-1 transition cursor-pointer border border-slate-200"
                          title="ดูข้อมูลนักเรียนห้องนี้"
                        >
                          <span>ดูข้อมูลห้อง</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-12 text-center text-slate-400">
            <Trophy className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-xs font-semibold text-slate-600">ไม่พบข้อมูลห้องเรียนตรงตามเงื่อนไขที่ค้นหา</p>
            <p className="text-[10px] font-light text-slate-400 mt-0.5">ลองปรับระดับชั้นหรือคำค้นหาใหม่</p>
          </div>
        )}
      </div>
      </>
      )}

      {/* PRINTABLE OFFICIAL REPORT CONTAINER (Hidden on Screen, Visible on Print) */}
      <div className="hidden print:block print-ranking-container">
        <OfficialSchoolReportView
          rankedClassrooms={rankedClassrooms}
          allClassrooms={allClassrooms}
          overallMetrics={overallMetrics}
          selectedGradeFilter={selectedGradeFilter}
        />
      </div>

    </div>
  );
}
