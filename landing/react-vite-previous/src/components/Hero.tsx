import { Button } from "./ui";
import { calcStaffing, fmt } from "../data/report";

export function TopBar({ onReco }: { readonly onReco: () => void }) {
  const links: ReadonlyArray<readonly [string, string]> = [
    ["#dynamics", "Динамика"],
    ["#team", "Команда"],
    ["#funnel", "Воронка"],
    ["#staff", "Штат"],
    ["#decision", "Решение"],
  ];
  return (
    <header className="glass sticky top-0 z-20 border-b border-white/60">
      <div className="container-page flex h-16 items-center gap-5 max-sm:h-[58px]">
        <a href="#top" className="flex items-center gap-2.5 font-semibold no-underline">
          <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-ink text-[15px] font-bold text-white">N</span>
          <span>
            NovaSkill <span className="font-normal text-muted max-sm:hidden">· отчёт для коммерческого директора</span>
          </span>
        </a>
        <nav className="ml-auto hidden gap-[18px] text-sm font-semibold md:flex" aria-label="Разделы">
          {links.map(([href, label]) => (
            <a key={href} href={href} className="text-muted no-underline transition-colors hover:text-ink">
              {label}
            </a>
          ))}
        </nav>
        <Button variant="dark" size="sm" data-reco onClick={onReco} className="whitespace-nowrap max-md:ml-auto max-sm:px-3 max-sm:text-[13px]">
          Показать рекомендацию
        </Button>
      </div>
    </header>
  );
}

export function Hero({ onReco }: { readonly onReco: () => void }) {
  const s = calcStaffing();
  return (
    <section className="relative overflow-hidden bg-night py-12 text-night-text sm:py-16 lg:py-[72px]" aria-labelledby="hero-title">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full"
        style={{ background: "radial-gradient(circle, rgb(74 163 255 / 0.28), transparent 65%)" }}
      />
      <div className="container-page relative grid items-center gap-10 lg:grid-cols-[1.25fr_.9fr] lg:gap-12">
        <div>
          <p className="mb-4 text-[13px] font-semibold uppercase tracking-[0.08em] text-night-muted">
            Задача №1 · июнь–август 2026 · данные условные
          </p>
          <h1 id="hero-title" className="text-display font-bold">
            Да — переходить на собственный отдел продаж.
            <span className="mt-2 block text-accent-bright">Поэтапно, начиная с вечерней смены.</span>
          </h1>
          <p className="mt-5 max-w-[60ch] text-[16px] text-[#d3d9e6] sm:text-[18px]">
            Поток вырос почти вдвое, а 64&nbsp;% обращений приходят с 18:30 до 22:30. Аутсорс держит в смене 9,2 менеджера, но
            медиана первого касания — 8&nbsp;ч 40&nbsp;мин. Проблема не в числе людей, а во времени смен и процессе обработки.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button data-reco onClick={onReco} className="max-sm:w-full">
              Показать рекомендацию
            </Button>
            <a className="btn btn-glass max-sm:w-full" href="#staff">
              Как посчитан штат
            </a>
          </div>
        </div>

        <aside className="neu p-6 text-ink sm:p-7" aria-label="Ключевые цифры решения">
          <span className="text-[12.5px] font-bold uppercase tracking-[0.06em] text-muted">Рекомендуемый штат своего отдела</span>
          <strong className="num my-2 block text-[68px] leading-none text-accent sm:text-[76px]">
            {s.recommended[0]}–{s.recommended[1]}
          </strong>
          <span className="text-[15px] text-muted">человек, включая резерв на отпуска, болезни и пики</span>
          <div className="neu-in my-5 grid grid-cols-3 gap-2 px-4 py-3.5">
            {[
              [String(s.perShift), "в смене каждый день"],
              [String(s.base6), "база при 6 сменах/нед."],
              [String(s.base52), "база при графике 5/2"],
            ].map(([v, l]) => (
              <div key={l} className="flex flex-col">
                <strong className="num text-[26px]">{v}</strong>
                <span className="text-[12.5px] leading-tight text-muted">{l}</span>
              </div>
            ))}
          </div>
          <ul className="grid gap-2.5 text-[14.5px]">
            <li className="flex items-baseline gap-2.5">
              <b className="num w-[52px] shrink-0 text-[15px] text-teal">×1,9</b> рост тёплых контактов: 92 → 176 в день
            </li>
            <li className="flex items-baseline gap-2.5">
              <b className="num w-[52px] shrink-0 text-[15px] text-teal">6 %</b> обращений получают ответ за 15 минут
            </li>
            <li className="flex items-baseline gap-2.5">
              <b className="num w-[52px] shrink-0 text-[15px] text-teal">{fmt(57)} ч</b>
              <span>активности аутсорса в день при потребности 48 ч — ресурс есть, но не там, где поток</span>
            </li>
          </ul>
        </aside>
      </div>
    </section>
  );
}
