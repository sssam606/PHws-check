export interface Infraction {
  code: string;
  normalizedCode: string;
  points: number;
  description: string;
  category: string;
}

export interface Student {
  id: string;
  no: number;
  prefix: string;
  firstName: string;
  lastName: string;
  dressCodeDeducted: number;
  tardinessDeducted: number;
  behaviorDeducted: number;
  restoredPoints: number;
  netDeducted: number;
  remainingScore: number;
  monthlyTardiness: Record<string, number>;
  infractions: Infraction[];
  note: string;
}

export interface ClassRoom {
  className: string;
  room: string;
  advisors: string[];
  targetCount: number;
  students: Student[];
}

export interface Grade {
  gradeName: string;
  classes: Record<string, ClassRoom>;
}

export interface SummaryMetrics {
  totalStudents: number;
  perfectScoreCount: number;
  atRiskCount: number;
  severeRiskCount: number;
  totalDeductions: number;
  totalAdditions: number;
  infractionsDistribution: {
    dressCode: number;
    tardiness: number;
    behavior: number;
  };
}

export interface DashboardData {
  lastUpdated: string;
  grades: Record<string, Grade>;
  summary: SummaryMetrics;
}
