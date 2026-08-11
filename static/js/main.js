// ============ TAB SWITCHING ============
document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.tab).classList.add("active");
  });
});

const ALGO_LABELS = { divide_conquer: "Divide & Conquer", naive: "Naive Linear Scan" };
const ALGO_COLORS = { divide_conquer: "#47d18c", naive: "#ff8c66" };

// ============ ARRAY GENERATOR (shared by Compare tab) ============
document.getElementById("btn-generate").addEventListener("click", async () => {
  const size = parseInt(document.getElementById("gen-size").value, 10) || 20;

  try {
    const res = await fetch("/api/generate-array", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ size, min_val: 0, max_val: Math.max(100, size * 10) })
    });
    const data = await res.json();
    if (res.ok) {
      document.getElementById("compare-array").value = data.array.join(",");
    }
  } catch (err) {
    console.error(err);
  }
});

function parseArrayInput(text) {
  return text.split(",").map(s => s.trim()).filter(s => s.length > 0).map(Number);
}

// ============ COMPARE TAB ============
const compareForm = document.getElementById("compare-form");
let comparisonsChart = null;
let timeChart = null;

compareForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const array = parseArrayInput(document.getElementById("compare-array").value);

  const errorBox = document.getElementById("compare-error");
  const resultsBox = document.getElementById("compare-results");
  errorBox.classList.add("hidden");
  resultsBox.classList.add("hidden");

  try {
    const res = await fetch("/api/minmax/compare", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ array })
    });
    const data = await res.json();

    if (!res.ok) {
      errorBox.textContent = data.error || "Something went wrong.";
      errorBox.classList.remove("hidden");
      return;
    }

    renderCompareResults(data);
    resultsBox.classList.remove("hidden");
  } catch (err) {
    errorBox.textContent = "Could not reach the server: " + err.message;
    errorBox.classList.remove("hidden");
  }
});

function renderCompareResults(data) {
  const banner = document.getElementById("minmax-banner");
  banner.innerHTML = `
    <span>Minimum: <span class="min-val">${data.divide_conquer.min}</span></span>
    <span>Maximum: <span class="max-val">${data.divide_conquer.max}</span></span>
  `;

  const cardsBox = document.getElementById("result-cards");
  cardsBox.innerHTML = "";
  const results = { divide_conquer: data.divide_conquer, naive: data.naive };

  for (const [name, r] of Object.entries(results)) {
    const card = document.createElement("div");
    card.className = `result-card ${name}`;
    card.innerHTML = `
      <h3>${ALGO_LABELS[name]}</h3>
      <div class="stat"><span>Comparisons</span><span>${r.comparisons}</span></div>
      <div class="stat"><span>Time</span><span>${r.time_ms} ms</span></div>
    `;
    cardsBox.appendChild(card);
  }

  const labels = Object.keys(results).map(k => ALGO_LABELS[k]);
  const colors = Object.keys(results).map(k => ALGO_COLORS[k]);
  const comparisons = Object.values(results).map(r => r.comparisons);
  const times = Object.values(results).map(r => r.time_ms);

  if (comparisonsChart) comparisonsChart.destroy();
  if (timeChart) timeChart.destroy();

  comparisonsChart = new Chart(document.getElementById("comparisons-chart"), {
    type: "bar",
    data: { labels, datasets: [{ label: "Comparisons", data: comparisons, backgroundColor: colors }] },
    options: chartOptions("Comparisons")
  });

  timeChart = new Chart(document.getElementById("time-chart"), {
    type: "bar",
    data: { labels, datasets: [{ label: "Execution Time (ms)", data: times, backgroundColor: colors }] },
    options: chartOptions("Milliseconds")
  });
}

function chartOptions(yLabel) {
  return {
    responsive: true,
    plugins: { legend: { display: false } },
    scales: {
      y: { beginAtZero: true, title: { display: true, text: yLabel, color: "#9aa5c0" }, ticks: { color: "#9aa5c0" }, grid: { color: "#2a3350" } },
      x: { ticks: { color: "#9aa5c0" }, grid: { color: "#2a3350" } }
    }
  };
}

// ============ STEP-THROUGH TAB ============
const stepForm = document.getElementById("step-form");
let currentTrace = null;
let currentArray = [];
let stepIndex = 0;
let playTimer = null;

stepForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const array = parseArrayInput(document.getElementById("step-array").value);

  const errorBox = document.getElementById("step-error");
  const vizBox = document.getElementById("step-visualizer");
  errorBox.classList.add("hidden");
  vizBox.classList.add("hidden");
  stopAutoplay();

  try {
    const res = await fetch("/api/minmax/trace", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ array })
    });
    const data = await res.json();

    if (!res.ok) {
      errorBox.textContent = data.error || "Something went wrong.";
      errorBox.classList.remove("hidden");
      return;
    }

    currentTrace = data.trace;
    currentArray = data.array;
    stepIndex = 0;

    if (!currentTrace.length) {
      errorBox.textContent = "No trace steps generated.";
      errorBox.classList.remove("hidden");
      return;
    }

    buildArrayDisplay();
    vizBox.classList.remove("hidden");
    renderStep();
  } catch (err) {
    errorBox.textContent = "Could not reach the server: " + err.message;
    errorBox.classList.remove("hidden");
  }
});

document.getElementById("step-prev").addEventListener("click", () => {
  stopAutoplay();
  if (stepIndex > 0) { stepIndex--; renderStep(); }
});
document.getElementById("step-next").addEventListener("click", () => {
  stopAutoplay();
  if (stepIndex < currentTrace.length - 1) { stepIndex++; renderStep(); }
});
document.getElementById("step-play").addEventListener("click", (e) => {
  if (playTimer) {
    stopAutoplay();
  } else {
    e.target.textContent = "⏸ Pause";
    playTimer = setInterval(() => {
      if (stepIndex < currentTrace.length - 1) {
        stepIndex++;
        renderStep();
      } else {
        stopAutoplay();
      }
    }, 500);
  }
});

