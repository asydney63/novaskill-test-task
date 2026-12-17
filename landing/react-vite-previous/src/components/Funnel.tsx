import { Card, CardTitle, Section, Segmented } from "./ui";
import { FUNNELS, fmt, getPeriod, type FunnelId, type PeriodId } from "../data/report";

interface Props {
  readonly period: PeriodId;
  readonly funnel: FunnelId;
  readonly onFunnel: (f: FunnelId) => void;
}

export function FunnelBlock({ period, funnel, onFunnel }: Props) {
  const f = FUNNELS[funnel];
  const p = getPeriod(period);
  const last = f.stages[f.stages.length - 1]?.value ?? 0;
  const base = funnel === "warm" ? p.warm : p.hot;
  const paid = (base * last) / 100;
  return (
    <Section
      id="funnel"
      kicker="03 · Воронка"
      title="Горячая заявка конвертируется в оплату в 6 раз чаще"
      action={
        <Segmented
          label="Тип воронки"
          dataAttr="funnel"
          value={funnel}
          onChange={onFunnel}
          options={[
            { id: "warm", label: FUNNELS.warm.switchLabel },
            { id: "hot", label: FUNNELS.hot.switchLabel },
          ]}
        />
      }
    >
      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <Card>
          <CardTitle className="mb-4">
            <span id="funnel-sub">{f.title}</span>
          </CardTitle>
          <div id="funnel-bars" className="grid gap-3.5" aria-live="polite">
            {f.stages.map((s, i) => {
              const prev = i > 0 ? f.stages[i - 1]?.value : undefined;
              const color = i === 3 ? "bg-accent" : funnel === "hot" ? "bg-teal" : i === 0 ? "bg-ink" : "bg-ink-2";
              return (
                <div key={s.label}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-2.5 text-[14.5px] font-semibold">
                    <span>{s.label}</span>
                    <b className="num text-[22px]">{s.value}</b>
                  </div>
                  <div className="relative h-10 overflow-hidden rounded-[10px] bg-well shadow-neu-in-sm sm:h-11">
                    <i
                      className={`absolute inset-y-0 left-0 rounded-[10px] transition-[width] duration-500 ease-apple ${color}`}
                      style={{ width: `${s.value}%` }}
                    />
                  </div>
                  {prev !== undefined && (
                    <div className="mt-1 text-[12.5px] text-muted">переход с прошлого этапа: {fmt((s.value / prev) * 100)} %</div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
        <div className="rounded-card bg-night p-5 text-night-text shadow-neu sm:p-6">
          <CardTitle className="mb-3.5">Почему скорость решает</CardTitle>
          <span className="text-sm font-semibold text-night-muted">Полностью оплатили за 14 дней</span>
          <div className="mt-2.5 grid gap-3">
            {[
              { v: 7, l: "из 100 тёплых", hot: false },
              { v: 43, l: "из 100 горячих", hot: true },
            ].map((r) => (
              <div key={r.l} className="grid grid-cols-[1fr_auto] items-center gap-x-2.5 gap-y-1.5">
                <div className="col-span-2 h-3.5 rounded-full bg-white/10">
                  <div
                    className={`h-full rounded-full ${r.hot ? "bg-accent-bright" : "bg-[#8f9bb8]"}`}
                    style={{ width: `${r.v}%`, minWidth: 14 }}
                  />
                </div>
                <b className="num text-[22px]">{r.v}</b>
                <em className="text-right text-[13px] not-italic text-night-muted">{r.l}</em>
              </div>
            ))}
          </div>
          <p id="funnel-note" className="mt-3.5 text-[14.5px] text-night-muted">
            {p.name}: около {fmt(base)} {f.perDayNoun} в день × {last} % ≈ {fmt(paid, 1)} полных оплат в день
            {funnel === "hot" ? " (горячие заявки — часть общего потока, отдельно к тёплым их не прибавляем)." : "."}
          </p>
          <p className="mt-3.5 text-[14.5px] text-night-muted">
            Горячие заявки — самый ценный и самый «скоропортящийся» поток: в августе одна горячая заявка приходится примерно на 9,8
            тёплого контакта, а оплатой заканчивается 43 из 100. Ответ через 8+ часов обесценивает именно их.
          </p>
        </div>
      </div>
    </Section>
  );
}
