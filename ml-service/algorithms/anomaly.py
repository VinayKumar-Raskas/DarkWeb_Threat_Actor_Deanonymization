from typing import List, Dict, Any, Tuple
import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.neighbors import LocalOutlierFactor

from .preprocessing import extract_feature_matrix, scale_features
from models.schemas import AnomalyRequest, AnomalyResponse, AnomalyRecord

def detect_anomalies(req: AnomalyRequest) -> AnomalyResponse:
    """
    Performs anomaly detection using Isolation Forest, Local Outlier Factor (LOF), or both.
    Identifies anomalous personas and generates forensic explanations for outlying traits.
    """
    dataset = req.dataset
    n_samples = len(dataset)
    if n_samples < 4:
        raise ValueError("At least 4 samples are required for anomaly detection.")

    X_raw, feature_names = extract_feature_matrix(dataset)
    X_scaled = scale_features(X_raw, method=req.scaling_method)

    algorithm = req.algorithm.lower()
    contamination = max(0.01, min(0.5, float(req.contamination)))

    # Feature statistics for generating diagnostic explanations
    mean_feats = np.mean(X_raw, axis=0)
    std_feats = np.std(X_raw, axis=0)
    std_feats[std_feats == 0] = 1.0

    iso_scores = np.zeros(n_samples)
    iso_preds = np.ones(n_samples)
    lof_scores = np.zeros(n_samples)
    lof_preds = np.ones(n_samples)

    if algorithm in ["isolation_forest", "both"]:
        iso = IsolationForest(
            contamination=contamination,
            n_estimators=req.n_estimators,
            random_state=42
        )
        iso_preds = iso.fit_predict(X_scaled)  # -1 for anomaly, 1 for normal
        raw_iso_scores = -iso.decision_function(X_scaled)  # higher = more anomalous
        min_s, max_s = np.min(raw_iso_scores), np.max(raw_iso_scores)
        if max_s > min_s:
            iso_scores = (raw_iso_scores - min_s) / (max_s - min_s)
        else:
            iso_scores = np.zeros(n_samples)

    if algorithm in ["lof", "both"]:
        lof_metric = "cityblock" if req.distance_metric == "manhattan" else (
            "cosine" if req.distance_metric == "cosine" else "euclidean"
        )
        safe_neighbors = min(req.n_neighbors, max(2, n_samples - 1))
        lof = LocalOutlierFactor(
            n_neighbors=safe_neighbors,
            contamination=contamination,
            metric=lof_metric
        )
        lof_preds = lof.fit_predict(X_scaled)
        raw_lof = -lof.negative_outlier_factor_  # higher = more anomalous
        min_l, max_l = np.min(raw_lof), np.max(raw_lof)
        if max_l > min_l:
            lof_scores = (raw_lof - min_l) / (max_l - min_l)
        else:
            lof_scores = np.zeros(n_samples)

    # Determine final scores and prediction flags
    final_scores = np.zeros(n_samples)
    final_is_anomaly = np.zeros(n_samples, dtype=bool)

    if algorithm == "isolation_forest":
        final_scores = iso_scores
        final_is_anomaly = (iso_preds == -1)
    elif algorithm == "lof":
        final_scores = lof_scores
        final_is_anomaly = (lof_preds == -1)
    else: # both
        final_scores = 0.5 * (iso_scores + lof_scores)
        final_is_anomaly = (iso_preds == -1) | (lof_preds == -1) | (final_scores > (1.0 - contamination))

    # Generate diagnostic explanations for each sample
    anomalies: List[AnomalyRecord] = []
    normals: List[AnomalyRecord] = []

    for i in range(n_samples):
        rec = dataset[i]
        p_id = rec.persona_id if hasattr(rec, "persona_id") else rec.get("persona_id", str(i))
        h = rec.handle if hasattr(rec, "handle") else rec.get("handle", f"Persona_{i}")
        act = rec.actor_name if hasattr(rec, "actor_name") else rec.get("actor_name", "Unattributed")
        plat = rec.platform if hasattr(rec, "platform") else rec.get("platform", "Unknown")
        rep = float((rec.reputation_score if hasattr(rec, "reputation_score") else rec.get("reputation_score", 0.0)) or 0.0)

        raw_f = {feature_names[j]: float(X_raw[i, j]) for j in range(len(feature_names))}

        # Find deviating features
        reasons: List[str] = []
        z_scores = np.abs(X_raw[i] - mean_feats) / std_feats
        top_deviations = np.argsort(-z_scores)

        for top_idx in top_deviations[:3]:
            z = z_scores[top_idx]
            if z >= 1.5:
                fname = feature_names[top_idx]
                val = X_raw[i, top_idx]
                mean_val = mean_feats[top_idx]
                direction = "significantly higher" if val > mean_val else "significantly lower"
                reasons.append(f"{fname.replace('_', ' ').capitalize()} is {direction} ({val:.2f} vs avg {mean_val:.2f})")

        if not reasons and final_is_anomaly[i]:
            reasons.append("Multi-dimensional density outlier across correlated behavioral & stylometric subspace")

        score = round(float(final_scores[i]), 4)
        is_ano = bool(final_is_anomaly[i])

        record = AnomalyRecord(
            persona_id=p_id,
            handle=h,
            actor_name=act,
            platform=plat,
            reputation_score=rep,
            is_anomaly=is_ano,
            anomaly_score=score,
            method=algorithm.replace("_", " ").title(),
            contributing_reasons=reasons,
            features=raw_f
        )

        if is_ano:
            anomalies.append(record)
        else:
            normals.append(record)

    # Sort anomalies descending by score
    anomalies.sort(key=lambda x: x.anomaly_score, reverse=True)
    normals.sort(key=lambda x: x.anomaly_score, reverse=True)

    ano_count = len(anomalies)
    ano_pct = round((ano_count / n_samples) * 100.0, 2)
    threshold = float(round(np.percentile(final_scores, (1.0 - contamination) * 100), 4))

    return AnomalyResponse(
        algorithm=algorithm,
        contamination=contamination,
        total_samples=n_samples,
        anomaly_count=ano_count,
        anomaly_percentage=ano_pct,
        anomalies=anomalies,
        normal_records=normals,
        threshold_score=threshold
    )
