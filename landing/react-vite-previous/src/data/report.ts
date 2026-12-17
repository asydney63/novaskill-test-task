/**
 * Типизированный модуль данных. Все исходные цифры взяты из задания №1
 * (июнь–август 2026, данные условные). Производные значения считаются функциями ниже.
 */

export type PeriodId = "jun" | "jul" | "aug";
export type FunnelId = "warm" | "hot";
export type ShiftStatus = "deficit" | "balance" | "reserve";

export interface Period {
  readonly id: PeriodId;
  readonly name: string;
  readonly namePrep: string; // предложный падеж: «в июне»
  readonly nameDat: string; // дательный: «к июню»
  /** Новые тёплые контакты в день */
  readonly warm: number;
  /** Горячие заявки в день */
  readonly hot: number;
}

export const PERIODS: readonly Period[] = [
  { id: "jun", name: "Июнь", namePrep: "июне", nameDat: "июню", warm: 92, hot: 9 },
  { id: "jul", name: "Июль", namePrep: "июле", nameDat: "июлю", warm: 127, hot: 14 },
  { id: "aug", name: "Август", namePrep: "августе", nameDat: "августу", warm: 176, hot: 18 },
];

export const PERIOD_IDS: readonly PeriodId[] = PERIODS.map((p) => p.id);

export function getPeriod(id: PeriodId): Period {
  const p = PERIODS.find((x) => x.id === id);
  if (!p) throw new Error(`Unknown period: ${id}`);
  return p;
}

/** Пики живых запусков и распределение потока по времени суток */
export const FLOW = {
  launchAvgContacts: 420,
  launchPeakContacts: 690,
  peakHotLeads: 86,
  launchPeakDays: 2,
  eveningShare: 64, // % контактов с 18:30 до 22:30
  eveningFrom: "18:30",
  eveningTo: "22:30",
  daysPerWeek: 7,
} as const;

/** Текущая аутсорсинговая команда */
export const OUTSOURCE = {
  staffManagers: 12,
  avgManagersPerShift: 9.2,
  callsPerManager: 96,
  messagesPerManager: 118,
  phoneMinutes: 128,
  activityHours: 6.2,
} as const;

/** Скорость обработки */
export const SPEED = {
  medianFirstTouch: "8 ч 40 мин",
  within15min: 6,
  within3hours: 34,
  autoReplyOnly: 65,
} as const;

export interface FunnelStage {
  readonly label: string;
  readonly value: number;
}

export interface Funnel {
  readonly id: FunnelId;
  readonly switchLabel: string;
  readonly title: string;
  readonly perDayNoun: string;
  readonly stages: readonly FunnelStage[];
}

const STAGE_LABELS = ["Всего", "Начали диалог", "Оформили заказ или внесли деньги", "Полностью оплатили за 14 дней"] as const;

export const FUNNELS: Record<FunnelId, Funnel> = {
  warm: {
    id: "warm",
    switchLabel: "Тёплые контакты",
    title: "Из 100 тёплых контактов",
    perDayNoun: "тёплых контактов",
    stages: [100, 64, 18, 7].map((value, i) => ({ label: STAGE_LABELS[i] ?? "", value })),
  },
  hot: {
    id: "hot",
    switchLabel: "Горячие заявки",
    title: "Из 100 горячих заявок",
    perDayNoun: "горячих заявок",
    stages: [100, 82, 61, 43].map((value, i) => ({ label: STAGE_LABELS[i] ?? "", value })),
  },
};

/** Допущения для расчёта штата (из задания) */
export const STAFFING = {
  usefulHoursNeeded: 48,
  usefulHoursPerShift: 7,
  shiftsPerEmployeeWeek: 6,
  daysPerWeek: 7,
  fiveDayWeek: 5,
} as const;

export const SHIFT_RANGE = { min: 3, max: 14, step: 0.1 } as const;

/* ---------- Расчёты ---------- */

export const round1 = (n: number): number => Math.round(n * 10) / 10;

export interface StaffingCalc {
  readonly perShiftRaw: number;
  readonly perShift: number;
  readonly base6Raw: number;
  readonly base6: number;
  readonly base52Raw: number;
  readonly base52: number;
  readonly reserveLow: number;
  readonly reserveHigh: number;
  readonly recommended: readonly [number, number];
}

export function calcStaffing(): StaffingCalc {
  const perShiftRaw = STAFFING.usefulHoursNeeded / STAFFING.usefulHoursPerShift; // 6,857
  const perShift = Math.ceil(perShiftRaw); // 7
  const base6Raw = (perShift * STAFFING.daysPerWeek) / STAFFING.shiftsPerEmployeeWeek; // 8,167
  const base6 = Math.ceil(base6Raw); // 9
  const base52Raw = (perShift * STAFFING.daysPerWeek) / STAFFING.fiveDayWeek; // 9,8
  const base52 = Math.ceil(base52Raw); // 10
  return {
    perShiftRaw,
    perShift,
    base6Raw,
    base6,
    base52Raw,
    base52,
    reserveLow: base6 * 1.15,
    reserveHigh: base6 * 1.2,
    recommended: [11, 12],
  };
}

export interface ScenarioResult {
  readonly managers: number;
  readonly capacityHours: number;
  readonly loadPerPerson: number;
  readonly coveragePct: number;
  readonly staff6: number;
  readonly status: ShiftStatus;
}

/** Порог «баланс → резерв»: от 8 в смене запас ≥ 8 ч (≈ +17 %) */
export const RESERVE_FROM = 8;

export function calcScenario(managers: number): ScenarioResult {
  const capacityHours = managers * STAFFING.usefulHoursPerShift;
  const need = STAFFING.usefulHoursNeeded;
  const perShiftNeed = need / STAFFING.usefulHoursPerShift; // 6,857
  let status: ShiftStatus;
  if (managers < perShiftNeed - 1e-9) status = "deficit";
  else if (managers < RESERVE_FROM) status = "balance";
  else status = "reserve";
  return {
    managers,
    capacityHours,
    loadPerPerson: need / managers,
    coveragePct: (capacityHours / need) * 100,
    staff6: Math.ceil((managers * STAFFING.daysPerWeek) / STAFFING.shiftsPerEmployeeWeek - 1e-9),
    status,
  };
}

export const STATUS_LABEL: Record<ShiftStatus, string> = {
  deficit: "Дефицит",
  balance: "Баланс",
  reserve: "Резерв",
};

/** Зафиксированная активность аутсорса в день, ч */
export const outsourceActivityHours = (): number => OUTSOURCE.avgManagersPerShift * OUTSOURCE.activityHours;

export function pctChange(cur: number, prev: number): number {
  return (cur / prev - 1) * 100;
}

/** Полных оплат в день по воронке для выбранного периода */
export function paidPerDay(period: Period, funnel: FunnelId): number {
  const last = FUNNELS[funnel].stages[FUNNELS[funnel].stages.length - 1]?.value ?? 0;
  const base = funnel === "warm" ? period.warm : period.hot;
  return (base * last) / 100;
}

/* ---------- Форматирование ---------- */

export function fmt(n: number, digits = 0): string {
  return n.toLocaleString("ru-RU", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
