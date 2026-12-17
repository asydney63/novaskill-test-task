import { Card, CardTitle, Section } from "./ui";
import { FLOW, OUTSOURCE, SPEED, STAFFING, fmt, outsourceActivityHours } from "../data/report";

const pct = (h: number, m: number) => ((h * 60 + m) / 1440) * 100;

export function Team() {
  const peakL = pct(18, 30);
  const peakW = pct(22, 30) - peakL;
  const shiftL = pct(14, 0);
  const shiftW = pct(23, 0) - shiftL;
  const meters = [
    { label: "Ответ за 15 минут", value: SPEED.within15min, warn: false },
    { label: "Ответ за 3 рабочих часа", value: SPEED.within3hours, warn: false },
    { label: "Сначала отвечает только автоматика", value: SPEED.autoReplyOnly, warn: true },
  ];
  const load: ReadonlyArray<readonly [string, string]> = [
    [String(OUTSOURCE.staffManagers), "менеджеров в штате подрядчика"],
    [fmt(OUTSOURCE.avgManagersPerShift, 1), "менеджеров в среднем в смене"],
    [String(OUTSOURCE.callsPerManager), "попыток звонка на менеджера в день"],
    [String(OUTSOURCE.messagesPerManager), "сообщений на менеджера в день"],
    [`${OUTSOURCE.phoneMinutes} мин`, "телефон в день, включая гудки"],
    [`${fmt(OUTSOURCE.activityHours, 1)} ч`, "зафиксированной активности на менеджера в день"],
  ];
  return (
    <Section id="team" kicker="02 · Аутсорсинговая команда" title="Людей хватает, но отвечают слишком поздно" alt>
      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <Card>
          <CardTitle className="mb-3.5">Когда приходит поток</CardTitle>
          <div className="relative mb-1.5 mt-9 h-[120px] rounded-xl bg-well shadow-neu-in-sm" aria-hidden="true">
            <div
              className="absolute inset-y-0 border-x-2 border-accent bg-accent/15"
              style={{ left: `${peakL}%`, width: `${peakW}%` }}
            >
              <span className="absolute -top-[34px] left-1/2 -translate-x-1/2 whitespace-nowrap text-center text-[12px] font-bold leading-tight text-accent">
                {FLOW.eveningFrom}–{FLOW.eveningTo}
                <br />
                <b className="num text-[15px]">{FLOW.eveningShare} %</b>
              </span>
            </div>
            <div
              className="absolute bottom-3 flex h-[34px] items-center justify-center rounded-lg bg-teal px-1 text-center text-[11px] font-bold text-white sm:text-[12.5px]"
              style={{ left: `${shiftL}%`, width: `${shiftW}%` }}
            >
              смена 14:00–23:00
            </div>
          </div>
          <div className="mb-4 flex justify-between text-[12px] text-muted" aria-hidden="true">
            {["00", "06", "12", "18", "24"].map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[
              [`${FLOW.eveningShare} %`, `контактов приходят с ${FLOW.eveningFrom} до ${FLOW.eveningTo}`],
              [`${FLOW.daysPerWeek} дней`, "в неделю отдел обрабатывает заявки"],
              [`${FLOW.launchPeakDays} дня`, "обычно длится пик запуска"],
            ].map(([v, l]) => (
              <div key={l} className="flex flex-col gap-1">
                <strong className="num text-[22px] sm:text-[24px]">{v}</strong>
                <span className="text-[12.5px] leading-snug text-muted sm:text-[13px]">{l}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <CardTitle className="mb-3.5">Скорость первого ответа</CardTitle>
          <div className="mb-4">
            <strong className="num block text-[34px] text-accent sm:text-[40px]">{SPEED.medianFirstTouch}</strong>
            <span className="text-sm text-muted">медиана первого касания</span>
          </div>
          {meters.map((m) => (
            <div key={m.label} className="mt-3">
              <div className="mb-1.5 flex justify-between text-sm font-semibold">
                <span>{m.label}</span>
                <b className="whitespace-nowrap">{m.value}&nbsp;%</b>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-well shadow-neu-in-sm">
                <div className={`h-full rounded-full ${m.warn ? "bg-accent" : "bg-teal"}`} style={{ width: `${m.value}%` }} />
              </div>
            </div>
          ))}
        </Card>
      </div>

      <Card className="mt-5">
        <CardTitle className="mb-3.5">Загрузка аутсорсинговой команды</CardTitle>
        <div className="grid grid-cols-2 gap-3.5 md:grid-cols-3 lg:grid-cols-6">
          {load.map(([v, l]) => (
            <div key={l} className="neu-sm flex flex-col gap-1 px-3.5 py-3">
              <strong className="num text-[24px] sm:text-[26px]">{v}</strong>
              <span className="text-[13px] leading-snug text-muted">{l}</span>
            </div>
          ))}
        </div>
        <div className="mt-5 rounded-inner border-l-4 border-accent bg-accent-soft px-[18px] py-4 text-[15px]">
          <strong>Вывод:</strong> {fmt(OUTSOURCE.avgManagersPerShift, 1)} менеджера × {fmt(OUTSOURCE.activityHours, 1)} ч ≈{" "}
          <b>{fmt(Math.round(outsourceActivityHours()))} ч активности в день</b> — больше расчётных {STAFFING.usefulHoursNeeded} ч
          полезной работы. При этом медиана первого касания {SPEED.medianFirstTouch}, а {SPEED.autoReplyOnly} % сообщений получают
          только автоответ. Значит, узкое место — время смен и вечернее покрытие, скорость реакции и процесс, а не количество людей.
        </div>
      </Card>
    </Section>
  );
}
