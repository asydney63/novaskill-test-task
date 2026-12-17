import { useEffect, useRef } from "react";
import { Button } from "./ui";
import { calcStaffing } from "../data/report";

interface Props {
  readonly onClose: () => void;
  readonly onGoto: () => void;
}

/** Модальное окно рекомендации. Загружается отдельным чанком при первом открытии. */
export default function RecommendationModal({ onClose, onGoto }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const s = calcStaffing();

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab" || !boxRef.current) return;
      const items = Array.from(boxRef.current.querySelectorAll<HTMLElement>("button, a[href]")).filter(
        (el) => el.offsetParent !== null,
      );
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const nums: ReadonlyArray<readonly [string, string, boolean]> = [
    [String(s.perShift), "в смене", false],
    [String(s.base6), "база, 6/нед.", false],
    [String(s.base52), "база, 5/2", false],
    [`${s.recommended[0]}–${s.recommended[1]}`, "с резервом", true],
  ];

  return (
    <div id="modal" className="fixed inset-0 z-50 grid place-items-center p-4">
      <div className="absolute inset-0 bg-[rgb(8_14_28_/_0.55)] backdrop-blur-[3px]" data-close onClick={onClose} aria-hidden="true" />
      <div
        ref={boxRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className="modal-pop neu relative max-h-[calc(100vh-32px)] w-full max-w-[620px] overflow-auto p-6 sm:p-8"
      >
        <button
          ref={closeRef}
          type="button"
          data-close
          onClick={onClose}
          aria-label="Закрыть"
          className="neu-sm absolute right-3.5 top-3.5 grid h-10 w-10 place-items-center !rounded-full text-2xl leading-none text-ink"
        >
          ×
        </button>
        <p className="kicker mb-2.5">Рекомендация</p>
        <h2 id="modal-title" className="mb-3 pr-10 text-[21px] font-bold leading-tight tracking-[-0.02em] sm:text-[26px]">
          Создавать собственный отдел: 11–12 человек, поэтапно
        </h2>
        <p className="text-muted">
          Переход оправдан: поток вырос почти вдвое, 64 % обращений приходят вечером, а аутсорс отвечает медленно (медиана 8 ч 40
          мин, 6 % — за 15 минут) при достаточном количестве людей в смене. Свой отдел даёт контроль над графиком и SLA.
        </p>
        <div className="my-[18px] grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {nums.map(([v, l, fin]) => (
            <div key={l} className={`flex flex-col rounded-inner px-3.5 py-3 ${fin ? "bg-accent text-white shadow-accent" : "neu-in"}`}>
              <strong className="num text-[24px]">{v}</strong>
              <span className={`text-[13px] ${fin ? "text-white/90" : "text-muted"}`}>{l}</span>
            </div>
          ))}
        </div>
        <ol className="grid list-decimal gap-2 pl-5 text-[15px]">
          <li>
            <b>Месяц 1–2.</b> Нанять руководителя и вечернюю группу (смена 14:00–23:00), ввести SLA 15 минут, горячие заявки — в
            первую очередь.
          </li>
          <li>
            <b>Месяц 3.</b> Сравнить пилот с аутсорсом по скорости ответа и конверсии; при успехе перевести дневной поток.
          </li>
          <li>
            <b>Далее.</b> Довести штат до 11–12, на пики запусков (обычно 2 дня) держать резерв и гибкие подмены.
          </li>
        </ol>
        <div className="mt-6 flex flex-wrap gap-2.5">
          <Button id="modal-goto" onClick={onGoto} className="max-sm:w-full">
            Перейти к итоговому решению
          </Button>
          <Button variant="soft" data-close onClick={onClose} className="max-sm:w-full">
            Закрыть
          </Button>
        </div>
      </div>
    </div>
  );
}
