import time

from flask import Flask, jsonify, render_template, request

from algorithms import divide_conquer_min_max, generate_random_array, naive_min_max

app = Flask(__name__)

MAX_ARRAY_SIZE = 200000
MAX_TRACE_ARRAY_SIZE = 64
MAX_BENCHMARK_SIZE = 2_000_000
MAX_BENCHMARK_POINTS = 12


def run_timed(func, arr):
    start = time.perf_counter()
    result = func(arr)
    result["time_ms"] = round((time.perf_counter() - start) * 1000, 5)
    return result


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/minmax/compare", methods=["POST"])
def compare():
    data = request.get_json(force=True, silent=True) or {}
    arr, error = parse_array(data)
    if error:
        return jsonify({"error": error}), 400

    dc_result = run_timed(divide_conquer_min_max, arr)
    naive_result = run_timed(naive_min_max, arr)

    return jsonify({
        "array_length": len(arr),
        "divide_conquer": {k: v for k, v in dc_result.items() if k != "trace"},
        "naive": {k: v for k, v in naive_result.items() if k != "trace"}
    })


@app.route("/api/minmax/trace", methods=["POST"])
def trace():
    data = request.get_json(force=True, silent=True) or {}
    arr, error = parse_array(data)
    if error:
        return jsonify({"error": error}), 400

    if len(arr) > MAX_TRACE_ARRAY_SIZE:
        return jsonify({"error": f"Step-through visualization is limited to {MAX_TRACE_ARRAY_SIZE} elements. Use Compare mode for larger arrays."}), 400
    if len(arr) == 0:
        return jsonify({"error": "Array cannot be empty"}), 400

    result = run_timed(divide_conquer_min_max, arr)
    result["array"] = arr
    return jsonify(result)


@app.route("/api/generate-array", methods=["POST"])
def generate_array():
    data = request.get_json(force=True, silent=True) or {}
    size = int(data.get("size", 16))
    min_val = int(data.get("min_val", 0))
    max_val = int(data.get("max_val", 1000))

    if size < 1 or size > MAX_ARRAY_SIZE:
        return jsonify({"error": f"size must be between 1 and {MAX_ARRAY_SIZE}"}), 400
    if max_val <= min_val:
        return jsonify({"error": "max_val must be greater than min_val"}), 400

    arr = generate_random_array(size, min_val, max_val)
    return jsonify({"array": arr})


@app.route("/api/benchmark", methods=["POST"])
def benchmark():
    data = request.get_json(force=True, silent=True) or {}
    min_size = int(data.get("min_size", 1000))
    max_size = int(data.get("max_size", 100000))
    steps = int(data.get("steps", 6))
    trials = int(data.get("trials", 5))

    if min_size < 2 or max_size > MAX_BENCHMARK_SIZE or min_size > max_size:
        return jsonify({"error": f"Sizes must satisfy 2 <= min_size <= max_size <= {MAX_BENCHMARK_SIZE}"}), 400

    steps = max(2, min(steps, MAX_BENCHMARK_POINTS))
    trials = max(1, min(trials, 10))

    step_size = max(1, (max_size - min_size) // (steps - 1)) if steps > 1 else 1
    sizes = sorted(set(min(max_size, min_size + step_size * i) for i in range(steps)))

    algos = {"divide_conquer": divide_conquer_min_max, "naive": naive_min_max}
    series = {name: {"time_ms": [], "comparisons": []} for name in algos}

    for size in sizes:
        totals_time = {name: 0.0 for name in algos}
        totals_comp = {name: 0 for name in algos}

        for _ in range(trials):
            arr = generate_random_array(size, 0, size * 10)
            for name, func in algos.items():
                res = run_timed(func, arr)
                totals_time[name] += res["time_ms"]
                totals_comp[name] += res["comparisons"]

        for name in algos:
            series[name]["time_ms"].append(round(totals_time[name] / trials, 5))
            series[name]["comparisons"].append(round(totals_comp[name] / trials, 2))

    return jsonify({"sizes": sizes, "series": series})


def parse_array(data):
    arr = data.get("array")

    if not isinstance(arr, list) or len(arr) == 0:
        return None, "Array must be a non-empty list"
    if len(arr) > MAX_ARRAY_SIZE:
        return None, f"Array exceeds max length of {MAX_ARRAY_SIZE}"

    try:
        parsed = [float(x) if not float(x).is_integer() else int(x) for x in arr]
    except (TypeError, ValueError):
        return None, "Array must contain only numbers"

    return parsed, None


if __name__ == "__main__":
    app.run(debug=True, port=5003)
