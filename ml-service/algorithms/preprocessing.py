from typing import List, Tuple, Dict, Any
import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler, MinMaxScaler, RobustScaler
from scipy.spatial.distance import cdist

STYLO_FEATURE_KEYS = {
    "ttr", "yules_k", "avg_sentence_len", "avg_word_len",
    "punctuation_rate", "function_word_ratio", "slavic_smiley_rate"
}

BEHAVIOR_FEATURE_KEYS = {
    "active_timezone_offset", "identifier_count", "infrastructure_count", "reputation_score"
}

def extract_feature_matrix(
    dataset: List[Any],
    fill_missing: float = 0.0,
    feature_subset: str = "all"
) -> Tuple[np.ndarray, List[str]]:
    """
    Extracts a dense 2D numpy array and aligned feature names from a list of PersonaFeatureRecords.
    Supports feature_subset='all', 'stylometry'/'style', or 'behavior'/'behaviour'.
    """
    if not dataset:
        return np.empty((0, 0)), []

    # Gather all unique feature keys across all records
    feature_keys_set = set()
    for item in dataset:
        feats = item.features if hasattr(item, "features") else item.get("features", {})
        feature_keys_set.update(feats.keys())

    # Filter by subset if requested
    subset_lower = feature_subset.lower()
    if subset_lower in ("stylometry", "style"):
        feature_keys_set = {k for k in feature_keys_set if k in STYLO_FEATURE_KEYS}
    elif subset_lower in ("behavior", "behaviour"):
        feature_keys_set = {k for k in feature_keys_set if k in BEHAVIOR_FEATURE_KEYS}

    # Stable alphabetical sort
    feature_names = sorted(list(feature_keys_set))
    if not feature_names:
        # Fallback default feature names if empty
        feature_names = ["feature_0"]
        matrix = np.zeros((len(dataset), 1))
        return matrix, feature_names

    rows = []
    for item in dataset:
        feats = item.features if hasattr(item, "features") else item.get("features", {})
        row = [float(feats.get(k, fill_missing)) for k in feature_names]
        rows.append(row)

    matrix = np.array(rows, dtype=np.float64)
    # Replace any NaN or Inf with fill_missing
    matrix = np.nan_to_num(matrix, nan=fill_missing, posinf=fill_missing, neginf=fill_missing)
    return matrix, feature_names

def scale_features(
    X: np.ndarray,
    method: str = "standard"
) -> np.ndarray:
    """
    Applies feature scaling: 'standard', 'minmax', 'robust', or 'none'.
    """
    if X.size == 0 or X.shape[0] == 0:
        return X

    # If single sample or zero variance columns, avoid zero division
    if method == "standard":
        scaler = StandardScaler()
        scaled = scaler.fit_transform(X)
    elif method == "minmax":
        scaler = MinMaxScaler()
        scaled = scaler.fit_transform(X)
    elif method == "robust":
        scaler = RobustScaler()
        scaled = scaler.fit_transform(X)
    elif method == "none":
        scaled = X.copy()
    else:
        scaler = StandardScaler()
        scaled = scaler.fit_transform(X)

    return np.nan_to_num(scaled, nan=0.0, posinf=0.0, neginf=0.0)

def normalize_l2(X: np.ndarray) -> np.ndarray:
    """
    L2 unit-norm normalization for Cosine distance compatibility with K-Means.
    """
    norms = np.linalg.norm(X, axis=1, keepdims=True)
    norms[norms == 0] = 1.0
    return X / norms

def compute_distance_matrix(
    X: np.ndarray,
    metric: str = "euclidean"
) -> np.ndarray:
    """
    Computes pairwise distance matrix using 'euclidean', 'manhattan' (cityblock), or 'cosine'.
    """
    metric_map = {
        "euclidean": "euclidean",
        "manhattan": "cityblock",
        "cosine": "cosine"
    }
    scipy_metric = metric_map.get(metric.lower(), "euclidean")
    dist = cdist(X, X, metric=scipy_metric)
    return np.nan_to_num(dist, nan=0.0, posinf=0.0, neginf=0.0)
