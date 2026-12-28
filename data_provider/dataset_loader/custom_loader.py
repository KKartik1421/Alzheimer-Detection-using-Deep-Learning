"""Loader for any dataset made with train_engine.py (labels 0 = healthy, 1 = Alzheimer's)."""
import random

import numpy as np

from data_provider.dataset_loader.base_loader import BaseLoader


def split_people(data_list):
    """(train, val, test) person ids, about 60/20/20 within each group, always the same for the same data.
    data_list: (people, 2) = label, person id."""
    train, val, test = [], [], []
    rng = random.Random(42)
    for label in (0, 1):
        ids = sorted(int(i) for l, i in data_list if int(l) == label)
        rng.shuffle(ids)
        k = max(1, round(0.2 * len(ids)))
        test += ids[:k]
        val += ids[k:2 * k]
        train += ids[2 * k:]
    return sorted(train), sorted(val), sorted(test)


class CustomLoader(BaseLoader):
    def _get_id_lists(self, args, data_list: np.ndarray, a: float, b: float):
        train, val, test = split_people(data_list)
        return sorted(int(i) for i in data_list[:, 1]), train, val, test
