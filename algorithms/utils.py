import random


def generate_random_array(size: int, min_val: int = 0, max_val: int = 1000) -> list:
    return [random.randint(min_val, max_val) for _ in range(size)]
