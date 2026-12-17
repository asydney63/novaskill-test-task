(() => {
  "use strict";
  const fmt = (n, d = 0) => n.toLocaleString("ru-RU", { minimumFractionDigits: d, maximumFractionDigits: d });
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* ---------- 1. Период ---------- */
  const PERIODS = {
    jun: { name: "Июнь", warm: 92, hot: 9 },
    jul: { name: "Июль", warm: 127, hot: 14 },
    aug: { name: "Август", warm: 176, hot: 18 },
  };
  const ORDER = ["jun", "jul", "aug"];
  const FUNNEL = { warm: [100, 64, 18, 7], hot: [100, 82, 61, 43] };
  let period = "aug";
  let chart = null;

  function delta(cur, prev, prevName) {
    if (prev == null) return "базовый месяц наблюдения";
    const p = (cur / prev - 1) * 100;
    return (p >= 0 ? "+" : "") + fmt(p, 0) + " % к " + prevName;
  }

  function renderPeriod() {
    const i = ORDER.indexOf(period);
    const p = PERIODS[period];
    const prev = i > 0 ? PERIODS[ORDER[i - 1]] : null;
    const prevName = prev ? { jun: "июню", jul: "июлю" }[ORDER[i - 1]] : "";
    $("#kpi-warm").textContent = fmt(p.warm);
    $("#kpi-hot").textContent = fmt(p.hot);
    $("#kpi-ratio").textContent = fmt(p.warm / p.hot, 1);
    const paid = p.warm * FUNNEL.warm[3] / 100;
    $("#kpi-paid").textContent = fmt(paid, 1);
    $("#kpi-paid-d").textContent = fmt(p.warm) + " × 7 %";
    $("#kpi-warm-d").textContent = delta(p.warm, prev && prev.warm, prevName);
    $("#kpi-hot-d").textContent = delta(p.hot, prev && prev.hot, prevName);
    const jun = PERIODS.jun;
    $("#kpi-ratio-d").textContent = "с июня поток вырос: ×" + fmt(p.warm / jun.warm, 1) + " тёплых, ×" + fmt(p.hot / jun.hot, 1) + " горячих";
    $("#kpi-warm-d").classList.toggle("is-up", !!prev);
    $("#kpi-hot-d").classList.toggle("is-up", !!prev);
    $("#peak-note").textContent = "Для сравнения: в " + { jun: "июне", jul: "июле", aug: "августе" }[period] +
      " в среднем " + fmt(p.warm) + " новых контактов в день. Средний день запуска — это ×" + fmt(420 / p.warm, 1) +
      ", максимальный пик — ×" + fmt(690 / p.warm, 1) + ". Пики короткие, поэтому их закрывают резервом и подменами, а не постоянным штатом.";
    $$("[data-period]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.period === period)));
    if (chart) chart.update();
    renderFunnel();
  }

  $$("[data-period]").forEach(b => b.addEventListener("click", () => { period = b.dataset.period; renderPeriod(); }));

  function buildChart() {
    const ctx = $("#chart-dynamics");
    if (!window.Chart) { // fallback без библиотеки
      ctx.parentElement.innerHTML = '<table style="width:100%;border-collapse:collapse"><tr><th></th><th>Тёплые</th><th>Горячие</th></tr>' +
        ORDER.map(k => "<tr><td>" + PERIODS[k].name + "</td><td>" + PERIODS[k].warm + "</td><td>" + PERIODS[k].hot + "</td></tr>").join("") + "</table>";
      return;
    }
    Chart.defaults.font.family = "Manrope, sans-serif";
    const sel = (base, dim) => (c) => ORDER[c.dataIndex] === period ? base : dim;
    chart = new Chart(ctx, {
      data: {
        labels: ORDER.map(k => PERIODS[k].name),
        datasets: [
          { type: "bar", label: "Тёплые контакты в день", data: ORDER.map(k => PERIODS[k].warm), yAxisID: "y",
            backgroundColor: sel("#14213d", "#c9cedb"), borderRadius: 10, maxBarThickness: 64, order: 2 },
          { type: "line", label: "Горячие заявки в день", data: ORDER.map(k => PERIODS[k].hot), yAxisID: "y1",
            borderColor: "#ff6b3d", backgroundColor: "#ff6b3d", pointRadius: ORDER.map(k => k === period ? 8 : 5),
            pointHoverRadius: 9, borderWidth: 3, tension: .25, order: 1 },
        ],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        onClick: (e, els) => { if (els.length) { period = ORDER[els[0].index]; renderPeriod(); } },
        onHover: (e, els) => { e.native.target.style.cursor = els.length ? "pointer" : "default"; },
        plugins: {
          legend: { position: "bottom", labels: { usePointStyle: true, boxWidth: 8, padding: 16 } },
          tooltip: { callbacks: { label: (c) => c.dataset.label + ": " + c.formattedValue } },
        },
        scales: {
          y: { beginAtZero: true, suggestedMax: 210, title: { display: true, text: "тёплые контакты" }, grid: { color: "#eeebe4" } },
          y1: { beginAtZero: true, suggestedMax: 24, position: "right", title: { display: true, text: "горячие заявки" }, grid: { display: false } },
          x: { grid: { display: false } },
        },
      },
      plugins: [{
        id: "labels",
        afterDatasetsDraw(ch) {
          const { ctx } = ch;
          ctx.save(); ctx.textAlign = "center"; ctx.font = "700 14px Manrope, sans-serif";
          ch.getDatasetMeta(0).data.forEach((bar, i) => { ctx.fillStyle = "#14213d"; ctx.fillText(PERIODS[ORDER[i]].warm, bar.x, bar.y - 8); });
          ch.getDatasetMeta(1).data.forEach((pt, i) => {
            const t = String(PERIODS[ORDER[i]].hot);
            ctx.font = "800 14px Manrope, sans-serif";
            const w = ctx.measureText(t).width + 12, h = 20;
            const x = pt.x + 12, y = pt.y - h / 2;
            ctx.fillStyle = "#fff"; ctx.strokeStyle = "#ff6b3d"; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#e2511f"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
            ctx.fillText(t, x + w / 2, pt.y + 0.5);
            ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
          });
          ctx.restore();
        },
      }],
    });
  }

  /* ---------- 2. Воронка ---------- */
  let funnel = "warm";
  const STAGES = ["Всего", "Начали диалог", "Оформили заказ или внесли деньги", "Полностью оплатили за 14 дней"];
  function renderFunnel() {
    const vals = FUNNEL[funnel];
    const box = $("#funnel-bars");
    box.classList.toggle("is-hot", funnel === "hot");
    const base = funnel === "warm" ? "тёплых контактов" : "горячих заявок";
    $("#funnel-sub").textContent = "Из 100 " + base;
    box.innerHTML = vals.map((v, i) => {
      const conv = i === 0 ? "" : '<div class="fstep__conv">переход с прошлого этапа: ' + fmt(v / vals[i - 1] * 100, 0) + " %</div>";
      return '<div class="fstep"><div class="fstep__top"><span>' + STAGES[i] + "</span><b>" + v + '</b></div><div class="fstep__bar"><i style="width:' + v + '%"></i></div>' + conv + "</div>";
    }).join("");
    const p = PERIODS[period];
    const perDay = funnel === "warm" ? p.warm : p.hot;
    const paidDay = perDay * vals[3] / 100;
    $("#funnel-note").textContent = p.name + ": около " + fmt(perDay) + " " + (funnel === "warm" ? "тёплых контактов" : "горячих заявок") +
      " в день × " + vals[3] + " % ≈ " + fmt(paidDay, 1) + " полных оплат в день" +
      (funnel === "hot" ? " (горячие заявки — часть общего потока, отдельно к тёплым их не прибавляем)." : ".");
    $$("[data-funnel]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.funnel === funnel)));
  }
  $$("[data-funnel]").forEach(b => b.addEventListener("click", () => { funnel = b.dataset.funnel; renderFunnel(); }));

  /* ---------- 3. Сценарий «менеджеров в смене» ---------- */
  const NEED_H = 48, H_PER_SHIFT = 7;
  const slider = $("#shift");
  function renderScenario() {
    const n = parseFloat(slider.value);
    const cap = n * H_PER_SHIFT;
    const load = NEED_H / n;
    const cov = cap / NEED_H * 100;
    let st, cls, note;
    if (n < 6.85) {
      st = "Дефицит"; cls = "is-deficit";
      note = "Мощности не хватает: на человека приходится " + fmt(load, 1) + " ч при норме 7 ч. Не хватает " + fmt(NEED_H - cap, 1) + " ч в день — очередь и задержки ответа будут расти.";
    } else if (n < 8) {
      st = "Баланс"; cls = "is-balance";
      note = "Мощность покрывает потребность 48 ч, нагрузка " + fmt(load, 1) + " ч на человека. Запаса почти нет: отпуск, болезнь или пик запуска сразу создадут дефицит.";
    } else {
      st = "Резерв"; cls = "is-reserve";
      note = "Запас мощности " + fmt(cap - NEED_H, 1) + " ч в день (" + fmt(cov - 100, 0) + " %). Его можно направить на вечерний пик 18:30–22:30 и подмены.";
    }
    if (Math.abs(n - 9.2) < 0.05) {
      note += " Сейчас у аутсорса в среднем 9,2 менеджера в смене и ≈57 ч зафиксированной активности в день — по часам это резерв, но медиана первого касания 8 ч 40 мин. Значит, дело во времени смен и процессе, а не в численности.";
    }
    const status = $("#status");
    status.className = "status " + cls;
    $("#status-text").textContent = st;
    $("#sc-note").textContent = note;
    $("#shift-out").textContent = fmt(n, Number.isInteger(n) ? 0 : 1);
    $("#sc-cap").textContent = fmt(cap, 1) + " ч";
    $("#sc-load").textContent = fmt(load, 1) + " ч";
    $("#sc-cov").textContent = fmt(cov, 0) + " %";
    $("#sc-staff").textContent = fmt(Math.ceil(n * 7 / 6 - 1e-9));
    const g = $(".gauge");
    g.classList.toggle("is-deficit", cls === "is-deficit");
    // шкала: 0 … 98 ч (14 × 7); отметка потребности на 48/98
    const max = 14 * H_PER_SHIFT;
    $("#gauge-fill").style.width = Math.min(100, cap / max * 100) + "%";
    g.querySelector("b").style.left = (NEED_H / max * 100) + "%";
    $$("[data-shift]").forEach(b => b.setAttribute("aria-pressed", String(Math.abs(parseFloat(b.dataset.shift) - n) < 0.05)));
    slider.setAttribute("aria-valuetext", fmt(n, 1) + " в смене, " + st);
  }
  slider.addEventListener("input", renderScenario);
  $$("[data-shift]").forEach(b => b.addEventListener("click", () => { slider.value = b.dataset.shift; renderScenario(); }));

  /* ---------- 4. Рекомендация (модальное окно) ---------- */
  const modal = $("#modal");
  let lastFocus = null;
  function openModal() {
    lastFocus = document.activeElement;
    modal.hidden = false;
    document.body.classList.add("modal-open");
    $(".modal__x", modal).focus();
  }
  function closeModal() {
    modal.hidden = true;
    document.body.classList.remove("modal-open");
    if (lastFocus) lastFocus.focus();
  }
  $$("[data-reco]").forEach(b => b.addEventListener("click", openModal));
  $$("[data-close]", modal).forEach(b => b.addEventListener("click", closeModal));
  document.addEventListener("keydown", (e) => {
    if (modal.hidden) return;
    if (e.key === "Escape") closeModal();
    if (e.key === "Tab") {
      const f = $$('button, a[href]', modal).filter(el => el.offsetParent !== null);
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  $("#modal-goto").addEventListener("click", () => { closeModal(); $("#decision").scrollIntoView({ behavior: "smooth" }); });

  renderPeriod();
  renderScenario();
  if (document.readyState === "complete") buildChart(); else window.addEventListener("load", buildChart);
})();
