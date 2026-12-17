import { Button } from "./ui";

export function Decision({ onReco }: { readonly onReco: () => void }) {
  return (
    <section id="decision" aria-labelledby="decision-title" className="bg-night py-14 text-night-text sm:py-20">
      <div className="container-page">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="kicker mb-2.5 !text-accent-bright">05 · Управленческий вывод</p>
            <h2 id="decision-title" className="text-h2 max-w-[26ch]">
              Переходить — да. Как: поэтапный гибрид с упором на вечер
            </h2>
          </div>
          <Button data-reco onClick={onReco}>
            Показать рекомендацию
          </Button>
        </div>
        <div className="grid gap-[18px] md:grid-cols-3">
          <article className="rounded-card border border-white/10 bg-white/[0.05] p-5 sm:p-[22px]">
            <h3 className="mb-3 text-[18px] font-semibold text-accent-bright">Почему</h3>
            <ul className="grid list-disc gap-2.5 pl-[18px] text-[15px] text-[#dde2ec]">
              <li>Поток почти удвоился за два месяца: тёплые контакты 92 → 176 в день, горячие заявки 9 → 18.</li>
              <li>64 % обращений приходят вечером, а медиана первого касания — 8 ч 40 мин; за 15 минут отвечают лишь 6 %.</li>
              <li>
                Ресурс у аутсорса есть (≈57 ч активности при потребности 48 ч), но он не совпадает по времени с потоком и теряется в
                процессе: 65 % сообщений получают только автоответ.
              </li>
            </ul>
          </article>
          <article className="rounded-card border border-white/10 bg-white/[0.05] p-5 sm:p-[22px]">
            <h3 className="mb-3 text-[18px] font-semibold text-accent-bright">Каким штатом</h3>
            <ul className="grid list-disc gap-2.5 pl-[18px] text-[15px] text-[#dde2ec]">
              <li>7 менеджеров в смене каждый день.</li>
              <li>База: 9 человек при 6 сменах в неделю, 10 при графике 5/2.</li>
              <li>
                <b>11–12 человек</b> с резервом на отпуска, болезни и пики запусков.
              </li>
            </ul>
          </article>
          <article className="rounded-card border border-white/10 bg-white/[0.05] p-5 sm:p-[22px]">
            <h3 className="mb-3 text-[18px] font-semibold text-accent-bright">Каким способом</h3>
            <ul className="grid list-disc gap-2.5 pl-[18px] text-[15px] text-[#dde2ec]">
              <li>
                Этап 1: своя вечерняя группа, смена <b>14:00–23:00</b>, закрывает окно 18:30–22:30; день пока ведёт аутсорс.
              </li>
              <li>
                SLA: первый ответ человека — <b>до 15 минут</b>, приоритет горячим заявкам.
              </li>
              <li>Этап 2: по результатам пилота (скорость ответа, конверсия в оплату) перевести дневной поток и довести штат до 11–12.</li>
            </ul>
          </article>
        </div>
        <p className="mt-7 text-[13px] text-[#8e9ab5]">
          Все цифры вымышлены и собраны для тестового задания. Источники: условные CRM, телефония и платформа курса, июнь–август 2026.
        </p>
      </div>
    </section>
  );
}
