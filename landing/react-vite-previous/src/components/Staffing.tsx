import { Card, CardTitle, Section } from "./ui";
import {
  OUTSOURCE,
  SHIFT_RANGE,
  STAFFING,
  STATUS_LABEL,
  calcScenario,
  calcStaffing,
  fmt,
  type ShiftStatus,
} from "../data/report";

interface Props {
  readonly shift: number;
  readonly onShift: (n: number) => void;
}

const STATUS_STYLE: Record<ShiftStatus, string> = {
  deficit: "bg-deficit-soft text-deficit",
  balance: "bg-balance-soft text-balance",
  reserve: "bg-reserve-soft text-reserve",
};
const STATUS_ICON: Record<ShiftStatus, string> = { deficit: "▼", balance: "●", reserve: "▲" };

const PRESETS: ReadonlyArray<{ readonly v: number; readonly label: string }> = [
  { v: 5, label: "5" },
  { v: 6, label: "6" },
  { v: 7, label: "7" },
  { v: 9.2, label: "9,2 — сейчас у аутсорса" },
  { v: 12, label: "12" },
];

export function Staffing({ shift, onShift }: Props) {
  const s = calcStaffing();
  const r = calcScenario(shift);
  const need = STAFFING.usefulHoursNeeded;

  let note: string;
  if (r.status === "deficit") {
    note = `Мощности не хватает: на человека приходится ${fmt(r.loadPerPerson, 1)} ч при норме ${STAFFING.usefulHoursPerShift} ч. Не хватает ${fmt(need - r.capacityHours, 1)} ч в день — очередь и задержки ответа будут расти.`;
  } else if (r.status === "balance") {
    note = `Мощность покрывает потребность ${need} ч, нагрузка ${fmt(r.loadPerPerson, 1)} ч на человека. Запаса почти нет: отпуск, болезнь или пик запуска сразу создадут дефицит.`;
  } else {
    note = `Запас мощности ${fmt(r.capacityHours - need, 1)} ч в день (${fmt(r.coveragePct - 100)} %). Его можно направить на вечерний пик 18:30–22:30 и подмены.`;
  }
  if (Math.abs(shift - OUTSOURCE.avgManagersPerShift) < 0.05) {
    note += ` Сейчас у аутсорса в среднем 9,2 менеджера в смене и ≈57 ч зафиксированной активности в день — по часам это резерв, но медиана первого касания 8 ч 40 мин. Значит, дело во времени смен и процессе, а не в численности.`;
  }

  const steps: ReadonlyArray<readonly [string, string]> = [
    ["Потребность в смене", `${need} ÷ ${STAFFING.usefulHoursPerShift} = ${fmt(s.perShiftRaw, 2)} → ${s.perShift} менеджеров в смене каждый день`],
    ["Базовый штат при 6 сменах в неделю", `${s.perShift} × 7 ÷ 6 = ${fmt(s.base6Raw, 2)} → ${s.base6} человек`],
    ["Базовый штат при графике 5/2", `${s.perShift} × 7 ÷ 5 = ${fmt(s.base52Raw, 1)} → ${s.base52} человек`],
    [
      "Резерв на отпуска, болезни и пики",
      `${s.base6} × 1,15…1,20 = ${fmt(s.reserveLow, 2)}…${fmt(s.reserveHigh, 1)} → 11; +1 на усиление вечернего пика и 2-дневные пики запусков → 12`,
    ],
  ];
  const summary: ReadonlyArray<readonly [string, string, boolean]> = [
    [String(s.perShift), "в смене", false],
    [String(s.base6), "база, 6 смен/нед.", false],
    [String(s.base52), "база, 5/2", false],
    [`${s.recommended[0]}–${s.recommended[1]}`, "с резервом — рекомендация", true],
  ];
  const gaugeMax = SHIFT_RANGE.max * STAFFING.usefulHoursPerShift;

  return (
    <Section id="staff" kicker="04 · Расчёт собственного штата" title="Сколько менеджеров нужно своей команде" alt>
      <Card>
        <CardTitle className="mb-3.5">Прозрачный расчёт</CardTitle>
        <p className="mb-4 text-[15px] text-muted">
          Допущения из задания: текущий поток требует около <b className="text-ink">{need} ч</b> полезной работы в день; один
          менеджер даёт около <b className="text-ink">{STAFFING.usefulHoursPerShift} ч</b> полезной работы за смену; отдел работает
          без выходных; сотрудник работает <b className="text-ink">{STAFFING.shiftsPerEmployeeWeek} смен в неделю</b>.
        </p>
        <ol className="grid gap-2.5">
          {steps.map(([t, code], i) => (
            <li key={t} className="flex items-start gap-3.5 rounded-inner bg-well/70 px-3.5 py-3.5 shadow-neu-in-sm">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink text-sm font-bold text-white">{i + 1}</span>
              <div>
                <b className="mb-1 block">{t}</b>
                <span className="text-[14px] font-semibold text-ink-2 sm:text-[15px]">{code}</span>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {summary.map(([v, l, fin]) => (
            <div key={l} className={`flex flex-col rounded-inner px-3.5 py-3.5 ${fin ? "bg-accent text-white shadow-accent" : "neu-sm"}`}>
              <strong className="num text-[28px] sm:text-[30px]">{v}</strong>
              <span className={`text-[13px] ${fin ? "text-white/90" : "text-muted"}`}>{l}</span>
            </div>
          ))}
        </div>
        <p className="mt-3.5 text-[14.5px] text-muted">
          Штат 11–12 сопоставим с 12 менеджерами подрядчика, поэтому переход — это не наращивание численности, а контроль над
          графиком, вечером и SLA.
        </p>
      </Card>

      <Card className="mt-5">
        <div id="scenario" className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
          <CardTitle>Сценарий: менеджеров в смене</CardTitle>
          <span className="text-[12.5px] text-muted">двигайте ползунок или выберите значение</span>
        </div>
        <div className="grid items-start gap-7 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <div className="flex items-baseline gap-2.5">
              <output id="shift-out" htmlFor="shift" className="num text-[46px] leading-none sm:text-[56px]">
                {fmt(shift, Number.isInteger(shift) ? 0 : 1)}
              </output>
              <span className="font-semibold text-muted">в смене</span>
            </div>
            <label htmlFor="shift" className="sr-only">
              Менеджеров в смене
            </label>
            <input
              id="shift"
              className="slider mt-3"
              type="range"
              min={SHIFT_RANGE.min}
              max={SHIFT_RANGE.max}
              step={SHIFT_RANGE.step}
              value={shift}
              aria-valuetext={`${fmt(shift, 1)} в смене, ${STATUS_LABEL[r.status]}`}
              onChange={(e) => onShift(Number(e.target.value))}
            />
            <div className="flex justify-between text-[12px] text-muted" aria-hidden="true">
              <span>{SHIFT_RANGE.min}</span>
              <span>7 — расчётная потребность</span>
              <span>{SHIFT_RANGE.max}</span>
            </div>
            <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Быстрый выбор">
              {PRESETS.map((p) => {
                const active = Math.abs(p.v - shift) < 0.05;
                return (
                  <button
                    key={p.v}
                    type="button"
                    data-shift={p.v}
                    aria-pressed={active}
                    onClick={() => onShift(p.v)}
                    className={`min-h-10 rounded-full px-3.5 py-2 text-[13.5px] font-semibold transition ${
                      active ? "bg-ink text-white shadow-neu-in-sm" : "neu-sm text-ink hover:text-accent"
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div aria-live="polite">
            <div id="status" className={`inline-flex items-center gap-2.5 rounded-full px-[18px] py-2.5 text-[20px] font-bold ${STATUS_STYLE[r.status]}`}>
              <span aria-hidden="true" className="text-[13px]">{STATUS_ICON[r.status]}</span>
              <span id="status-text">{STATUS_LABEL[r.status]}</span>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-2.5">
              {[
                ["Мощность смены", `${fmt(r.capacityHours, 1)} ч`, "sc-cap"],
                ["Нагрузка на человека", `${fmt(r.loadPerPerson, 1)} ч`, "sc-load"],
                [`Покрытие потребности ${need} ч`, `${fmt(r.coveragePct)} %`, "sc-cov"],
                ["Штат при 6 сменах/нед.", String(r.staff6), "sc-staff"],
              ].map(([dt, dd, id]) => (
                <div key={id} className="neu-in px-3.5 py-3">
                  <dt className="text-[12.5px] font-semibold text-muted">{dt}</dt>
                  <dd id={id} className="num mt-0.5 text-[22px]">
                    {dd}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="relative mb-2 mt-7 h-3.5 rounded-full bg-well shadow-neu-in-sm" aria-hidden="true">
              <i
                className={`absolute inset-y-0 left-0 rounded-full transition-[width] duration-300 ${r.status === "deficit" ? "bg-deficit" : "bg-teal"}`}
                style={{ width: `${Math.min(100, (r.capacityHours / gaugeMax) * 100)}%` }}
              />
              <b className="absolute -bottom-1.5 -top-1.5 w-0.5 bg-ink" style={{ left: `${(need / gaugeMax) * 100}%` }}>
                <span className="absolute -top-[18px] left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] font-medium text-muted">
                  {need} ч потребность
                </span>
              </b>
            </div>
            <p id="sc-note" className="mt-3.5 text-[14.5px] text-muted">
              {note}
            </p>
          </div>
        </div>
      </Card>
    </Section>
  );
}
