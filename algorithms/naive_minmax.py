"""
Naive Min-Max — the linear-scan baseline.
Checks every element against the current min AND current max separately
(2 comparisons per element after the first), giving 2*(n-1) comparisons
total — the number Divide and Conquer's tournament method improves on.

Time Complexity: O(n)
Space Complexity: O(1)
"""


def naive_min_max(arr: list) -> dict:
    trace = []
    comparisons = 0

    if not arr:
        return {"min": None, "max": None, "comparisons": 0, "trace": trace}

    current_min = current_max = arr[0]
    trace.append({"index": 0, "value": arr[0], "updated_min": True, "updated_max": True, "min": current_min, "max": current_max})

    for i in range(1, len(arr)):
        value = arr[i]

        comparisons += 1
        updated_min = value < current_min
        if updated_min:
            current_min = value

        comparisons += 1
        updated_max = value > current_max
        if updated_max:
            current_max = value

        trace.append({
            "index": i, "value": value,
            "updated_min": updated_min, "updated_max": updated_max,
            "min": current_min, "max": current_max
        })

    return {"min": current_min, "max": current_max, "comparisons": comparisons, "trace": trace}