function stopAutoplay() {
  if (playTimer) {
    clearInterval(playTimer);
    playTimer = null;
    document.getElementById("step-play").textContent = "▶ Auto-play";
  }
}

function buildArrayDisplay() {
  const box = document.getElementById("array-display");
  box.innerHTML = currentArray.map((val, idx) => `
    <div class="array-cell" data-idx="${idx}">
      <span class="value">${val}</span>
      <span class="idx">${idx}</span>
    </div>
  `).join("");
}

function computeOpenCallStack(uptoIndex) {
  const stack = [];
  for (let i = 0; i <= uptoIndex; i++) {
    const s = currentTrace[i];
    if (s.event === "enter") {
      stack.push({ id: s.id, low: s.low, high: s.high, depth: s.depth });
    } else if (s.event === "result") {
      const pos = stack.findIndex(c => c.id === s.id);
      if (pos !== -1) stack.splice(pos, 1);
    }
  }
  return stack;
}

function renderStep() {
  const step = currentTrace[stepIndex];
  document.getElementById("step-counter").textContent = `Step ${stepIndex + 1} / ${currentTrace.length}`;

  const cells = document.querySelectorAll(".array-cell");
  cells.forEach(cell => cell.className = "array-cell");
  for (let i = step.low; i <= step.high; i++) {
    if (cells[i]) cells[i].classList.add(step.event === "result" ? "resolved" : "active-range");
  }

  const infoBox = document.getElementById("step-info");
  if (step.event === "enter") {
    const size = step.high - step.low + 1;
    infoBox.textContent = `Recursive call on subarray [${step.low}, ${step.high}] (${size} element${size > 1 ? "s" : ""}, depth ${step.depth})${size > 2 ? " — splitting in half..." : ""}`;
  } else {
    const typeLabel = { leaf: "single element, no comparison needed", pair: "1 comparison to order the pair", merge: "2 comparisons to combine left/right results" }[step.type];
    infoBox.textContent = `Result for [${step.low}, ${step.high}]: min=${step.min}, max=${step.max} — ${typeLabel}`;
  }

  const stack = computeOpenCallStack(stepIndex);
  const stackBox = document.getElementById("call-stack");
  if (stack.length === 0) {
    stackBox.innerHTML = `<div class="call-row">(no open calls — recursion complete)</div>`;
  } else {
    stackBox.innerHTML = stack.map(c => `
      <div class="call-row" style="margin-left:${c.depth * 18}px">
        depth ${c.depth}: subarray [${c.low}, ${c.high}]
      </div>
    `).join("");
  }
}

// ============ BENCHMARK TAB ============
const benchmarkForm = document.getElementById("benchmark-form");
let benchTimeChart = null;
let benchCompChart = null;

benchmarkForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const min_size = document.getElementById("bench-min").value;
  const max_size = document.getElementById("bench-max").value;
  const steps = document.getElementById("bench-steps").value;
  const trials = document.getElementById("bench-trials").value;

  const errorBox = document.getElementById("benchmark-error");
  const loadingBox = document.getElementById("benchmark-loading");
  const resultsBox = document.getElementById("benchmark-results");
  errorBox.classList.add("hidden");
  resultsBox.classList.add("hidden");
  loadingBox.classList.remove("hidden");

  try {
    const res = await fetch("/api/benchmark", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ min_size, max_size, steps, trials })
    });
    const data = await res.json();
    loadingBox.classList.add("hidden");

    if (!res.ok) {
      errorBox.textContent = data.error || "Something went wrong.";
      errorBox.classList.remove("hidden");
      return;
    }

    renderBenchmark(data);
    resultsBox.classList.remove("hidden");
  } catch (err) {
    loadingBox.classList.add("hidden");
    errorBox.textContent = "Could not reach the server: " + err.message;
    errorBox.classList.remove("hidden");
  }
});

function renderBenchmark(data) {
  if (benchTimeChart) benchTimeChart.destroy();
  if (benchCompChart) benchCompChart.destroy();

  const datasetsTime = Object.entries(data.series).map(([name, s]) => ({
    label: ALGO_LABELS[name], data: s.time_ms, borderColor: ALGO_COLORS[name],
    backgroundColor: ALGO_COLORS[name], tension: 0.25, fill: false
  }));
  const datasetsComp = Object.entries(data.series).map(([name, s]) => ({
    label: ALGO_LABELS[name], data: s.comparisons, borderColor: ALGO_COLORS[name],
    backgroundColor: ALGO_COLORS[name], tension: 0.25, fill: false
  }));

  benchTimeChart = new Chart(document.getElementById("benchmark-time-chart"), {
    type: "line",
    data: { labels: data.sizes, datasets: datasetsTime },
    options: lineChartOptions("Array size", "Avg. time (ms)")
  });

  benchCompChart = new Chart(document.getElementById("benchmark-comparisons-chart"), {
    type: "line",
    data: { labels: data.sizes, datasets: datasetsComp },
    options: lineChartOptions("Array size", "Avg. comparisons")
  });
}

function lineChartOptions(xLabel, yLabel) {
  return {
    responsive: true,
    plugins: { legend: { labels: { color: "#e7ecf7" } } },
    scales: {
      x: { title: { display: true, text: xLabel, color: "#9aa5c0" }, ticks: { color: "#9aa5c0" }, grid: { color: "#2a3350" } },
      y: { title: { display: true, text: yLabel, color: "#9aa5c0" }, beginAtZero: true, ticks: { color: "#9aa5c0" }, grid: { color: "#2a3350" } }
    }
  };
}
