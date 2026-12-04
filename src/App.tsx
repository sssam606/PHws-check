import React, { useState, useEffect, useRef } from "react";
import {
  GraduationCap,
  Search,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  CheckCircle2,
  TrendingDown,
  Sparkles,
  Clock,
  Shirt,
  UserCheck,
  ChevronRight,
  X,
  ChevronDown,
  Calendar,
  Award,
  ShieldAlert,
  ArrowRight,
  Info,
  Printer,
  Trophy,
  Zap
} from "lucide-react";
import ClassroomRankingView from "./components/ClassroomRankingView";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area
} from "recharts";
import { motion, AnimatePresence } from "motion/react";
import { DashboardData, Student, ClassRoom, Grade, Infraction } from "./types";
import {
  getBangkokDateParts,
  isBangkokToday,
  formatBangkokDateTime,
  THAI_MONTH_ABBR,
  ACADEMIC_MONTHS_ORDER,
} from "./utils/thaiDate";

export default function App() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<"overview" | "classroom" | "ranking" | "latecheck">("overview");
  const [lateCheckData, setLateCheckData] = useState<any | null>(null);
  const [lateCheckLoading, setLateCheckLoading] = useState(false);
  const [autoSyncStatus, setAutoSyncStatus] = useState<{
    isSyncing: boolean;
    isGradesSyncing?: boolean;
    isLatecheckSyncing?: boolean;
    dataLastUpdated?: string | null;
    latecheckLastUpdated?: string | null;
    isDataToday?: boolean;
    isLatecheckToday?: boolean;
    isDataStale?: boolean;
    isLatecheckStale?: boolean;
    serverBangkokDateFormatted?: string;
    lastError?: string | null;
  } | null>(null);
  const wasSyncingRef = useRef(false);
  const lastKnownDataUpdatedRef = useRef<string | null>(null);
  const lastKnownLcUpdatedRef = useRef<string | null>(null);

  // Sync feedback notification state
  const [syncFeedback, setSyncFeedback] = useState<{
    type: "syncing" | "success" | "error";
    message: string;
    details?: string;
  } | null>(null);

  // Selection state for classroom view
  const [selectedGrade, setSelectedGrade] = useState<string>("6");
  const [selectedRoom, setSelectedRoom] = useState<string>("1");
  const [searchQuery, setSearchQuery] = useState("");
  const [lateSearchQuery, setLateSearchQuery] = useState("");
  const [lateMonthFilter, setLateMonthFilter] = useState("ทั้งหมด");
  const [lateRecordLimit, setLateRecordLimit] = useState<number>(100);

  // Student modal details
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [isPrintingClassroom, setIsPrintingClassroom] = useState(false);

  const handlePrintClassroom = () => {
    setIsPrintingClassroom(true);
    setTimeout(() => {
      window.print();
      setIsPrintingClassroom(false);
    }, 150);
  };

  const bangkokNow = getBangkokDateParts();

  // Fetch initial data & trigger automatic sync if cache is not from today (Asia/Bangkok)
  useEffect(() => {
    fetchData(false);
    fetchLateCheck(false);
    checkAndTriggerAutoSync();

    // Periodically check sync status every 3 minutes to keep data aligned with today
    const periodicTimer = setInterval(() => {
      checkAndTriggerAutoSync();
    }, 3 * 60 * 1000);

    return () => clearInterval(periodicTimer);
  }, []);

  // Poll /api/sync-status every 2.5s whenever backend auto-sync is in progress
  useEffect(() => {
    if (!autoSyncStatus?.isSyncing) return;

    const pollTimer = setInterval(async () => {
      try {
        const res = await fetch("/api/sync-status");
        if (!res.ok) return;
        const status = await res.json();
        setAutoSyncStatus(status);

        const dataChanged =
          status.dataLastUpdated &&
          status.dataLastUpdated !== lastKnownDataUpdatedRef.current;
        const lcChanged =
          status.latecheckLastUpdated &&
          status.latecheckLastUpdated !== lastKnownLcUpdatedRef.current;

        if (dataChanged) {
          fetchData(true);
        }
        if (lcChanged) {
          fetchLateCheck(true);
        }

        if (!status.isSyncing && wasSyncingRef.current) {
          wasSyncingRef.current = false;
          fetchData(true);
          fetchLateCheck(true);
          setSyncFeedback({
            type: "success",
            message: `ซิงค์ข้อมูลอัตโนมัติเป็นปัจจุบัน (${status.serverBangkokDateFormatted || bangkokNow.thaiDateLong}) สำเร็จแล้ว`,
          });
          setTimeout(() => {
            setSyncFeedback((prev) => (prev?.type === "success" ? null : prev));
          }, 5000);
        }
      } catch (err) {
        console.error("Failed to poll auto-sync status", err);
      }
    }, 2500);

    return () => clearInterval(pollTimer);
  }, [autoSyncStatus?.isSyncing]);

  const checkAndTriggerAutoSync = async () => {
    try {
      const statusRes = await fetch("/api/sync-status");
      if (!statusRes.ok) return;
      let status = await statusRes.json();

      if (status.isDataStale || status.isLatecheckStale || !status.isDataToday || !status.isLatecheckToday) {
        const triggerRes = await fetch("/api/auto-sync", { method: "POST" });
        if (triggerRes.ok) {
          status = await triggerRes.json();
        }
      }

      if (status.isSyncing) {
        wasSyncingRef.current = true;
      }
      setAutoSyncStatus(status);
    } catch (e) {
      console.error("Auto-sync check failed", e);
    }
  };

  const fetchData = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch("/api/students");
      const json = await res.json();
      setData(json);
      if (json?.lastUpdated) {
        lastKnownDataUpdatedRef.current = json.lastUpdated;
      }

      // Select first available grade/room dynamically on initial load
      if (!silent && json && json.grades) {
        const firstGrade = Object.keys(json.grades)[0] || "6";
        setSelectedGrade(firstGrade);
        const firstRoom = Object.keys(json.grades[firstGrade]?.classes || {})[0]?.split(".")[1] || "1";
        setSelectedRoom(firstRoom);
      }
    } catch (e) {
      console.error("Failed to load dashboard student data", e);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const fetchLateCheck = async (silent = false) => {
    if (!silent) setLateCheckLoading(true);
    try {
      const res = await fetch("/api/latecheck");
      const json = await res.json();
      setLateCheckData(json);
      if (json?.lastUpdated) {
        lastKnownLcUpdatedRef.current = json.lastUpdated;
      }
    } catch (e) {
      console.error("Failed to load LateCheck data", e);
    } finally {
      if (!silent) setLateCheckLoading(false);
    }
  };

  const handleRefresh = async (options?: { grade?: string; type?: "latecheck" | "all" }) => {
    if (refreshing) return;
    setRefreshing(true);

    const targetGrade = options?.grade;
    const targetType = options?.type || (targetGrade ? undefined : "all");

    let label = "ทุกระดับชั้น (ม.1 - ม.6) และสถิติการมาสาย";
    if (targetGrade) {
      label = `มัธยมศึกษาปีที่ ${targetGrade}`;
    } else if (targetType === "latecheck") {
      label = "สถิติการมาโรงเรียนสาย (LateCheck)";
    }

    setSyncFeedback({
      type: "syncing",
      message: `กำลังดึงข้อมูลชีตล่าสุด (${label})... กรุณารอสักครู่`,
      details: targetGrade
        ? "ซิงค์ด่วนเฉพาะระดับชั้นนี้ ใช้เวลาประมาณ 2-3 วินาที"
        : "กำลังดาวน์โหลดและประมวลผลทั้ง 6 ระดับชั้นแบบขนาน ใช้เวลาประมาณ 15-20 วินาที",
    });

    try {
      let url = "/api/refresh";
      if (targetGrade) {
        url += `?grade=${encodeURIComponent(targetGrade)}`;
      } else if (targetType === "latecheck") {
        url += `?type=latecheck`;
      }

      const controller = new AbortController();
      // 70s timeout for all, 20s for single grade
      const timeoutMs = targetGrade || targetType === "latecheck" ? 25000 : 70000;
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (!res.ok) {
        throw new Error(`เซิร์ฟเวอร์ตอบกลับรหัสข้อผิดพลาด HTTP ${res.status}`);
      }

      const json = await res.json();
      if (json.success) {
        if (json.data) {
          setData(json.data);
          if (json.data.lastUpdated) {
            lastKnownDataUpdatedRef.current = json.data.lastUpdated;
          }
        }
        if (json.latecheckData) {
          setLateCheckData(json.latecheckData);
          if (json.latecheckData.lastUpdated) {
            lastKnownLcUpdatedRef.current = json.latecheckData.lastUpdated;
          }
        } else if (!targetGrade && targetType === "all") {
          fetchLateCheck(true);
        }

        const timeStr = new Date().toLocaleTimeString("th-TH", { timeZone: "Asia/Bangkok" });
        setSyncFeedback({
          type: "success",
          message: `${json.message || `ซิงค์ข้อมูล ${label} สำเร็จ`} (อัปเดตเมื่อ: ${timeStr})`,
        });

        // Auto-dismiss success notification after 5 seconds
        setTimeout(() => {
          setSyncFeedback((prev) => (prev?.type === "success" ? null : prev));
        }, 5000);
      } else {
        throw new Error(json.error || "ไม่สามารถแปลงข้อมูลจาก Google Sheets ได้");
      }
    } catch (e: any) {
      console.error("Failed to sync sheets", e);
      let errMsg = e.message || "เกิดข้อผิดพลาดในการเชื่อมต่อ";
      if (e.name === "AbortError") {
        errMsg = "การเชื่อมต่อกับ Google Sheets หมดเวลา (Timeout) แนะนำให้ลองใช้ปุ่ม 'ซิงค์ด่วนเฉพาะ ม." + selectedGrade + "' ที่หน้าห้องเรียน";
      }
      setSyncFeedback({
        type: "error",
        message: `ไม่สามารถซิงค์ข้อมูลได้: ${errMsg}`,
        details: "ท่านสามารถเลือกซิงค์เฉพาะระดับชั้นที่ต้องการ หรือกดลองใหม่อีกครั้ง",
      });
    } finally {
      setRefreshing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
        <div className="flex flex-col items-center max-w-sm text-center">
          <GraduationCap className="w-16 h-16 text-indigo-600 animate-bounce mb-4" id="loading-cap-icon" />
          <h2 className="text-xl font-bold text-slate-800 font-display mb-2">กำลังดึงข้อมูลคะแนนความประพฤติ</h2>
          <p className="text-slate-500 text-sm mb-6">เชื่อมต่อระบบจัดเก็บเอกสาร Google Sheets โรงเรียนพรหมพิรามวิทยา กรุณารอสักครู่...</p>
          <div className="w-48 bg-slate-200 h-2 rounded-full overflow-hidden">
            <div className="bg-indigo-600 h-full animate-[loading-bar_1.5s_infinite_linear] rounded-full" style={{ width: "60%" }}></div>
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
        <div className="bg-white rounded-2xl p-8 max-w-md text-center shadow-lg border border-slate-100">
          <AlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-lg font-bold text-slate-800 font-display mb-2">เกิดข้อผิดพลาดการดึงข้อมูล</h2>
          <p className="text-slate-500 text-sm mb-6">ไม่สามารถอ่านข้อมูลคะแนนจาก Google Sheets ได้ โปรดตรวจสอบการเชื่อมต่ออินเทอร์เน็ตหรือลิงก์ข้อมูลของท่าน</p>
          <button onClick={() => fetchData(false)} className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl font-medium text-sm hover:bg-indigo-700 transition flex items-center justify-center mx-auto gap-2">
            <RefreshCw className="w-4 h-4" /> ลองใหม่อีกครั้ง
          </button>
        </div>
      </div>
    );
  }

  // Find selected classroom data
  const currentGradeData: Grade | undefined = data.grades[selectedGrade];
  const fullClassName = `${selectedGrade}.${selectedRoom}`;
  const currentClassRoom: ClassRoom | undefined = currentGradeData?.classes[fullClassName];

  // Filter students based on search query
  const filteredStudents = currentClassRoom
    ? currentClassRoom.students.filter((s) => {
        const fullName = `${s.prefix}${s.firstName} ${s.lastName}`;
        return fullName.includes(searchQuery) || s.id.includes(searchQuery);
      })
    : [];

  const totalFilteredCount = filteredStudents.length;
  const avgDressCode = totalFilteredCount > 0 ? filteredStudents.reduce((sum, s) => sum + s.dressCodeDeducted, 0) / totalFilteredCount : 0;
  const avgTardiness = totalFilteredCount > 0 ? filteredStudents.reduce((sum, s) => sum + s.tardinessDeducted, 0) / totalFilteredCount : 0;
  const avgBehavior = totalFilteredCount > 0 ? filteredStudents.reduce((sum, s) => sum + s.behaviorDeducted, 0) / totalFilteredCount : 0;
  const avgRestored = totalFilteredCount > 0 ? filteredStudents.reduce((sum, s) => sum + s.restoredPoints, 0) / totalFilteredCount : 0;
  const avgRemaining = totalFilteredCount > 0 ? filteredStudents.reduce((sum, s) => sum + s.remainingScore, 0) / totalFilteredCount : 0;

  // Sort students for school-wide urgent list (highest accumulated behavior infractions >= 20)
  const urgentStudentsList: { student: Student; gradeNum: string; roomNum: string; advisors: string[] }[] = [];
  Object.entries(data.grades as Record<string, Grade>).forEach(([gNum, gradeObj]: [string, Grade]) => {
    Object.entries(gradeObj.classes as Record<string, ClassRoom>).forEach(([cNum, classObj]: [string, ClassRoom]) => {
      classObj.students.forEach((s: Student) => {
        if (s.remainingScore >= 20) {
          urgentStudentsList.push({
            student: s,
            gradeNum: gNum,
            roomNum: classObj.room,
            advisors: classObj.advisors,
          });
        }
      });
    });
  });
  // Sort highest to lowest (worst behavior first)
  urgentStudentsList.sort((a, b) => b.student.remainingScore - a.student.remainingScore);

  // Group infractions across all schools for problem distribution pie chart
  const distributionData = [
    { name: "ระเบียบการแต่งกาย", value: data.summary.infractionsDistribution.dressCode, color: "#6366f1" },
    { name: "การมาโรงเรียนสาย", value: data.summary.infractionsDistribution.tardiness, color: "#f59e0b" },
    { name: "ความผิดวินัยอื่นๆ", value: data.summary.infractionsDistribution.behavior, color: "#ef4444" },
  ].filter((d) => d.value > 0);

  // Parse overall monthly tardiness across school
  const monthlyTardinessTrend: Record<string, number> = {};
  Object.values(data.grades as Record<string, Grade>).forEach((g: Grade) => {
    Object.values(g.classes as Record<string, ClassRoom>).forEach((c: ClassRoom) => {
      c.students.forEach((s: Student) => {
        Object.entries(s.monthlyTardiness as Record<string, number>).forEach(([month, count]: [string, number]) => {
          monthlyTardinessTrend[month] = (monthlyTardinessTrend[month] || 0) + count;
        });
      });
    });
  });

  const tardinessChartData = Object.entries(monthlyTardinessTrend).map(([month, count]) => ({
    month,
    "จำนวนครั้งที่มาสาย": count,
  }));

  // Classroom-specific monthly behavior (tardiness) comparison
  const monthsOrdered = ["มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม", "มกราคม", "กุมภาพันธ์", "มีนาคม"];
  const selectedClassroomMonthlyTardiness: Record<string, number> = {};
  const gradeMonthlyTardinessTotals: Record<string, number> = {};

  monthsOrdered.forEach((m) => {
    selectedClassroomMonthlyTardiness[m] = 0;
    gradeMonthlyTardinessTotals[m] = 0;
  });

  if (currentClassRoom) {
    currentClassRoom.students.forEach((s) => {
      Object.entries(s.monthlyTardiness || {}).forEach(([month, count]) => {
        if (monthsOrdered.includes(month)) {
          selectedClassroomMonthlyTardiness[month] += count;
        }
      });
    });
  }

  const classesCountInSelectedGrade = currentGradeData ? Object.keys(currentGradeData.classes).length : 1;
  if (currentGradeData) {
    Object.values(currentGradeData.classes).forEach((cObj) => {
      cObj.students.forEach((s) => {
        Object.entries(s.monthlyTardiness || {}).forEach(([month, count]) => {
          if (monthsOrdered.includes(month)) {
            gradeMonthlyTardinessTotals[month] += count;
          }
        });
      });
    });
  }

  const classroomComparisonChartData = monthsOrdered.map((month) => ({
    month,
    "ห้องเรียนของเรา": selectedClassroomMonthlyTardiness[month] || 0,
    "เฉลี่ยระดับชั้น": classesCountInSelectedGrade > 0 
      ? Math.round((gradeMonthlyTardinessTotals[month] / classesCountInSelectedGrade) * 10) / 10 
      : 0,
  }));

  // Calculate some classroom monthly stats
  let maxClassTardinessMonth = "-";
  let maxClassTardinessValue = -1;
  let totalClassroomTardiness = 0;
  let totalGradeAverageTardiness = 0;

  monthsOrdered.forEach((m) => {
    const classVal = selectedClassroomMonthlyTardiness[m] || 0;
    totalClassroomTardiness += classVal;
    
    const gradeAvg = classesCountInSelectedGrade > 0 ? (gradeMonthlyTardinessTotals[m] || 0) / classesCountInSelectedGrade : 0;
    totalGradeAverageTardiness += gradeAvg;

    if (classVal > maxClassTardinessValue) {
      maxClassTardinessValue = classVal;
      maxClassTardinessMonth = m;
    }
  });

  const diffFromAverage = totalClassroomTardiness - totalGradeAverageTardiness;
  const isBetterThanAverage = diffFromAverage <= 0;

  // Helper to format remaining score color badges (starts at 0, higher is worse)
  const getScoreBadge = (score: number) => {
    if (score === 0) return { bg: "bg-emerald-50 text-emerald-700 border-emerald-100", label: "ดีเยี่ยม (0)", dot: "bg-emerald-500" };
    if (score < 20) return { bg: "bg-indigo-50 text-indigo-700 border-indigo-100", label: `ปกติ (${score})`, dot: "bg-indigo-500" };
    if (score <= 40) return { bg: "bg-amber-50 text-amber-700 border-amber-100", label: `เฝ้าระวัง (${score})`, dot: "bg-amber-500" };
    return { bg: "bg-rose-50 text-rose-700 border-rose-100", label: `เสี่ยงสูง (${score})`, dot: "bg-rose-500" };
  };

  return (
    <div className={`min-h-screen flex flex-col bg-[#f0f2f5] text-[#1f2937] font-sans antialiased ${isPrintingClassroom ? "print-classroom-active" : ""}`}>
      {/* 1. Header Banner */}
      <header className="h-14 bg-[#1e293b] text-white flex items-center justify-between px-4 shrink-0 shadow-[0_1px_3px_rgba(0,0,0,0.1)]">
        <div className="flex items-center gap-2">
          <GraduationCap className="w-5 h-5 text-blue-400" id="header-graduation-cap" />
          <span className="font-bold text-sm md:text-base tracking-tight font-display">โรงเรียนพรพรหมพิรามวิทยา PHWS schools</span>
          <span className="badge-advisor bg-[#334155] px-2 py-0.5 rounded text-[10px] uppercase font-bold text-[#94a3b8] border border-[#475569] ml-2 hidden sm:inline-block">
            VIEWER: ADVISOR
          </span>
        </div>
        
        {/* Right side status / refresh */}
        <div className="flex items-center gap-3">
          <div className="hidden md:block text-right">
            <div className="flex items-center justify-end gap-1.5 leading-none">
              <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                autoSyncStatus?.isSyncing || refreshing
                  ? "bg-amber-500/20 text-amber-300 border border-amber-400/30"
                  : isBangkokToday(data.lastUpdated)
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                  : "bg-blue-500/20 text-blue-300 border border-blue-400/30"
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${
                  autoSyncStatus?.isSyncing || refreshing
                    ? "bg-amber-400 animate-ping"
                    : isBangkokToday(data.lastUpdated)
                    ? "bg-emerald-400"
                    : "bg-blue-400 animate-pulse"
                }`} />
                {autoSyncStatus?.isSyncing || refreshing
                  ? "กำลังซิงค์อัตโนมัติ..."
                  : isBangkokToday(data.lastUpdated)
                  ? `ซิงค์อัตโนมัติ • วันนี้ (${bangkokNow.thaiDateLong})`
                  : "กำลังปรับข้อมูลเป็นวันปัจจุบัน..."}
              </span>
            </div>
            <span className="text-[10px] text-white/80 font-mono mt-1 block">
              อัปเดตล่าสุด: {formatBangkokDateTime(data.lastUpdated)}
            </span>
          </div>
          
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => handleRefresh({ type: "all" })}
              disabled={refreshing}
              className="px-3 py-1.5 bg-[#2563eb] border border-[#3b82f6] text-white hover:bg-blue-600 transition rounded text-xs font-semibold flex items-center gap-1.5 shadow-sm disabled:opacity-50 cursor-pointer"
              id="refresh-data-btn"
              title="ซิงค์ข้อมูล Google Sheets ทุกระดับชั้น (ม.1 - ม.6) และสถิติการมาสาย"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">{refreshing ? "กำลังซิงค์..." : "ซิงค์ทั้งหมด"}</span>
              <span className="sm:hidden">{refreshing ? "..." : "ซิงค์ทั้งหมด"}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Layout Container */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden p-3 gap-3">
        {/* Sidebar Navigation */}
        <nav className="md:w-52 w-full flex flex-col gap-1.5 shrink-0 bg-transparent">
          <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider px-2 mb-1 hidden md:block">เมนูระบบ</div>
          <button
            onClick={() => setActiveTab("overview")}
            className={`nav-item transition whitespace-nowrap flex items-center gap-2 px-3 py-2 rounded text-xs font-medium cursor-pointer ${
              activeTab === "overview"
                ? "bg-white text-[#2563eb] shadow-[0_1px_3px_rgba(0,0,0,0.1)] font-semibold border border-slate-200"
                : "text-slate-600 hover:bg-slate-200/50 hover:text-slate-800"
            }`}
          >
            <TrendingDown className="w-4 h-4 shrink-0" />
            <span>🏠 สรุปภาพรวมโรงเรียน</span>
          </button>
          
          <button
            onClick={() => setActiveTab("classroom")}
            className={`nav-item transition whitespace-nowrap flex items-center gap-2 px-3 py-2 rounded text-xs font-medium cursor-pointer ${
              activeTab === "classroom"
                ? "bg-white text-[#2563eb] shadow-[0_1px_3px_rgba(0,0,0,0.1)] font-semibold border border-slate-200"
                : "text-slate-600 hover:bg-slate-200/50 hover:text-slate-800"
            }`}
          >
            <UserCheck className="w-4 h-4 shrink-0" />
            <span>👨‍🎓 นักเรียนในที่ปรึกษา</span>
          </button>

          <button
            onClick={() => setActiveTab("ranking")}
            className={`nav-item transition whitespace-nowrap flex items-center gap-2 px-3 py-2 rounded text-xs font-medium cursor-pointer ${
              activeTab === "ranking"
                ? "bg-white text-[#2563eb] shadow-[0_1px_3px_rgba(0,0,0,0.1)] font-semibold border border-slate-200"
                : "text-slate-600 hover:bg-slate-200/50 hover:text-slate-800"
            }`}
          >
            <Trophy className="w-4 h-4 shrink-0 text-amber-500" />
            <span>🏆 จัดอันดับห้องเรียน & ฟอร์มราชการ</span>
          </button>

          <button
            onClick={() => setActiveTab("latecheck")}
            className={`nav-item transition whitespace-nowrap flex items-center gap-2 px-3 py-2 rounded text-xs font-medium cursor-pointer ${
              activeTab === "latecheck"
                ? "bg-white text-amber-600 shadow-[0_1px_3px_rgba(0,0,0,0.1)] font-semibold border border-slate-200"
                : "text-slate-600 hover:bg-slate-200/50 hover:text-slate-800"
            }`}
          >
            <Clock className="w-4 h-4 shrink-0 text-amber-500" />
            <span>⏱️ สถิติการมาสาย (LateCheck)</span>
          </button>
        </nav>

        {/* Content Pane */}
        <main className="flex-1 overflow-y-auto flex flex-col gap-3 min-w-0">
          
          {/* Sync Feedback Toast / Banner */}
          {syncFeedback && (
            <div
              className={`p-3 rounded-lg border text-xs flex items-start justify-between gap-3 shadow-xs transition-all ${
                syncFeedback.type === "syncing"
                  ? "bg-blue-50 border-blue-200 text-blue-900"
                  : syncFeedback.type === "success"
                  ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                  : "bg-rose-50 border-rose-200 text-rose-900"
              }`}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                {syncFeedback.type === "syncing" && (
                  <RefreshCw className="w-4 h-4 text-blue-600 animate-spin shrink-0 mt-0.5" />
                )}
                {syncFeedback.type === "success" && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                )}
                {syncFeedback.type === "error" && (
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="font-semibold">{syncFeedback.message}</p>
                  {syncFeedback.details && (
                    <p className="text-[11px] opacity-80 mt-0.5 font-light">{syncFeedback.details}</p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {syncFeedback.type === "error" && (
                  <button
                    onClick={() => handleRefresh({ grade: selectedGrade })}
                    className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded font-medium text-[10px] cursor-pointer"
                  >
                    ลองซิงค์ด่วน ม.{selectedGrade}
                  </button>
                )}
                <button
                  onClick={() => setSyncFeedback(null)}
                  className="text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer"
                  title="ปิดการแจ้งเตือน"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
          
          {/* Quick Metrics Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 shrink-0">
            <div className="bg-white border border-[#e5e7eb] rounded-lg p-3 shadow-[0_1px_2px_rgba(0,0,0,0.05)] flex items-center gap-3">
              <div className="p-2 bg-blue-50 rounded text-blue-600 shrink-0">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] text-[#6b7280] block font-semibold uppercase tracking-wider">นักเรียนทั้งหมด</span>
                <span className="text-lg md:text-xl font-extrabold text-[#0f172a] block mt-0.5">{data.summary.totalStudents} <span className="text-xs font-normal text-slate-500">คน</span></span>
              </div>
            </div>

            <div className="bg-white border border-[#e5e7eb] rounded-lg p-3 shadow-[0_1px_2px_rgba(0,0,0,0.05)] flex items-center gap-3">
              <div className="p-2 bg-emerald-50 rounded text-emerald-600 shrink-0">
                <Award className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] text-[#6b7280] block font-semibold uppercase tracking-wider">ดีเยี่ยม (0 คะแนน)</span>
                <span className="text-lg md:text-xl font-extrabold text-emerald-600 block mt-0.5">{data.summary.perfectScoreCount} <span className="text-xs font-normal text-slate-500">คน</span></span>
              </div>
            </div>

            <div className="bg-white border border-[#e5e7eb] rounded-lg p-3 shadow-[0_1px_2px_rgba(0,0,0,0.05)] flex items-center gap-3">
              <div className="p-2 bg-amber-50 rounded text-amber-500 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] text-[#6b7280] block font-semibold uppercase tracking-wider">เฝ้าระวัง (20-40 คะแนน)</span>
                <span className="text-lg md:text-xl font-extrabold text-amber-600 block mt-0.5">{data.summary.atRiskCount} <span className="text-xs font-normal text-slate-500">คน</span></span>
              </div>
            </div>

            <div className="bg-white border border-[#e5e7eb] rounded-lg p-3 shadow-[0_1px_2px_rgba(0,0,0,0.05)] flex items-center gap-3">
              <div className="p-2 bg-rose-50 rounded text-rose-600 shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] text-[#6b7280] block font-semibold uppercase tracking-wider">เสี่ยงสูง (ตั้งแต่ 40 คะแนนขึ้นไป)</span>
                <span className="text-lg md:text-xl font-extrabold text-rose-600 block mt-0.5">{data.summary.severeRiskCount} <span className="text-xs font-normal text-slate-500">คน</span></span>
              </div>
            </div>
          </div>

          {/* TAB 1: SCHOOL OVERVIEW */}
          {activeTab === "overview" && (
            <div className="flex flex-col gap-3">
              
              {/* Charts Section */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                
                {/* Pie Chart: Issue categories */}
                <div className="bg-white border border-[#e5e7eb] rounded-lg p-3 shadow-[0_1px_2px_rgba(0,0,0,0.05)] lg:col-span-12 flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-slate-800 text-xs md:text-sm font-display flex items-center gap-1.5 mb-1">
                      สัดส่วนคะแนนที่ถูกหักจากพฤติกรรมต่างๆ
                    </h3>
                    <p className="text-[10px] text-[#6b7280] font-light mb-3">จัดกลุ่มปัญหาหลักทั้งโรงเรียนเพื่อระบุพื้นที่ที่ควรเน้นแก้ไข</p>
                  </div>
                  
                  {distributionData.length > 0 ? (
                    <div className="h-52 flex flex-col justify-center">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={distributionData}
                            innerRadius={50}
                            outerRadius={70}
                            paddingAngle={3}
                            dataKey="value"
                          >
                            {distributionData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(value) => [`${value} คะแนนที่หัก`, "จำนวน"]} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="flex flex-wrap justify-center gap-3 mt-2">
                        {distributionData.map((d, index) => (
                          <div key={index} className="flex items-center gap-1 text-[10px]">
                            <span className="w-2 h-2 rounded-full block" style={{ backgroundColor: d.color }}></span>
                            <span className="text-slate-500 font-light">{d.name} ({d.value} คะแนน)</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="h-52 flex flex-col items-center justify-center text-slate-400">
                      <CheckCircle className="w-10 h-10 text-emerald-500/70 mb-2" />
                      <p className="text-xs font-light">ยังไม่มีสถิติคะแนนความประพฤติเสียสะสม</p>
                    </div>
                  )}
                </div>

              </div>

              {/* School-Wide Urgent Attention Student Table */}
              <div className="table-container bg-white border border-[#e5e7eb] rounded-lg overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
                <div className="bg-[#f8fafc] border-b border-[#e5e7eb] px-3 py-2 flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-slate-800 text-xs md:text-sm font-display flex items-center gap-1.5">
                      รายชื่อนักเรียนกลุ่มที่ต้องได้รับการดูแลช่วยเหลือเร่งด่วน (คะแนนสะสมตั้งแต่ 20 คะแนนขึ้นไป)
                    </h3>
                  </div>
                  <span className="bg-rose-50 text-rose-600 border border-rose-100 text-[10px] px-2 py-0.5 rounded font-semibold flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5" /> เฝ้าระวัง {urgentStudentsList.length} คน
                  </span>
                </div>

                {urgentStudentsList.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#f8fafc] text-slate-500 font-semibold border-b border-[#e5e7eb] text-[10px] uppercase tracking-wider">
                          <th className="py-2 px-3 text-center">ม. / ห้อง</th>
                          <th className="py-2 px-3">เลขประจำตัว</th>
                          <th className="py-2 px-3">ชื่อ - นามสกุล</th>
                          <th className="py-2 px-3 text-center">แต่งกาย (+)</th>
                          <th className="py-2 px-3 text-center">มาสาย (+)</th>
                          <th className="py-2 px-3 text-center">วินัยอื่นๆ (+)</th>
                          <th className="py-2 px-3 text-center">คะแนนแก้ไข (-)</th>
                          <th className="py-2 px-3 text-center">คะแนนสุทธิสะสม</th>
                          <th className="py-2 px-3">ครูที่ปรึกษา</th>
                          <th className="py-2 px-3 text-center">ข้อมูลพฤติกรรม</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {urgentStudentsList.map((item, idx) => {
                          const { student, gradeNum, roomNum, advisors } = item;
                          const badge = getScoreBadge(student.remainingScore);
                          return (
                            <tr key={idx} className="hover:bg-slate-50/50 transition">
                              <td className="py-1.5 px-3 text-center font-medium font-mono text-slate-600">ม.{gradeNum}/{roomNum}</td>
                              <td className="py-1.5 px-3 font-mono text-slate-500">{student.id}</td>
                              <td className="py-1.5 px-3 font-medium text-slate-800">{student.prefix}{student.firstName} {student.lastName}</td>
                              <td className="py-1.5 px-3 text-center font-mono text-indigo-600 font-medium">+{student.dressCodeDeducted}</td>
                              <td className="py-1.5 px-3 text-center font-mono text-amber-600 font-medium">+{student.tardinessDeducted}</td>
                              <td className="py-1.5 px-3 text-center font-mono text-red-500 font-medium">+{student.behaviorDeducted}</td>
                              <td className="py-1.5 px-3 text-center font-mono text-emerald-600 font-medium">-{student.restoredPoints}</td>
                              <td className="py-1.5 px-3 text-center font-mono">
                                <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${badge.bg}`}>
                                  {student.remainingScore}
                                </span>
                              </td>
                              <td className="py-1.5 px-3 text-slate-500 max-w-xs truncate font-light" title={advisors.join(", ")}>
                                {advisors[0] || "-"}
                              </td>
                              <td className="py-1.5 px-3 text-center">
                                <button
                                  onClick={() => setSelectedStudent(student)}
                                  className="px-2 py-1 bg-slate-100 hover:bg-indigo-50 hover:text-[#2563eb] transition rounded text-[10px] font-semibold text-slate-600 flex items-center justify-center mx-auto gap-0.5 cursor-pointer"
                                >
                                  ตรวจสอบ <ChevronRight className="w-3 h-3" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-6 text-center text-slate-400">
                    <CheckCircle className="w-10 h-10 text-emerald-500/70 mx-auto mb-1.5" />
                    <p className="text-xs font-semibold text-slate-700">ไม่มีนักเรียนกลุ่มเสี่ยงประพฤติเฝ้าระวังต่ำกว่า 80 คะแนน</p>
                    <p className="text-[10px] font-light text-slate-400 mt-0.5">นักเรียนทุกคนประพฤติปฏิบัติตามกฎเป็นระเบียบเรียบร้อยเป็นอย่างดี</p>
                  </div>
                )}
              </div>

            </div>
          )}

          {/* TAB 2: CLASSROOM VIEW */}
          {activeTab === "classroom" && (
            <div className="flex flex-col gap-3">
              
              {/* Filter and Advisor Controls */}
              <div className="bg-white border border-[#e5e7eb] rounded-lg p-3 shadow-[0_1px_2px_rgba(0,0,0,0.05)] grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                
                {/* Dropdown selectors */}
                <div className="md:col-span-5 flex items-center gap-2">
                  <div className="flex-1">
                    <label className="text-[10px] text-[#6b7280] font-semibold uppercase tracking-wider block mb-1">ระดับชั้น</label>
                    <div className="relative">
                      <select
                        value={selectedGrade}
                        onChange={(e) => {
                          setSelectedGrade(e.target.value);
                          const validRooms = Object.keys(data.grades[e.target.value]?.classes || {});
                          if (validRooms.length > 0) {
                            setSelectedRoom(validRooms[0].split(".")[1]);
                          }
                        }}
                        className="w-full pl-2 pr-8 py-1.5 bg-slate-50 border border-slate-200 rounded text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500 appearance-none cursor-pointer"
                      >
                        {Object.keys(data.grades).map((g) => (
                          <option key={g} value={g}>มัธยมศึกษาปีที่ {g}</option>
                        ))}
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2 pointer-events-none" />
                    </div>
                  </div>

                  <div className="flex-1">
                    <label className="text-[10px] text-[#6b7280] font-semibold uppercase tracking-wider block mb-1">ห้องเรียน</label>
                    <div className="relative">
                      <select
                        value={selectedRoom}
                        onChange={(e) => setSelectedRoom(e.target.value)}
                        className="w-full pl-2 pr-8 py-1.5 bg-slate-50 border border-slate-200 rounded text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500 appearance-none cursor-pointer"
                      >
                        {currentGradeData ? (
                          Object.keys(currentGradeData.classes).map((cName) => {
                            const rNum = cName.split(".")[1];
                            return (
                              <option key={cName} value={rNum}>ห้อง {rNum}</option>
                            );
                          })
                        ) : (
                          <option value="1">ห้อง 1</option>
                        )}
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2 pointer-events-none" />
                    </div>
                  </div>
                </div>

                {/* Advisors info box */}
                <div className="md:col-span-4 bg-slate-50 p-2 rounded border border-slate-100 flex items-start gap-2">
                  <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <span className="text-[9px] text-[#6b7280] font-semibold uppercase tracking-wider block">ครูที่ปรึกษา ม.{fullClassName}</span>
                    <span className="text-xs font-semibold text-slate-700 block truncate mt-0.5">
                      {currentClassRoom?.advisors?.join(" และ ") || "ไม่มีผู้บันทึกในฐานข้อมูล"}
                    </span>
                  </div>
                </div>

                {/* Search input query */}
                <div className="md:col-span-3">
                  <label className="text-[10px] text-[#6b7280] font-semibold uppercase tracking-wider block mb-1">ค้นหานักเรียน</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="พิมพ์ชื่อ หรือรหัส..."
                      className="w-full pl-7 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-2" />
                  </div>
                </div>

              </div>

              {/* Students Table */}
              <div className="table-container bg-white border border-[#e5e7eb] rounded-lg overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
                <div className="bg-[#f8fafc] border-b border-[#e5e7eb] px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-slate-800 text-xs md:text-sm font-display">
                      รายชื่อและผลคะแนนความประพฤติ มัธยมศึกษาปีที่ {selectedGrade}/{selectedRoom}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    {searchQuery && (
                      <button onClick={() => setSearchQuery("")} className="text-[10px] text-rose-500 border border-rose-100 bg-rose-50 px-2 py-0.5 rounded font-semibold flex items-center gap-1 cursor-pointer">
                        <X className="w-3 h-3" /> ล้างคำค้น
                      </button>
                    )}
                    <button
                      onClick={() => handleRefresh({ grade: selectedGrade })}
                      disabled={refreshing}
                      className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded text-[10px] font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-sm no-print disabled:opacity-50"
                      title={`ดึงข้อมูลชีต ม.${selectedGrade} ล่าสุดจาก Google Sheets (เร็วมาก 2-3 วินาที)`}
                    >
                      <Zap className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : "text-yellow-200"}`} />
                      <span>{refreshing ? "กำลังซิงค์..." : `ซิงค์ ม.${selectedGrade} (ด่วน 2 วิ)`}</span>
                    </button>
                    <button
                      onClick={handlePrintClassroom}
                      className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-[10px] font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-sm no-print"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>พิมพ์รายงานห้องเรียน (PDF)</span>
                    </button>
                  </div>
                </div>

                {filteredStudents.length > 0 ? (
                  (() => {
                    return (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-[#f8fafc] text-slate-500 font-semibold border-b border-[#e5e7eb] text-[10px] uppercase tracking-wider">
                              <th className="py-2 px-3 text-center">เลขที่</th>
                              <th className="py-2 px-3">เลขประจำตัว</th>
                              <th className="py-2 px-3">ชื่อ - สกุล</th>
                              <th className="py-2 px-3 text-center">แต่งกาย (+)</th>
                              <th className="py-2 px-3 text-center">มาสาย (+)</th>
                              <th className="py-2 px-3 text-center">วินัยอื่นๆ (+)</th>
                              <th className="py-2 px-3 text-center">คะแนนแก้ไข (-)</th>
                              <th className="py-2 px-3 text-center">สถานะคะแนนสะสม</th>
                              <th className="py-2 px-3 text-center">ประวัติความผิด</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filteredStudents.map((s, idx) => {
                              const badge = getScoreBadge(s.remainingScore);
                              return (
                                <tr key={idx} className="hover:bg-slate-50/50 transition">
                                  <td className="py-1.5 px-3 text-center font-bold text-slate-600 font-mono">{s.no}</td>
                                  <td className="py-1.5 px-3 font-mono text-slate-400">{s.id}</td>
                                  <td className="py-1.5 px-3 font-semibold text-slate-800">{s.prefix}{s.firstName} {s.lastName}</td>
                                  <td className="py-1.5 px-3 text-center font-mono text-indigo-600 font-medium">+{s.dressCodeDeducted}</td>
                                  <td className="py-1.5 px-3 text-center font-mono text-amber-600 font-medium">+{s.tardinessDeducted}</td>
                                  <td className="py-1.5 px-3 text-center font-mono text-red-500 font-medium">+{s.behaviorDeducted}</td>
                                  <td className="py-1.5 px-3 text-center font-mono text-emerald-600 font-medium">-{s.restoredPoints}</td>
                                  <td className="py-1.5 px-3 text-center font-mono">
                                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold ${badge.bg}`}>
                                      <span className={`w-1 h-1 rounded-full ${badge.dot}`}></span>
                                      {badge.label}
                                    </span>
                                  </td>
                                  <td className="py-1.5 px-3 text-center">
                                    <button
                                      onClick={() => setSelectedStudent(s)}
                                      className="px-2 py-1 bg-[#2563eb]/10 hover:bg-[#2563eb] text-[#2563eb] hover:text-white transition rounded text-[10px] font-semibold flex items-center justify-center mx-auto gap-1 cursor-pointer"
                                    >
                                      ตรวจสอบ <ArrowRight className="w-3 h-3" />
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                          <tfoot className="bg-slate-50 border-t-2 border-[#e5e7eb] text-slate-700 font-bold">
                            <tr>
                              <td className="py-2.5 px-3 text-center" colSpan={2}>
                                <span className="text-[10px] text-slate-500 font-normal block uppercase">รวมผลการค้นหา</span>
                                <span className="font-semibold text-slate-700 font-display">เฉลี่ยในตาราง</span>
                              </td>
                              <td className="py-2.5 px-3 text-left">
                                <span className="text-[10px] text-slate-500 font-normal block">จำนวนนักเรียน</span>
                                <span className="font-semibold text-slate-800 font-mono">{totalFilteredCount} คน</span>
                              </td>
                              <td className="py-2.5 px-3 text-center font-mono text-indigo-700 bg-indigo-50/20">
                                <span className="text-[10px] text-indigo-500 font-normal block">เฉลี่ยแต่งกาย</span>
                                <span>+{avgDressCode.toFixed(2)}</span>
                              </td>
                              <td className="py-2.5 px-3 text-center font-mono text-amber-700 bg-amber-50/20">
                                <span className="text-[10px] text-amber-500 font-normal block">เฉลี่ยมาสาย</span>
                                <span>+{avgTardiness.toFixed(2)}</span>
                              </td>
                              <td className="py-2.5 px-3 text-center font-mono text-red-600 bg-red-50/20">
                                <span className="text-[10px] text-red-500 font-normal block">เฉลี่ยอื่นๆ</span>
                                <span>+{avgBehavior.toFixed(2)}</span>
                              </td>
                              <td className="py-2.5 px-3 text-center font-mono text-emerald-700 bg-emerald-50/20">
                                <span className="text-[10px] text-emerald-500 font-normal block">เฉลี่ยแก้ไข</span>
                                <span>-{avgRestored.toFixed(2)}</span>
                              </td>
                              <td className="py-2.5 px-3 text-center font-mono text-slate-800 bg-slate-100/40">
                                <span className="text-[10px] text-slate-500 font-normal block">เฉลี่ยสุทธิ</span>
                                <span>{avgRemaining.toFixed(2)}</span>
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                {/* Empty cell for action column */}
                              </td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    );
                  })()
                ) : (
                  <div className="p-8 text-center text-slate-400">
                    <Search className="w-10 h-10 text-slate-300 mx-auto mb-1.5" />
                    <p className="text-xs font-semibold text-slate-700">ไม่พบรายชื่อนักเรียนที่ค้นหา</p>
                    <p className="text-[10px] font-light text-slate-400 mt-0.5">กรุณาตรวจสอบการสะกดชื่อ-นามสกุล หรือลองพิมพ์ด้วยรหัสนักเรียน</p>
                  </div>
                )}
              </div>

              {/* Monthly Behavior Comparison Card */}
              <div className="bg-white border border-[#e5e7eb] rounded-lg p-4 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-3 mb-4">
                  <div>
                    <h3 className="font-bold text-slate-800 text-xs md:text-sm font-display flex items-center gap-1.5">
                      📈 เปรียบเทียบพฤติกรรมการมาสายรายเดือน
                    </h3>
                    <p className="text-[10px] text-[#6b7280] font-light">
                      เปรียบเทียบสถิติการมาสายสะสมรายเดือนของห้อง ม.{selectedGrade}/{selectedRoom} เทียบกับค่าเฉลี่ยห้องอื่นๆ ในระดับชั้นเดียวกัน
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-[10px]">
                    <span className="px-2.5 py-1 bg-blue-50 text-[#2563eb] rounded-full border border-blue-100 font-medium">
                      มาสายรวมห้องนี้: {totalClassroomTardiness} ครั้ง
                    </span>
                    <span className="px-2.5 py-1 bg-slate-50 text-slate-600 rounded-full border border-slate-200 font-medium">
                      ค่าเฉลี่ยชั้นปี: {Math.round(totalGradeAverageTardiness * 10) / 10} ครั้ง
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  {/* Chart Column */}
                  <div className="lg:col-span-8 h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={classroomComparisonChartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="month" tick={{ fontSize: 9, fill: "#94a3b8" }} />
                        <YAxis tick={{ fontSize: 9, fill: "#94a3b8" }} />
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: 10 }} />
                        <Line type="monotone" name={`ม.${selectedGrade}/${selectedRoom} (ห้องเรียนของเรา)`} dataKey="ห้องเรียนของเรา" stroke="#2563eb" strokeWidth={2.5} activeDot={{ r: 6 }} />
                        <Line type="monotone" name="ค่าเฉลี่ยห้องเรียนระดับชั้นเดียวกัน" dataKey="เฉลี่ยระดับชั้น" stroke="#94a3b8" strokeWidth={2} strokeDasharray="5 5" />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Monthly Behavior Analysis & Insights Column */}
                  <div className="lg:col-span-4 flex flex-col justify-between bg-slate-50 p-3.5 rounded-lg border border-slate-100">
                    <div>
                      <h4 className="text-[10px] text-slate-400 uppercase font-semibold tracking-wider mb-2">บทวิเคราะห์ความประพฤติรายห้อง</h4>
                      
                      <div className="space-y-3 text-[11px]">
                        <div className="flex justify-between items-start pb-2 border-b border-slate-200">
                          <span className="text-slate-500 font-light">เดือนที่นักเรียนมาสายสูงสุด</span>
                          <span className="font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded text-[10px]">
                            {maxClassTardinessMonth} ({maxClassTardinessValue} ครั้ง)
                          </span>
                        </div>

                        <div className="flex justify-between items-start pb-2 border-b border-slate-200">
                          <span className="text-slate-500 font-light">เปรียบเทียบกับภาพรวมระดับชั้น</span>
                          <span className={`font-bold px-2 py-0.5 rounded text-[10px] ${
                            isBetterThanAverage 
                              ? "text-emerald-600 bg-emerald-50" 
                              : "text-rose-600 bg-rose-50"
                          }`}>
                            {isBetterThanAverage 
                              ? `ต่ำกว่าค่าเฉลี่ย (ดีกว่า) ${Math.abs(diffFromAverage).toFixed(1)} ครั้ง` 
                              : `สูงกว่าค่าเฉลี่ย (เฝ้าระวัง) ${diffFromAverage.toFixed(1)} ครั้ง`
                            }
                          </span>
                        </div>

                        <div className="text-slate-500 font-light leading-relaxed">
                          <span className="font-bold text-slate-700 block mb-1">💡 คำแนะนำตามหลักจิตวิทยาเชิงบวก:</span>
                          {isBetterThanAverage ? (
                            "ห้องเรียนนี้มีวินัยและการมาเรียนค่อนข้างดีเยี่ยม ควรจัดกิจกรรมชื่นชมและให้รางวัลเชิงบวกแก่กลุ่มนักเรียนเพื่อรักษามาตรฐานพฤติกรรมที่ดีไว้"
                          ) : (
                            `พบอัตราการมาสายของห้อง ม.${selectedGrade}/${selectedRoom} สูงกว่าระดับเฉลี่ย ครูที่ปรึกษาควรนัดโฮมรูมเพื่อหาสาเหตุรายบุคคล ร่วมกับการติดตามปรับพฤติกรรมเชิงบวกแทนการลงโทษรุนแรง`
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-[9px] text-slate-400 font-light mt-3 border-t border-slate-200 pt-2 flex items-center gap-1">
                      <Info className="w-3 h-3 text-blue-500 shrink-0" />
                      วิเคราะห์เปรียบเทียบจากสถิติประวัติมาสายสะสม ณ ปีการศึกษา {bangkokNow.academicYear}
                    </div>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* TAB 3: CLASSROOM CONDUCT RANKING */}
          {activeTab === "ranking" && data && (
            <ClassroomRankingView
              data={data}
              onSelectClassroom={(grade, room) => {
                setSelectedGrade(grade);
                setSelectedRoom(room);
                setActiveTab("classroom");
              }}
            />
          )}

          {/* TAB 4: LATECHECK (TARDINESS STATS) */}
          {activeTab === "latecheck" && (
            lateCheckLoading || !lateCheckData ? (
              <div className="bg-white border border-[#e5e7eb] rounded-lg p-8 flex flex-col items-center justify-center text-center">
                <RefreshCw className="w-8 h-8 text-[#2563eb] animate-spin mb-3" />
                <p className="text-xs font-semibold text-[#1e293b]">กำลังดึงข้อมูลและประมวลสถิติการมาโรงเรียนสาย...</p>
                <p className="text-[10px] text-slate-400 mt-1 font-light">ข้อมูลเชื่อมต่อกับฐานข้อมูลประวัติการสแกนบัตรมาโรงเรียนสายเรียลไทม์</p>
              </div>
            ) : (() => {
              const currentMonthName = lateCheckData.summary.currentMonth || bangkokNow.thaiMonthName;
              const currentAcademicYear = lateCheckData.summary.academicYear || bangkokNow.academicYear;
              const activeMonthNames = ACADEMIC_MONTHS_ORDER.filter(
                (m) => (lateCheckData.monthlyFrequency?.[m] || 0) > 0
              );
              const activeMonthsReversed = [...activeMonthNames].reverse();
              const activeMonthsDisplay =
                activeMonthNames.length > 1
                  ? `${activeMonthNames.slice(0, -1).join(", ")}, และ${activeMonthNames[activeMonthNames.length - 1]} ${currentAcademicYear}`
                  : activeMonthNames[0]
                  ? `${activeMonthNames[0]} ${currentAcademicYear}`
                  : "-";

              return (
              <div className="flex flex-col gap-3">
                {/* Information Notice Alert Box */}
                <div className="bg-emerald-50/80 border border-emerald-200 rounded-lg p-3.5 shadow-xs flex gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <h4 className="text-xs font-bold text-emerald-950 font-display flex items-center gap-1.5">
                        <span>ฐานข้อมูลประวัติการมาสายอัปเดตเป็นปัจจุบัน: เดือน{currentMonthName} {bangkokNow.buddhistYear}</span>
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full text-[10px] font-bold">
                          ข้อมูลปัจจุบันสดใหม่
                        </span>
                      </h4>
                      <span className="text-[10px] text-slate-500 font-medium">
                        บันทึกล่าสุด: {lateCheckData.summary.latestRecordDate || "-"} {lateCheckData.summary.latestRecordTime ? `เวลา ${lateCheckData.summary.latestRecordTime} น.` : ""}
                      </span>
                    </div>
                    <p className="text-[11px] text-emerald-900 font-light leading-relaxed mt-1">
                      ระบบเชื่อมต่อประวัติการสแกนบัตรมาโรงเรียนสายตรงจาก Google Sheets รวมทั้งหมด <span className="font-semibold text-slate-900">{lateCheckData.summary.totalLateRecords.toLocaleString()} รายการ</span> ครอบคลุมสถิติตั้งแต่เปิดภาคเรียนจนถึงบันทึกล่าสุด ณ วันที่ <span className="font-semibold text-slate-900">{lateCheckData.summary.latestRecordDate || "-"}</span> (มีข้อมูลครบถ้วน: {activeMonthsDisplay}) โดยสถิติการมาสายในเดือน{currentMonthName}มีจำนวน <span className="font-semibold text-slate-900">{(lateCheckData.summary.currentMonthCount || 0).toLocaleString()} ครั้ง</span>
                    </p>
                    <div className="mt-2.5 flex items-center gap-2">
                      <button
                        onClick={() => handleRefresh({ type: "latecheck" })}
                        disabled={refreshing}
                        className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-sm disabled:opacity-50"
                        title="ซิงค์ข้อมูลสถิติการมาโรงเรียนสายล่าสุดจาก Google Sheets (เร็วมาก 1-2 วินาที)"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
                        <span>{refreshing ? "กำลังซิงค์..." : "ซิงค์สถิติมาสายล่าสุด (ด่วน 1 วิ)"}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* KPI Metrics Row */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 shrink-0">
                  <div className="bg-white border border-[#e5e7eb] rounded-lg p-3 shadow-[0_1px_2px_rgba(0,0,0,0.05)] flex items-center gap-3">
                    <div className="p-2 bg-amber-50 rounded text-amber-600 shrink-0">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] text-slate-500 block font-semibold uppercase tracking-wider">มาสายสะสมทั้งหมด</span>
                      <span className="text-base md:text-lg font-extrabold text-[#0f172a] block mt-0.5">
                        {lateCheckData.summary.totalLateRecords.toLocaleString()} <span className="text-[11px] font-normal text-slate-400">ครั้ง</span>
                      </span>
                    </div>
                  </div>

                  <div className="bg-white border border-[#e5e7eb] rounded-lg p-3 shadow-[0_1px_2px_rgba(0,0,0,0.05)] flex items-center gap-3">
                    <div className="p-2 bg-blue-50 rounded text-blue-600 shrink-0">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] text-slate-500 block font-semibold uppercase tracking-wider">มาสายในเดือน {currentMonthName}</span>
                      <span className="text-base md:text-lg font-extrabold text-blue-600 block mt-0.5">
                        {(lateCheckData.summary.currentMonthCount || 0).toLocaleString()} <span className="text-[11px] font-normal text-slate-400">ครั้ง (เดือนปัจจุบัน)</span>
                      </span>
                    </div>
                  </div>

                  <div className="bg-white border border-[#e5e7eb] rounded-lg p-3 shadow-[0_1px_2px_rgba(0,0,0,0.05)] flex items-center gap-3">
                    <div className="p-2 bg-rose-50 rounded text-rose-600 shrink-0">
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] text-slate-500 block font-semibold uppercase tracking-wider">สถิติสายสูงสุด (Peak)</span>
                      <span className="text-base md:text-lg font-extrabold text-rose-600 block mt-0.5 truncate" title={`เดือน${lateCheckData.summary.peakMonth} (${lateCheckData.summary.peakMonthCount} ครั้ง)`}>
                        {lateCheckData.summary.peakMonth} <span className="text-[11px] font-bold">({lateCheckData.summary.peakMonthCount.toLocaleString()} ครั้ง)</span>
                      </span>
                    </div>
                  </div>

                  <div className="bg-white border border-[#e5e7eb] rounded-lg p-3 shadow-[0_1px_2px_rgba(0,0,0,0.05)] flex items-center gap-3">
                    <div className="p-2 bg-emerald-50 rounded text-emerald-600 shrink-0">
                      <Award className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] text-slate-500 block font-semibold uppercase tracking-wider">เฉลี่ยต่อเดือนที่มีการเรียน</span>
                      <span className="text-base md:text-lg font-extrabold text-emerald-600 block mt-0.5">
                        {(lateCheckData.summary.averagePerMonth || Math.round(lateCheckData.summary.totalLateRecords / (lateCheckData.summary.activeMonthsCount || 1))).toLocaleString()} <span className="text-[11px] font-normal text-slate-400">ครั้ง/เดือน</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Double Charts Row */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                  
                  {/* Monthly Frequency Chart */}
                  <div className="bg-white border border-[#e5e7eb] rounded-lg p-4 shadow-sm lg:col-span-6 flex flex-col justify-between">
                    <div>
                      <h3 className="font-bold text-slate-800 text-xs md:text-sm font-display flex items-center gap-1.5 mb-0.5">
                        📊 ความถี่จำนวนครั้งที่มาโรงเรียนสายรายเดือน
                      </h3>
                      <p className="text-[10px] text-slate-400 font-light mb-3">แสดงปริมาณครั้งที่พบความถี่การมาสายในแต่ละเดือนประจำปีการศึกษา {currentAcademicYear}</p>
                    </div>

                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={Object.entries(lateCheckData.monthlyFrequency).map(([m, c]) => ({ month: m, ครั้ง: c }))} margin={{ top: 5, right: 10, left: -25, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                          <XAxis dataKey="month" tick={{ fontSize: 9, fill: "#64748b" }} />
                          <YAxis tick={{ fontSize: 9, fill: "#64748b" }} />
                          <Tooltip />
                          <Bar dataKey="ครั้ง" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Cumulative Trend Line Chart */}
                  <div className="bg-white border border-[#e5e7eb] rounded-lg p-4 shadow-sm lg:col-span-6 flex flex-col justify-between">
                    <div>
                      <h3 className="font-bold text-slate-800 text-xs md:text-sm font-display flex items-center gap-1.5 mb-0.5">
                        📈 กราฟแนวโน้มการมาเรียนสายสะสม (Cumulative)
                      </h3>
                      <p className="text-[10px] text-slate-400 font-light mb-3">แสดงความถี่แนวโน้มของจำนวนครั้งการมาสายที่บวกสะสมรวมยอดขึ้นเรื่อยๆ ตลอดปี</p>
                    </div>

                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={Object.entries(lateCheckData.cumulativeTrend).map(([m, c]) => ({ month: m, สะสม: c }))} margin={{ top: 5, right: 10, left: -25, bottom: 0 }}>
                          <defs>
                            <linearGradient id="colorCumulative" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#ef4444" stopOpacity={0.2}/>
                              <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                          <XAxis dataKey="month" tick={{ fontSize: 9, fill: "#64748b" }} />
                          <YAxis tick={{ fontSize: 9, fill: "#64748b" }} />
                          <Tooltip />
                          <Area type="monotone" dataKey="สะสม" stroke="#ef4444" strokeWidth={2} fillOpacity={1} fill="url(#colorCumulative)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                {/* Arrival Time and Top Late Students Row */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                  
                  {/* Time distribution chart */}
                  <div className="bg-white border border-[#e5e7eb] rounded-lg p-4 shadow-sm lg:col-span-5 flex flex-col justify-between">
                    <div>
                      <h3 className="font-bold text-slate-800 text-xs md:text-sm font-display flex items-center gap-1.5 mb-0.5">
                        🕒 สถิติจำแนกตามช่วงเวลาเดินทางมาสาย
                      </h3>
                      <p className="text-[10px] text-slate-400 font-light mb-3">กลุ่มช่วงเวลานักเรียนสายหนาแน่นเพื่อตั้งจุดตรวจสอบ</p>
                    </div>

                    <div className="h-52 flex flex-col justify-center">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart layout="vertical" data={lateCheckData.timeDistribution} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                          <XAxis type="number" tick={{ fontSize: 9, fill: "#64748b" }} />
                          <YAxis dataKey="range" type="category" tick={{ fontSize: 9, fill: "#64748b" }} width={80} />
                          <Tooltip />
                          <Bar dataKey="count" name="จำนวนคน" fill="#4f46e5" radius={[0, 4, 4, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Top students rankings */}
                  <div className="bg-white border border-[#e5e7eb] rounded-lg p-4 shadow-sm lg:col-span-7 flex flex-col justify-between">
                    <div>
                      <h3 className="font-bold text-slate-800 text-xs md:text-sm font-display flex items-center gap-1.5 mb-0.5">
                        🏆 10 อันดับนักเรียนที่มาสายบ่อยสูงสุด
                      </h3>
                      <p className="text-[10px] text-slate-400 font-light mb-3">รายชื่อและรหัสนักเรียนกลุ่มเฝ้าระวังพิเศษที่พบการบันทึกสถิติการมาสายสะสมสูงสุด</p>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-[11px]">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 font-bold">
                            <th className="py-2 px-3 text-center">อันดับ</th>
                            <th className="py-2 px-3">เลขประจำตัว</th>
                            <th className="py-2 px-3">ชื่อ - นามสกุล</th>
                            <th className="py-2 px-3 text-center">ระดับชั้น</th>
                            <th className="py-2 px-3 text-center">จำนวนครั้งมาสาย</th>
                            <th className="py-2 px-3">คำแนะนำทางแนะแนว</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                          {lateCheckData.topStudents.map((item: any, index: number) => {
                            let rankColor = "bg-slate-100 text-slate-700";
                            if (index === 0) rankColor = "bg-rose-100 text-rose-700 font-bold";
                            else if (index === 1) rankColor = "bg-orange-100 text-orange-700 font-bold";
                            else if (index === 2) rankColor = "bg-amber-100 text-amber-700 font-bold";

                            return (
                              <tr key={index} className="hover:bg-slate-50/50">
                                <td className="py-1.5 px-3 text-center">
                                  <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] ${rankColor}`}>
                                    {index + 1}
                                  </span>
                                </td>
                                <td className="py-1.5 px-3 font-mono text-slate-500">{item.studentId}</td>
                                <td className="py-1.5 px-3 font-semibold text-slate-800">{item.studentName}</td>
                                <td className="py-1.5 px-3 text-center font-mono text-slate-600">ม.{item.className}</td>
                                <td className="py-1.5 px-3 text-center font-semibold font-mono text-rose-600 bg-rose-50/30">
                                  {item.count} ครั้ง
                                </td>
                                <td className="py-1.5 px-3 text-slate-500 font-light text-[10px]">
                                  {item.count >= 12 
                                    ? "🚨 วิกฤต: ต้องแจ้งผู้ปกครองเข้าพูดคุยเร่งด่วน" 
                                    : item.count >= 8 
                                    ? "⚠️ เฝ้าระวัง: บำเพ็ญประโยชน์ล้างคะแนนมาสาย" 
                                    : "💬 แนะนำ: นัดแนะแนวสอบถามสุขภาวะยามเช้า"}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* Log Search Section */}
                <div className="bg-white border border-[#e5e7eb] rounded-lg overflow-hidden shadow-sm">
                  <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-slate-800 text-xs md:text-sm font-display flex items-center gap-1.5">
                          <span>📝 รายการบันทึกการมาสายล่าสุดในฐานข้อมูล</span>
                        </h3>
                        <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded-full text-[10px] font-extrabold flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse"></span>
                          <span>อัปเดตเป็นปัจจุบัน ({THAI_MONTH_ABBR[currentMonthName] || currentMonthName} {bangkokNow.buddhistYear})</span>
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 font-light mt-0.5">
                        ตารางประวัติบันทึกการมาสายรายวัน เรียงลำดับจากวันเวลาล่าสุดลงไป (ค้นหาและเลือกดูแยกรายเดือนได้)
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-2">
                      <div className="w-full sm:w-56">
                        <select
                          value={lateMonthFilter}
                          onChange={(e) => {
                            setLateMonthFilter(e.target.value);
                            setLateRecordLimit(100);
                          }}
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded text-[11px] text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer shadow-2xs"
                        >
                          <option value="ทั้งหมด">ทั้งหมดทุกเดือน ({(lateCheckData.summary.totalLateRecords || lateCheckData.records.length).toLocaleString()} รายการ)</option>
                          {activeMonthsReversed.map((m) => (
                            <option key={m} value={m}>
                              {m}{m === currentMonthName ? " (เดือนปัจจุบัน)" : ""} ({(lateCheckData.monthlyFrequency?.[m] || 0).toLocaleString()} รายการ)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="relative w-full sm:w-56">
                        <input
                          type="text"
                          value={lateSearchQuery}
                          onChange={(e) => {
                            setLateSearchQuery(e.target.value);
                            setLateRecordLimit(100);
                          }}
                          placeholder="ค้นหาชื่อ, สกุล, รหัส..."
                          className="w-full pl-7 pr-3 py-1.5 bg-white border border-slate-200 rounded text-[11px] text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-500"
                        />
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-2.5" />
                      </div>
                    </div>
                  </div>

                  {/* Month Quick Filter Chips */}
                  <div className="px-4 py-2 bg-slate-50/70 border-b border-slate-100 flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] text-slate-400 font-medium mr-1">เลือกเดือนด่วน:</span>
                    {[
                      { key: "ทั้งหมด", label: "ทั้งหมด", count: lateCheckData.summary.totalLateRecords || lateCheckData.records.length, isCurrent: false },
                      ...activeMonthsReversed.map((m) => ({
                        key: m,
                        label: m === currentMonthName ? `${THAI_MONTH_ABBR[m] || m} (ปัจจุบัน)` : (THAI_MONTH_ABBR[m] || m),
                        count: lateCheckData.monthlyFrequency?.[m] || 0,
                        isCurrent: m === currentMonthName,
                      })),
                    ].map((chip) => (
                      <button
                        key={chip.key}
                        onClick={() => {
                          setLateMonthFilter(chip.key);
                          setLateRecordLimit(100);
                        }}
                        className={`px-2 py-1 rounded text-[10px] font-medium transition cursor-pointer flex items-center gap-1 border ${
                          lateMonthFilter === chip.key
                            ? "bg-slate-900 text-white border-slate-900 shadow-xs font-bold"
                            : chip.isCurrent
                            ? "bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100 font-bold"
                            : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        <span>{chip.label}</span>
                        <span className={`text-[9px] px-1 rounded-full ${
                          lateMonthFilter === chip.key
                            ? "bg-slate-700 text-white"
                            : "bg-slate-100 text-slate-500"
                        }`}>
                          {chip.count.toLocaleString()}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-[11px]">
                      <thead>
                        <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 text-[10px] uppercase tracking-wider">
                          <th className="py-2.5 px-3 text-center w-12">ลำดับ</th>
                          <th className="py-2.5 px-3 w-32">วันที่บันทึก</th>
                          <th className="py-2.5 px-3 text-center w-24">เวลามาถึง</th>
                          <th className="py-2.5 px-3 w-28">เลขประจำตัว</th>
                          <th className="py-2.5 px-3">ชื่อ - นามสกุล</th>
                          <th className="py-2.5 px-3 text-center w-24">ระดับชั้น</th>
                          <th className="py-2.5 px-3 text-center w-32">สถานะ / ประจำเดือน</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {(() => {
                          const filtered = lateCheckData.records.filter((rec: any) => {
                            const matchMonth = lateMonthFilter === "ทั้งหมด" || rec.month === lateMonthFilter;
                            const matchQuery = !lateSearchQuery || 
                              rec.studentId.includes(lateSearchQuery) ||
                              (rec.studentName && rec.studentName.toLowerCase().includes(lateSearchQuery.toLowerCase())) ||
                              (rec.className && rec.className.includes(lateSearchQuery)) ||
                              (rec.date && rec.date.includes(lateSearchQuery));
                            return matchMonth && matchQuery;
                          });

                          if (filtered.length === 0) {
                            return (
                              <tr>
                                <td colSpan={7} className="py-10 text-center text-slate-400 italic">
                                  ไม่พบประวัติมาสายตรงตามเงื่อนไขที่กรองไว้ (ลองเปลี่ยนเดือนหรือคำค้นหา)
                                </td>
                              </tr>
                            );
                          }

                          const displayed = filtered.slice(0, lateRecordLimit);

                          return (
                            <>
                              {displayed.map((rec: any, index: number) => {
                                const isCurrentMonth = rec.month === currentMonthName;
                                return (
                                  <tr
                                    key={index}
                                    className={`transition ${
                                      isCurrentMonth ? "bg-blue-50/20 hover:bg-blue-50/50" : "hover:bg-slate-50/70"
                                    }`}
                                  >
                                    <td className="py-2 px-3 text-center font-mono text-slate-400 font-medium">
                                      {index + 1}
                                    </td>
                                    <td className="py-2 px-3 font-medium text-slate-800">
                                      <div className="flex items-center gap-1.5">
                                        <span>{rec.date}</span>
                                        {isCurrentMonth && (
                                          <span className="text-[9px] px-1.5 py-0.2 bg-blue-100 text-blue-800 rounded font-bold">
                                            ล่าสุด
                                          </span>
                                        )}
                                      </div>
                                    </td>
                                    <td className="py-2 px-3 text-center font-mono font-bold text-[#2563eb]">
                                      {rec.time}
                                    </td>
                                    <td className="py-2 px-3 font-mono text-slate-500 font-medium">
                                      {rec.studentId}
                                    </td>
                                    <td className="py-2 px-3 font-semibold text-slate-800">
                                      {rec.studentName}
                                    </td>
                                    <td className="py-2 px-3 text-center font-mono text-slate-700">
                                      <span className="px-1.5 py-0.5 bg-slate-100 rounded text-[10px] font-bold">
                                        ม.{rec.className}
                                      </span>
                                    </td>
                                    <td className="py-2 px-3 text-center">
                                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${
                                        isCurrentMonth
                                          ? "bg-blue-50 text-blue-700 border-blue-200"
                                          : "bg-amber-50 text-amber-700 border-amber-200"
                                      }`}>
                                        <span>มาสาย</span>
                                        <span className="text-[9px] font-normal text-slate-500">({rec.month || "-"})</span>
                                      </span>
                                    </td>
                                  </tr>
                                );
                              })}

                              {filtered.length > lateRecordLimit && (
                                <tr>
                                  <td colSpan={7} className="py-3 px-4 bg-slate-50 border-t border-slate-200">
                                    <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
                                      <span className="text-slate-500">
                                        กำลังแสดง <strong className="text-slate-800">{displayed.length}</strong> จากทั้งหมด <strong className="text-slate-800">{filtered.length.toLocaleString()}</strong> รายการ (เรียงจากล่าสุดก่อน)
                                      </span>
                                      <div className="flex items-center gap-2">
                                        <button
                                          onClick={() => setLateRecordLimit((prev) => prev + 100)}
                                          className="px-3 py-1 bg-white hover:bg-slate-100 text-slate-700 rounded border border-slate-200 font-semibold text-[11px] shadow-2xs transition cursor-pointer"
                                        >
                                          + แสดงเพิ่มอีก 100 รายการ
                                        </button>
                                        <button
                                          onClick={() => setLateRecordLimit(filtered.length)}
                                          className="px-3 py-1 bg-slate-800 hover:bg-slate-900 text-white rounded font-semibold text-[11px] shadow-2xs transition cursor-pointer"
                                        >
                                          แสดงทั้งหมด ({filtered.length.toLocaleString()})
                                        </button>
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </>
                          );
                        })()}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>
            );
            })()
          )}

        </main>
      </div>

      {/* 4. Student Details Modal Overlay */}
      <AnimatePresence>
        {selectedStudent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-900/60 backdrop-blur-xs overflow-y-auto print-modal-overlay">
            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 10 }}
              className="bg-white rounded-lg shadow-lg border border-[#e5e7eb] max-w-2xl w-full max-h-[95vh] flex flex-col overflow-hidden print-modal-container"
            >
              
              {/* Modal Header */}
              <div className="p-3 bg-[#1e293b] text-white flex items-center justify-between border-b border-slate-900 shrink-0">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-white/10 rounded">
                    <UserCheck className="w-4 h-4 text-blue-400" />
                  </div>
                  <div>
                    <span className="text-slate-400 text-[9px] font-light block leading-none">ประวัติพฤติกรรมและการตัดคะแนนความประพฤติ</span>
                    <h2 className="text-xs md:text-sm font-bold font-display mt-1">
                      {selectedStudent.prefix}{selectedStudent.firstName} {selectedStudent.lastName}
                    </h2>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 no-print">
                  <button
                    onClick={() => window.print()}
                    className="px-2.5 py-1 bg-[#2563eb] hover:bg-blue-600 text-white rounded text-[10px] font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-sm"
                    id="print-report-btn"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>พิมพ์รายงาน (PDF)</span>
                  </button>

                  <button
                    onClick={() => setSelectedStudent(null)}
                    className="p-1 hover:bg-white/10 transition rounded text-slate-400 hover:text-white cursor-pointer"
                    id="close-modal-btn"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Modal Body Scroll */}
              <div className="p-4 overflow-y-auto space-y-4">
                
                {/* Print-Only Formal School Header */}
                <div className="hidden print:block border-b-2 border-slate-800 pb-3 mb-4 text-center">
                  <div className="flex justify-center items-center gap-2 mb-2">
                    <GraduationCap className="w-8 h-8 text-slate-800" />
                    <div>
                      <h1 className="text-base font-extrabold text-slate-900 font-display">โรงเรียนพรหมพิรามวิทยา</h1>
                      <p className="text-[10px] text-slate-500 font-medium">สังกัดสำนักงานเขตพื้นที่การศึกษามัธยมศึกษาพิษณุโลก อุตรดิตถ์</p>
                    </div>
                  </div>
                  <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider mt-1.5">รายงานความประพฤติและวินัยนักเรียนรายบุคคล</h2>
                  <p className="text-[10px] text-slate-500 mt-0.5">สำหรับการประชุมผู้ปกครองและปรับพฤติกรรมเชิงบวก ภาคเรียนที่ {bangkokNow.semester} ปีการศึกษา {bangkokNow.academicYear}</p>
                  
                  <div className="grid grid-cols-2 gap-4 mt-3 text-left border border-slate-200 p-2.5 rounded text-[11px] bg-slate-50/50">
                    <div>
                      <p className="py-0.5"><span className="font-semibold text-slate-700">ชื่อ-นามสกุล:</span> {selectedStudent.prefix}{selectedStudent.firstName} {selectedStudent.lastName}</p>
                      <p className="py-0.5"><span className="font-semibold text-slate-700">เลขประจำตัวนักเรียน:</span> {selectedStudent.id}</p>
                    </div>
                    <div>
                      <p className="py-0.5"><span className="font-semibold text-slate-700">ระดับชั้น:</span> มัธยมศึกษาปีที่ {selectedGrade}/{selectedRoom}</p>
                      <p className="py-0.5"><span className="font-semibold text-slate-700">เลขที่:</span> {selectedStudent.no}</p>
                    </div>
                  </div>
                </div>

                {/* Score Summary Metrics & Gauge */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                  
                  {/* Radial Score Gauge */}
                  <div className="md:col-span-5 flex flex-col items-center justify-center bg-slate-50 p-4 rounded border border-slate-100 shrink-0">
                    <span className="text-[10px] text-[#6b7280] font-semibold uppercase tracking-wider mb-2 block text-center">คะแนนสะสมความประพฤติ</span>
                    <div className="relative flex items-center justify-center w-28 h-28">
                      <svg className="w-full h-full transform -rotate-90">
                        <circle
                          cx="56"
                          cy="56"
                          r="44"
                          stroke="#e2e8f0"
                          strokeWidth="8"
                          fill="transparent"
                        />
                        <circle
                          cx="56"
                          cy="56"
                          r="44"
                          stroke={selectedStudent.remainingScore > 40 ? "#ef4444" : selectedStudent.remainingScore >= 20 ? "#f59e0b" : "#10b981"}
                          strokeWidth="8"
                          fill="transparent"
                          strokeDasharray={2 * Math.PI * 44}
                          strokeDashoffset={2 * Math.PI * 44 * (1 - Math.max(0, Math.min(100, selectedStudent.remainingScore)) / 100)}
                          strokeLinecap="round"
                        />
                      </svg>
                      <div className="absolute flex flex-col items-center justify-center">
                        <span className="text-2xl font-extrabold font-display leading-none text-slate-800">{selectedStudent.remainingScore}</span>
                        <span className="text-[9px] text-[#6b7280] font-light mt-0.5">คะแนนสะสม</span>
                      </div>
                    </div>
                  </div>

                  {/* Ledger summary list details */}
                  <div className="md:col-span-7 space-y-2">
                    <h3 className="text-xs font-bold text-slate-700 font-display">สรุปประวัติรายงานคำนวณคะแนน</h3>
                    
                    <div className="space-y-1.5 text-[11px]">
                      <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                        <span className="text-slate-400 font-light">คะแนนเริ่มต้น</span>
                        <span className="font-bold font-mono text-slate-700">0 คะแนน</span>
                      </div>
                      
                      <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                        <span className="text-slate-400 font-light flex items-center gap-1"><Shirt className="w-3 h-3 text-indigo-500" /> เครื่องแต่งกาย</span>
                        <span className="font-bold font-mono text-indigo-600">+{selectedStudent.dressCodeDeducted} คะแนน</span>
                      </div>

                      <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                        <span className="text-slate-400 font-light flex items-center gap-1"><Clock className="w-3 h-3 text-amber-500" /> มาโรงเรียนสาย</span>
                        <span className="font-bold font-mono text-amber-600">+{selectedStudent.tardinessDeducted} คะแนน</span>
                      </div>

                      <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                        <span className="text-slate-400 font-light flex items-center gap-1"><AlertTriangle className="w-3 h-3 text-red-500" /> วินัยอื่นๆ</span>
                        <span className="font-bold font-mono text-red-500">+{selectedStudent.behaviorDeducted} คะแนน</span>
                      </div>

                      <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                        <span className="text-slate-400 font-light flex items-center gap-1"><UserCheck className="w-3 h-3 text-emerald-500" /> คะแนนได้รับการแก้ไข</span>
                        <span className="font-bold font-mono text-emerald-600">-{selectedStudent.restoredPoints} คะแนน</span>
                      </div>
                      
                      <div className="flex items-center justify-between pt-1 text-xs font-bold text-slate-800">
                        <span className="font-display">คะแนนสะสมสุทธิ</span>
                        <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${getScoreBadge(selectedStudent.remainingScore).bg}`}>
                          {selectedStudent.remainingScore} คะแนน
                        </span>
                      </div>
                    </div>
                  </div>

                </div>

                {/* Monthly Tardiness Line Sparkline */}
                {Object.keys(selectedStudent.monthlyTardiness).length > 0 && (
                  <div className="bg-slate-50 p-3 rounded border border-slate-100">
                    <h3 className="text-xs font-bold text-slate-700 font-display mb-2">สรุปประวัติการมาเรียนสายประจำปีการศึกษา {bangkokNow.academicYear} ของนักเรียน</h3>
                    <div className="h-28">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={Object.entries(selectedStudent.monthlyTardiness).map(([m, c]) => ({ Month: m, ครั้ง: c }))}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                          <XAxis dataKey="Month" tick={{ fontSize: 8, fill: "#94a3b8" }} />
                          <YAxis tick={{ fontSize: 8, fill: "#94a3b8" }} allowDecimals={false} />
                          <Tooltip />
                          <Line type="monotone" dataKey="ครั้ง" stroke="#f59e0b" strokeWidth={1.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                {/* Detailed Infractions Ledger */}
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-slate-700 font-display">ประวัติรายการกระทำความผิดที่มีในตารางบันทึก</h3>
                  {selectedStudent.infractions.length > 0 ? (
                    <div className="bg-white rounded border border-[#e5e7eb] overflow-hidden">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#f8fafc] text-slate-500 font-semibold border-b border-[#e5e7eb] text-[10px] uppercase tracking-wider">
                            <th className="py-1.5 px-3 text-center">รหัสหมวดความผิด</th>
                            <th className="py-1.5 px-3">ความประพฤติที่พบข้อบกพร่อง</th>
                            <th className="py-1.5 px-3 text-center">ระดับสถานะ</th>
                            <th className="py-1.5 px-3 text-center">คะแนนหัก</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {selectedStudent.infractions.map((infra, iIdx) => (
                            <tr key={iIdx} className="hover:bg-slate-50/20">
                              <td className="py-1.5 px-3 text-center font-mono font-bold text-slate-600">{infra.code}</td>
                              <td className="py-1.5 px-3 font-light text-slate-700">{infra.description}</td>
                              <td className="py-1.5 px-3 text-center">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                                  infra.category === "สถานเบา"
                                    ? "bg-amber-50 text-amber-700"
                                    : infra.category === "สถานกลาง"
                                    ? "bg-orange-50 text-orange-700"
                                    : "bg-red-50 text-red-700"
                                }`}>
                                  {infra.category}
                                </span>
                              </td>
                              <td className="py-1.5 px-3 text-center font-mono font-bold text-rose-500">+{infra.points}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="p-4 text-center text-slate-400 bg-slate-50 rounded border border-slate-100">
                      <CheckCircle className="w-8 h-8 text-emerald-500/70 mx-auto mb-1" />
                      <p className="text-[11px] font-semibold text-slate-700">ไม่มีการบันทึกข้อบกพร่องวินัยอื่นๆ เพิ่มเติมในภาคเรียนนี้</p>
                      <p className="text-[9px] text-slate-400 font-light mt-0.5">พฤติกรรมทางวินัยสอดคล้องตามกฎข้อบังคับของโรงเรียน</p>
                    </div>
                  )}
                </div>

                {/* Notes box */}
                {selectedStudent.note && (
                  <div className="p-3 bg-amber-50/50 border border-amber-100 rounded">
                    <span className="text-[10px] font-bold text-amber-700 font-display block mb-0.5">หมายเหตุ / ความเห็นเพิ่มเติมจากตารางครูประจำชั้น</span>
                    <p className="text-[10px] font-light text-slate-600 italic leading-relaxed">{selectedStudent.note}</p>
                  </div>
                )}

                {/* Print-Only Signature Section */}
                <div className="hidden print:grid grid-cols-2 gap-8 pt-8 mt-6 border-t border-dashed border-slate-300">
                  <div className="text-center space-y-12">
                    <p className="text-[11px] text-slate-600 font-medium leading-relaxed">
                      ลงชื่อ............................................................<br/>
                      <span className="text-[10px] text-slate-500 font-light block mt-1">(ครูประจำชั้น / ครูที่ปรึกษา)</span>
                    </p>
                    <p className="text-[10px] text-slate-400">วันที่ ........ / ................ / ................</p>
                  </div>
                  <div className="text-center space-y-12">
                    <p className="text-[11px] text-slate-600 font-medium leading-relaxed">
                      ลงชื่อ............................................................<br/>
                      <span className="text-[10px] text-slate-500 font-light block mt-1">(ผู้ปกครองของนักเรียน)</span>
                    </p>
                    <p className="text-[10px] text-slate-400">วันที่ ........ / ................ / ................</p>
                  </div>
                </div>

              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 5. Print-Only Classroom Summary Report */}
      <div className="hidden print:block print-classroom-container">
        <div className="p-8 space-y-6 text-black bg-white">
          
          {/* Header section with school name */}
          <div className="border-b-2 border-slate-800 pb-4 text-center">
            <div className="flex justify-center items-center gap-3 mb-2">
              <GraduationCap className="w-10 h-10 text-slate-800 shrink-0" />
              <div>
                <h1 className="text-lg font-black text-slate-900 font-display">โรงเรียนพรหมพิรามวิทยา</h1>
                <p className="text-[11px] text-slate-500 font-medium tracking-wide">สังกัดสำนักงานเขตพื้นที่การศึกษามัธยมศึกษาพิษณุโลก อุตรดิตถ์</p>
              </div>
            </div>
            <h2 className="text-sm font-extrabold text-slate-800 uppercase tracking-wider mt-2">รายงานสรุปผลคะแนนความประพฤติและวินัยนักเรียนประจำห้องเรียน</h2>
            <p className="text-xs text-slate-600 mt-1">มัธยมศึกษาปีที่ {selectedGrade}/{selectedRoom} &bull; ภาคเรียนที่ {bangkokNow.semester} ปีการศึกษา {bangkokNow.academicYear}</p>
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-2 gap-4 text-xs border border-slate-300 p-3 rounded-md bg-slate-50/50">
            <div className="space-y-1">
              <p><span className="font-bold text-slate-700">ระดับชั้น:</span> มัธยมศึกษาปีที่ {selectedGrade}/{selectedRoom}</p>
              <p><span className="font-bold text-slate-700">ครูที่ปรึกษาประจำห้องเรียน:</span> {currentClassRoom?.advisors?.join(" และ ") || "ไม่มีข้อมูล"}</p>
            </div>
            <div className="space-y-1 text-right">
              <p><span className="font-bold text-slate-700">วันที่พิมพ์รายงาน:</span> {bangkokNow.thaiDateLong}</p>
              <p><span className="font-bold text-slate-700">จำนวนนักเรียนในรายการ:</span> {totalFilteredCount} คน</p>
            </div>
          </div>

          {/* Average metrics section */}
          <div>
            <h3 className="text-xs font-bold text-slate-800 mb-2 uppercase tracking-wide">1. สรุปคะแนนเฉลี่ยความประพฤติประจำห้องเรียน</h3>
            <div className="grid grid-cols-5 gap-2 text-center text-[11px]">
              <div className="border border-slate-300 p-2 rounded bg-indigo-50/10">
                <span className="text-slate-500 font-medium block text-[9px] mb-0.5">แต่งกายเฉลี่ย (+)</span>
                <span className="font-bold text-indigo-700">+{avgDressCode.toFixed(2)}</span>
              </div>
              <div className="border border-slate-300 p-2 rounded bg-amber-50/10">
                <span className="text-slate-500 font-medium block text-[9px] mb-0.5">มาสายเฉลี่ย (+)</span>
                <span className="font-bold text-amber-700">+{avgTardiness.toFixed(2)}</span>
              </div>
              <div className="border border-slate-300 p-2 rounded bg-red-50/10">
                <span className="text-slate-500 font-medium block text-[9px] mb-0.5">วินัยอื่นๆ เฉลี่ย (+)</span>
                <span className="font-bold text-red-600">+{avgBehavior.toFixed(2)}</span>
              </div>
              <div className="border border-slate-300 p-2 rounded bg-emerald-50/10">
                <span className="text-slate-500 font-medium block text-[9px] mb-0.5">คะแนนแก้ไขเฉลี่ย (-)</span>
                <span className="font-bold text-emerald-700">-{avgRestored.toFixed(2)}</span>
              </div>
              <div className="border border-slate-300 p-2 rounded bg-slate-100/30">
                <span className="text-slate-500 font-medium block text-[9px] mb-0.5">สุทธิสะสมเฉลี่ย</span>
                <span className="font-bold text-slate-900">{avgRemaining.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Student list section */}
          <div>
            <h3 className="text-xs font-bold text-slate-800 mb-2 uppercase tracking-wide">2. ตารางคะแนนความประพฤติรายบุคคลประจำห้องเรียน</h3>
            <table className="w-full text-left border-collapse border border-slate-300 text-[10px]">
              <thead>
                <tr className="bg-slate-100 text-slate-700 border-b border-slate-300 font-bold">
                  <th className="py-2 px-2 text-center border-r border-slate-300">เลขที่</th>
                  <th className="py-2 px-2 border-r border-slate-300">เลขประจำตัว</th>
                  <th className="py-2 px-2 border-r border-slate-300">ชื่อ - สกุล</th>
                  <th className="py-2 px-2 text-center border-r border-slate-300">แต่งกาย (+)</th>
                  <th className="py-2 px-2 text-center border-r border-slate-300">มาสาย (+)</th>
                  <th className="py-2 px-2 text-center border-r border-slate-300">วินัยอื่น (+)</th>
                  <th className="py-2 px-2 text-center border-r border-slate-300">แก้ไข (-)</th>
                  <th className="py-2 px-2 text-center border-r border-slate-300">คะแนนสุทธิ</th>
                  <th className="py-2 px-2 text-center">สถานะความประพฤติ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredStudents.map((s, idx) => {
                  const sBadge = getScoreBadge(s.remainingScore);
                  return (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="py-1.5 px-2 text-center border-r border-slate-300 font-bold font-mono">{s.no}</td>
                      <td className="py-1.5 px-2 border-r border-slate-300 font-mono">{s.id}</td>
                      <td className="py-1.5 px-2 border-r border-slate-300 font-semibold">{s.prefix}{s.firstName} {s.lastName}</td>
                      <td className="py-1.5 px-2 text-center border-r border-slate-300 font-mono">+{s.dressCodeDeducted}</td>
                      <td className="py-1.5 px-2 text-center border-r border-slate-300 font-mono">+{s.tardinessDeducted}</td>
                      <td className="py-1.5 px-2 text-center border-r border-slate-300 font-mono">+{s.behaviorDeducted}</td>
                      <td className="py-1.5 px-2 text-center border-r border-slate-300 font-mono">-{s.restoredPoints}</td>
                      <td className="py-1.5 px-2 text-center border-r border-slate-300 font-mono font-bold">{s.remainingScore}</td>
                      <td className="py-1.5 px-2 text-center font-bold">
                        <span className="text-[10px]">{sBadge.label}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 font-bold border-t border-slate-300 text-slate-800">
                  <td className="py-2 px-2 text-center border-r border-slate-300" colSpan={2}>เฉลี่ยสะสมในห้อง</td>
                  <td className="py-2 px-2 border-r border-slate-300 text-slate-500 font-normal">จำนวน {totalFilteredCount} คน</td>
                  <td className="py-2 px-2 text-center border-r border-slate-300 font-mono">+{avgDressCode.toFixed(2)}</td>
                  <td className="py-2 px-2 text-center border-r border-slate-300 font-mono">+{avgTardiness.toFixed(2)}</td>
                  <td className="py-2 px-2 text-center border-r border-slate-300 font-mono">+{avgBehavior.toFixed(2)}</td>
                  <td className="py-2 px-2 text-center border-r border-slate-300 font-mono">-{avgRestored.toFixed(2)}</td>
                  <td className="py-2 px-2 text-center border-r border-slate-300 font-mono">{avgRemaining.toFixed(2)}</td>
                  <td className="py-2 px-2 text-center text-[9px] text-slate-500 font-light">
                    {avgRemaining <= 5 ? "ดีเยี่ยม / ปฏิบัติดี" : avgRemaining <= 20 ? "ปกติ" : "ควรเฝ้าระวัง"}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Behavior insights block */}
          <div className="border border-slate-300 p-3 rounded bg-slate-50/50 text-[11px] space-y-1.5">
            <h4 className="font-bold text-slate-800 uppercase tracking-wider block">3. บทวิเคราะห์ทางสถิติและการมาสายสะสม</h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-slate-600"><span className="font-semibold text-slate-700">&bull; เดือนที่มีสถิติการมาสายสูงสุด:</span> {maxClassTardinessMonth} ({maxClassTardinessValue} ครั้ง)</p>
                <p className="text-slate-600">
                  <span className="font-semibold text-slate-700">&bull; การรักษาวินัยเทียบกับค่าเฉลี่ยระดับชั้น:</span>{" "}
                  {isBetterThanAverage 
                    ? `ดีกว่าค่าเฉลี่ยระดับชั้น (น้อยกว่าค่าเฉลี่ย ${Math.abs(diffFromAverage).toFixed(1)} ครั้ง)`
                    : `เฝ้าระวังเนื่องจากสูงกว่าค่าเฉลี่ยระดับชั้น (มากกว่าค่าเฉลี่ย ${diffFromAverage.toFixed(1)} ครั้ง)`
                  }
                </p>
              </div>
              <div>
                <span className="font-bold text-slate-700 block mb-0.5">💡 ข้อเสนอแนะเชิงจิตวิทยาด้านระเบียบวินัย:</span>
                <p className="text-slate-500 italic font-light leading-relaxed text-[10px]">
                  {avgRemaining <= 8
                    ? "วินัยและการปฏิบัติตามกฎของห้องเรียนโดยรวมอยู่ในเกณฑ์ดีเลิศ ครูประจำชั้นควรเสริมแรงเชิงบวกผ่านการชมเชย"
                    : "มีแนวโน้มการมาสายหรือการสะสมคะแนนพฤติกรรมในบางรายบุคคลที่ต้องดูแลเป็นพิเศษ ครูประจำชั้นร่วมกับฝ่ายปกครองควรเข้าทำการติดตามรายสัปดาห์ด้วยวิธีจิตวิทยาเชิงบวก"
                  }
                </p>
              </div>
            </div>
          </div>

          {/* Signatures block */}
          <div className="grid grid-cols-2 gap-8 pt-8 border-t border-dashed border-slate-300">
            <div className="text-center space-y-12">
              <p className="text-[11px] text-slate-700 font-medium leading-relaxed">
                ลงชื่อ............................................................<br/>
                <span className="text-[10px] text-slate-500 font-light block mt-1">(ครูประจำชั้น / ครูที่ปรึกษา ม.{selectedGrade}/{selectedRoom})</span>
              </p>
              <p className="text-[10px] text-slate-400">วันที่ ........ / ................ / ................</p>
            </div>
            <div className="text-center space-y-12">
              <p className="text-[11px] text-slate-700 font-medium leading-relaxed">
                ลงชื่อ............................................................<br/>
                <span className="text-[10px] text-slate-500 font-light block mt-1">(หัวหน้างานระดับชั้นมัธยมศึกษาปีที่ {selectedGrade})</span>
              </p>
              <p className="text-[10px] text-slate-400">วันที่ ........ / ................ / ................</p>
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}
