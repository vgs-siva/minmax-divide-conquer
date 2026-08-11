"""
Min-Max by Divide and Conquer (tournament / pairwise method)

Splits the array in half recursively until reaching a single element (0
comparisons) or a pair (1 comparison), then combines two (min, max) results
with exactly 2 comparisons (one for the mins, one for the maxes).

Total comparisons: T(n) = T(ceil(n/2)) + T(floor(n/2)) + 2, with T(1)=0
and T(2)=1. This equals exactly 3*ceil(n/2) - 2 when n is a power of two,
and is close to that (typically 15-27% fewer than naive) for other sizes —
noticeably fewer than the naive linear-scan approach's 2*(n-1) comparisons.

Time Complexity: T(n) = 2T(n/2) + O(1)  ->  O(n)
Space Complexity: O(log n) recursion stack
"""


def divide_conquer_min_max(arr: list) -> dict:
    n = len(arr)
    trace = []
    counter = {"id": 0}
    total_comparisons = {"count": 0}

    def helper(low, high, depth, parent):
        call_id = counter["id"]
        counter["id"] += 1
        trace.append({"event": "enter", "id": call_id, "parent": parent, "low": low, "high": high, "depth": depth})

        if low == high:
            mn = mx = arr[low]
            trace.append({
                "event": "result", "id": call_id, "low": low, "high": high, "depth": depth,
                "type": "leaf", "min": mn, "max": mx, "comparisons": 0
            })
            return mn, mx

        if high - low == 1:
            total_comparisons["count"] += 1
            if arr[low] < arr[high]:
                mn, mx = arr[low], arr[high]
            else:
                mn, mx = arr[high], arr[low]
            trace.append({
                "event": "result", "id": call_id, "low": low, "high": high, "depth": depth,
                "type": "pair", "min": mn, "max": mx, "comparisons": 1
            })
            return mn, mx

        mid = (low + high) // 2
        left_min, left_max = helper(low, mid, depth + 1, call_id)
        right_min, right_max = helper(mid + 1, high, depth + 1, call_id)

        total_comparisons["count"] += 2
        mn = left_min if left_min < right_min else right_min
        mx = left_max if left_max > right_max else right_max
        trace.append({
            "event": "result", "id": call_id, "low": low, "high": high, "depth": depth,
            "type": "merge", "min": mn, "max": mx, "comparisons": 2
        })
        return mn, mx

    if n == 0:
        return {"min": None, "max": None, "comparisons": 0, "trace": trace, "max_depth": 0}

    overall_min, overall_max = helper(0, n - 1, 0, None)
    max_depth = max((t["depth"] for t in trace), default=0)

    return {
        "min": overall_min, "max": overall_max,
        "comparisons": total_comparisons["count"],
        "trace": trace, "max_depth": max_depth
    }
