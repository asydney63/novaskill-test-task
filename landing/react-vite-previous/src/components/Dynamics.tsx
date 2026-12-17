import { DynamicsChart } from "./DynamicsChart";
import { Card, CardTitle, Section, Segmented } from "./ui";
import { FLOW, PERIODS, PERIOD_IDS, fmt, getPeriod, paidPerDay, pctChange, type PeriodId } from "../data/report";

interface Props {
  readonly period: PeriodId;
  readonly onPeriod: (p: PeriodId) => void;
}

export function Dynamics({ period, onPeriod }: Props) {
  const i = PERIOD_IDS.indexOf(period);
  const p = getPeriod(period);
  const prevId = i > 0 ? PERIOD_IDS[i - 1] : undefined;
  const prev = prevId ? getPeriod(prevId) : undefined;
  const jun = getPeriod("jun");
  const delta = (cur: number, before: number | undefined) =>
    before === undefined || !prev
      ? "базовый месяц наблюдения"
      : `${cur >= before ? "+" : ""}${fmt(pctChange(cur, before))} % к ${prev.nameDat}`;

  const kpis = [
    { id: "kpi-warm", label: "Новые тёплые контакты в день", value: fmt(p.warm), delta: delta(p.warm, prev?.warm), up: !!prev },
    { id: "kpi-hot", label: "Горячие заявки в день", value: fmt(p.hot), delta: delta(p.hot, prev?.hot), up: !!prev },
    {
      id: "kpi-ratio",
      label: "Тёплых контактов на 1 горячую заявку",
      value: fmt(p.warm / p.hot, 1),
      delta: `с июня поток вырос: ×${fmt(p.warm / jun.warm, 1)} тёплых, ×${fmt(p.hot / jun.hot, 1)} горячих`,
      up: false,
      deltaId: "kpi-ratio-d",
    },
    {
      id: "kpi-paid",
      label: "Полностью оплатят за 14 дней, в день",
      tag: "расчёт по воронке",
      value: fmt(paidPerDay(p, "warm"), 1),
      delta: `${fmt(p.warm)} × 7 %`,
      up: false,
      deltaId: "kpi-paid-d",
      calc: true,
    },
  ];

  return (
    <Section
      id="dynamics"
      kicker="01 · Поток обращений"
      title="Поток растёт каждый месяц"
      action={
        <Segmented
          label="Период"
          dataAttr="period"
          value={period}
          onChange={onPeriod}
          options={PERIODS.map((x) => ({ id: x.id, label: x.name }))}
        />
      }
    >
      <div className="mb-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4" aria-live="polite">
        {kpis.map((k) => (
          <article
            key={k.id}
            className={`flex flex-col gap-1.5 rounded-card p-4 sm:p-5 ${k.calc ? "neu-in" : "neu"}`}
          >
            <span className="text-[12.5px] font-semibold text-muted sm:min-h-10 sm:text-[13.5px]">
              {k.label}
              {k.tag && <em className="block text-[11.5px] font-bold not-italic text-teal">{k.tag}</em>}
            </span>
            <strong id={k.id} className="num text-[32px] leading-none sm:text-[40px]">
              {k.value}
            </strong>
            <span id={k.deltaId ?? `${k.id}-d`} className={`text-[13px] font-semibold ${k.up ? "text-accent" : "text-teal"}`}>
              {k.delta}
            </span>
          </article>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <Card>
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3">
            <CardTitle>Динамика по месяцам</CardTitle>
            <span className="text-[12.5px] text-muted">нажмите на столбец, чтобы выбрать месяц</span>
          </div>
          <DynamicsChart selected={period} onSelect={onPeriod} />
          <div className="mt-2 flex flex-wrap justify-center gap-5 text-[13px] text-muted">
            <span className="flex items-center gap-2"><i className="h-3 w-3 rounded-full bg-ink" />Тёплые контакты в день (столбцы)</span>
            <span className="flex items-center gap-2"><i className="h-3 w-3 rounded-full bg-accent" />Горячие заявки в день (линия)</span>
          </div>
        </Card>
        <div className="rounded-card bg-night p-5 text-night-text shadow-neu sm:p-6">
          <CardTitle className="mb-3.5">Пики живых запусков</CardTitle>
          <ul className="grid grid-cols-2 gap-3">
            {[
              [fmt(FLOW.launchAvgContacts), "новых контактов в среднем в день живого запуска"],
              [fmt(FLOW.launchPeakContacts), "максимальный пик новых контактов за день"],
              [String(FLOW.peakHotLeads), "пиковое количество горячих заявок за день"],
              [`${FLOW.launchPeakDays} дня`, "обычно длится пиковая нагрузка запуска"],
            ].map(([v, l]) => (
              <li key={l} className="rounded-inner bg-white/[0.06] p-3.5">
                <strong className="num block text-[28px] text-accent-bright">{v}</strong>
                <span className="mt-1 block text-[13px] leading-snug text-night-muted">{l}</span>
              </li>
            ))}
          </ul>
          <p id="peak-note" className="mt-3.5 text-[14.5px] text-night-muted">
            Для сравнения: в {p.namePrep} в среднем {fmt(p.warm)} новых контактов в день. Средний день запуска — это ×
            {fmt(FLOW.launchAvgContacts / p.warm, 1)}, максимальный пик — ×{fmt(FLOW.launchPeakContacts / p.warm, 1)}. Пики
            короткие, поэтому их закрывают резервом и подменами, а не постоянным штатом.
          </p>
        </div>
      </div>
    </Section>
  );
}
