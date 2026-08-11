# Finding Min-Max Value by Applying Divide and Conquer Technique

A dynamic Flask web application (not Streamlit) for exploring the classic
tournament-pairing Divide & Conquer Min-Max algorithm — enter your own array
and watch the recursion unfold, compared against a naive linear scan.

## Features

1. **Compare tab** — type your own array (or generate a random one) and run
   both algorithms via AJAX. See comparison counts, execution time, and the
   found min/max values as bar charts.
2. **Step-Through Visualizer** — watch the recursion tree unfold call by
   call: each "enter" splits the current subarray in half, each "result"
   shows the local min/max and how many comparisons it took (0 for a single
   element, 1 for a pair, 2 to merge two subresults). A live call-stack
   panel shows every currently open recursive call, indented by depth.
3. **Benchmark tab** — runs both algorithms across a range of array sizes
   you choose and plots average time and comparisons vs. size — the real
   empirical proof that Divide & Conquer's ~3n/2 comparisons beats the
   naive scan's ~2n, a roughly 25% reduction, for your report.

## Project Structure

```
minmax-divide-conquer/
├── app.py                        # Flask app: routes + API endpoints
├── algorithms/
│   ├── __init__.py
│   ├── divide_conquer_minmax.py   # tournament-pairing method, O(n), 3⌈n/2⌉-2 comparisons
│   ├── naive_minmax.py            # linear scan baseline, O(n), 2(n-1) comparisons
│   └── utils.py                  # random array generator
├── templates/
│   └── index.html                # single-page UI (3 tabs)
├── static/
│   ├── css/style.css
│   └── js/main.js                # tabs, fetch calls, recursion visualizer, Chart.js
├── requirements.txt
└── README.md
```

## Setup in VS Code

1. Open this folder in VS Code (`File > Open Folder...`).
2. Open a terminal (`` Ctrl+` ``) and create a virtual environment:
   ```bash
   python -m venv venv
   ```
3. Activate it:
   - Windows: `venv\Scripts\activate`
   - macOS/Linux: `source venv/bin/activate`
4. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
5. Run the app:
   ```bash
   python app.py
   ```
6. Open your browser at **http://127.0.0.1:5003**

(Optional) In VS Code, install the "Python" extension, select the `venv`
interpreter via `Ctrl+Shift+P > Python: Select Interpreter`, and use the
built-in Run/Debug button on `app.py` instead of the terminal command.

## API Endpoints (for reference / extension)

- `POST /api/minmax/compare` — `{array}` → comparisons, time, and min/max for both algorithms
- `POST /api/minmax/trace` — `{array}` → full recursion trace (enter/result events per call) for the visualizer (array capped at 64 elements)
- `POST /api/generate-array` — `{size, min_val?, max_val?}` → a random array
- `POST /api/benchmark` — `{min_size, max_size, steps, trials}` → averaged time/comparisons series across array sizes

## Algorithm Notes for Your Report

| Algorithm | Comparisons | Time | Space | Key idea |
|---|---|---|---|---|
| Divide & Conquer (tournament) | 3⌈n/2⌉ − 2 exactly when n is a power of two; ~1.5n in general | O(n) | O(log n) stack | Recursively split in half; base cases cost 0 (single) or 1 (pair) comparison; merging two subresults costs exactly 2 comparisons |
| Naive linear scan | 2(n − 1) | O(n) | O(1) | Check every element against the running min AND max separately |

Both are linear-time, but Divide & Conquer does noticeably fewer
**comparisons**. The recurrence is T(n) = T(⌈n/2⌉) + T(⌊n/2⌋) + 2, with
T(1) = 0 and T(2) = 1. When n is a power of two this evaluates to exactly
3⌈n/2⌉ − 2 — a clean ~25% reduction versus naive's 2(n−1). For other sizes,
uneven splits mean the reduction is a bit smaller (verified against this
implementation: n=100 takes 162 comparisons vs. naive's 198, about an 18%
reduction; n=16 takes 22 vs. 30, a full 26.7% reduction) — still a
meaningful, real saving, and a good discussion point for a report: the
"textbook" 3n/2−2 figure quoted in most algorithms courses technically
assumes n is a power of two, or a variant that explicitly pairs elements
before running the tournament. The Benchmark tab's comparison chart makes
the actual, size-dependent gap visible directly.
