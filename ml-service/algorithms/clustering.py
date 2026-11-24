from typing import List, Dict, Any, Optional, Tuple
import numpy as np
from collections import Counter
from sklearn.cluster import KMeans, AgglomerativeClustering, DBSCAN
from sklearn.metrics import silhouette_score, davies_bouldin_score, calinski_harabasz_score
from scipy.spatial.distance import cdist
from scipy.cluster.hierarchy import linkage as scipy_linkage

from .preprocessing import (
    extract_feature_matrix,
    scale_features,
    normalize_l2,
    compute_distance_matrix,
)
from models.schemas import (
    ClusteringRequest,
    ClusteringResponse,
    ClusterAssignment,
    ClusterSummary,
    ProposedActorGroup,
    ProposedActorGroupMember,
    ProposedActorGroupsRequest,
    ProposedActorGroupsResponse,
)

def run_kmedoids_pam(
    dist_matrix: np.ndarray,
    n_clusters: int,
    max_iter: int = 100,
    random_state: int = 42
) -> Tuple[np.ndarray, np.ndarray, float]:
    """
    Partitioning Around Medoids (PAM) implementation using distance matrix.
    Returns: (labels, medoid_indices, total_cost)
    """
    n_samples = dist_matrix.shape[0]
    if n_clusters >= n_samples:
        return np.arange(n_samples), np.arange(n_samples), 0.0

    rng = np.random.RandomState(random_state)

    # 1. Initialize medoids via k-medoids++ (distance-weighted sampling)
    medoids = [int(rng.choice(n_samples))]
    for _ in range(1, n_clusters):
        min_dists = np.min(dist_matrix[:, medoids], axis=1)
        dist_sq = min_dists ** 2
        sum_dist_sq = np.sum(dist_sq)
        if sum_dist_sq == 0:
            probs = np.ones(n_samples) / n_samples
        else:
            probs = dist_sq / sum_dist_sq
        next_medoid = int(rng.choice(n_samples, p=probs))
        medoids.append(next_medoid)

    medoids = np.array(medoids, dtype=int)

    # 2. PAM Swap Phase
    best_cost = np.sum(np.min(dist_matrix[:, medoids], axis=1))

    for _ in range(max_iter):
        improved = False
        non_medoids = np.setdiff1d(np.arange(n_samples), medoids)

        for m_idx in range(n_clusters):
            curr_m = medoids[m_idx]
            for candidate in non_medoids:
                # Test swap
                temp_medoids = medoids.copy()
                temp_medoids[m_idx] = candidate
                temp_cost = np.sum(np.min(dist_matrix[:, temp_medoids], axis=1))

                if temp_cost < best_cost - 1e-6:
                    best_cost = temp_cost
                    medoids = temp_medoids
                    improved = True
                    break
            if improved:
                break

        if not improved:
            break

    # Final assignments
    dists_to_medoids = dist_matrix[:, medoids]
    labels = np.argmin(dists_to_medoids, axis=1)
    return labels, medoids, float(best_cost)


def generate_cluster_summaries(
    dataset: List[Any],
    labels: np.ndarray,
    medoid_indices: Optional[np.ndarray] = None,
    centroids: Optional[np.ndarray] = None,
    X_scaled: Optional[np.ndarray] = None
) -> List[ClusterSummary]:
    """
    Builds intuitive, analyst-grade cluster summaries.
    """
    unique_clusters = sorted(list(set(labels)))
    total_count = len(dataset)
    summaries = []

    for c in unique_clusters:
        indices = np.where(labels == c)[0]
        size = len(indices)
        pct = round((size / total_count) * 100.0, 2) if total_count > 0 else 0.0

        cluster_records = [dataset[i] for i in indices]

        # Predominant threat actor
        actor_counts = Counter(
            (r.actor_name if hasattr(r, "actor_name") else r.get("actor_name", "Unattributed"))
            for r in cluster_records
        )
        predom_actor = actor_counts.most_common(1)[0][0] if actor_counts else "Unknown"

        # Predominant platform
        plat_counts = Counter(
            (r.platform if hasattr(r, "platform") else r.get("platform", "Unknown"))
            for r in cluster_records
        )
        predom_plat = plat_counts.most_common(1)[0][0] if plat_counts else "Unknown"

        # Avg reputation
        reps = [
            (r.reputation_score if hasattr(r, "reputation_score") else r.get("reputation_score", 0.0)) or 0.0
            for r in cluster_records
        ]
        avg_rep = round(float(np.mean(reps)), 2) if reps else 0.0

        # Exemplar handle
        exemplar = "None"
        if c == -1:
            exemplar = "Outlier / Noise"
        elif medoid_indices is not None and c < len(medoid_indices):
            m_idx = medoid_indices[c]
            rec = dataset[m_idx]
            exemplar = rec.handle if hasattr(rec, "handle") else rec.get("handle", f"Sample_{m_idx}")
        elif centroids is not None and X_scaled is not None and c < len(centroids):
            center = centroids[c]
            cluster_X = X_scaled[indices]
            dists = np.linalg.norm(cluster_X - center, axis=1)
            closest_local_idx = np.argmin(dists)
            rec = cluster_records[closest_local_idx]
            exemplar = rec.handle if hasattr(rec, "handle") else rec.get("handle", "Unknown")
        else:
            if cluster_records:
                rec = cluster_records[0]
                exemplar = rec.handle if hasattr(rec, "handle") else rec.get("handle", "Unknown")

        summaries.append(ClusterSummary(
            cluster_id=int(c),
            size=size,
            percentage=pct,
            predominant_actor=predom_actor,
            predominant_platform=predom_plat,
            avg_reputation=avg_rep,
            exemplar_handle=exemplar
        ))

    return summaries


def perform_clustering(req: ClusteringRequest) -> ClusteringResponse:
    """
    Executes the requested clustering algorithm with full validation and metadata.
    """
    dataset = req.dataset
    n_samples = len(dataset)
    if n_samples == 0:
        raise ValueError("Cannot perform clustering on an empty dataset.")

    # 1. Extract feature matrix
    feature_subset = getattr(req, "feature_subset", "all") or "all"
    X_raw, feature_names = extract_feature_matrix(dataset, feature_subset=feature_subset)

    # 2. Scale features
    X_scaled = scale_features(X_raw, method=req.scaling_method)

    # Adjust n_clusters if dataset is small
    effective_k = min(req.n_clusters, n_samples)
    if effective_k < 1:
        effective_k = 1

    algorithm = req.algorithm.lower()
    metric = req.distance_metric.lower()

    inertia: Optional[float] = None
    silhouette: Optional[float] = None
    db_index: Optional[float] = None
    ch_index: Optional[float] = None
    cluster_centers: Optional[List[Dict[str, float]]] = None
    medoids: Optional[List[str]] = None
    is_core_flags: Optional[List[bool]] = None
    distances_to_centers: List[float] = []

    if algorithm == "kmeans":
        # If cosine distance requested, project to unit sphere
        X_kmeans_input = normalize_l2(X_scaled) if metric == "cosine" else X_scaled

        km = KMeans(
            n_clusters=effective_k,
            init=req.init,
            max_iter=req.max_iter,
            n_init=10,
            random_state=42
        )
        labels = km.fit_predict(X_kmeans_input)
        inertia = float(km.inertia_)

        # Convert centers to dicts
        cluster_centers = []
        for center_row in km.cluster_centers_:
            center_dict = {feature_names[i]: float(center_row[i]) for i in range(len(feature_names))}
            cluster_centers.append(center_dict)

        for i in range(n_samples):
            c_id = labels[i]
            d = float(np.linalg.norm(X_kmeans_input[i] - km.cluster_centers_[c_id]))
            distances_to_centers.append(round(d, 4))

        medoid_indices = None

    elif algorithm == "kmedoids":
        dist_matrix = compute_distance_matrix(X_scaled, metric=metric)
        labels, medoid_idx_arr, cost = run_kmedoids_pam(
            dist_matrix=dist_matrix,
            n_clusters=effective_k,
            max_iter=req.max_iter,
            random_state=42
        )
        inertia = cost
        medoid_indices = medoid_idx_arr

        medoids = []
        for m_idx in medoid_idx_arr:
            rec = dataset[m_idx]
            h = rec.handle if hasattr(rec, "handle") else rec.get("handle", f"Index_{m_idx}")
            medoids.append(h)

        for i in range(n_samples):
            c_id = labels[i]
            actual_m = medoid_idx_arr[c_id]
            distances_to_centers.append(round(float(dist_matrix[i, actual_m]), 4))

    elif algorithm == "hierarchical":
        # Agglomerative clustering
        linkage_method = req.linkage.lower()
        # Ward linkage strictly requires euclidean
        if linkage_method == "ward" and metric != "euclidean":
            linkage_method = "complete"

        agg_metric = "euclidean" if linkage_method == "ward" else (
            "cityblock" if metric == "manhattan" else ("cosine" if metric == "cosine" else "euclidean")
        )

        agg = AgglomerativeClustering(
            n_clusters=effective_k,
            metric=agg_metric,
            linkage=linkage_method
        )
        labels = agg.fit_predict(X_scaled)

        # Compute pseudo-inertia (within-cluster sum of squares)
        dist_matrix = compute_distance_matrix(X_scaled, metric=metric)
        total_wcss = 0.0
        for c in range(effective_k):
            idx = np.where(labels == c)[0]
            if len(idx) > 1:
                sub_dists = dist_matrix[np.ix_(idx, idx)]
                total_wcss += np.sum(sub_dists ** 2) / (2 * len(idx))
        inertia = float(total_wcss)

        medoid_indices = None
        distances_to_centers = [0.0] * n_samples

    elif algorithm == "dbscan":
        db_metric = "cityblock" if metric == "manhattan" else ("cosine" if metric == "cosine" else "euclidean")
        db = DBSCAN(
            eps=req.eps,
            min_samples=req.min_samples,
            metric=db_metric
        )
        labels = db.fit_predict(X_scaled)

        is_core_flags = [False] * n_samples
        for core_idx in db.core_sample_indices_:
            is_core_flags[core_idx] = True

        medoid_indices = None
        distances_to_centers = [0.0] * n_samples
    else:
        raise ValueError(f"Unsupported clustering algorithm: '{algorithm}'")

    # Calculate validation metrics if there are >= 2 clusters with samples
    non_noise_mask = (labels != -1)
    unique_non_noise = np.unique(labels[non_noise_mask])
    if len(unique_non_noise) >= 2 and np.sum(non_noise_mask) > len(unique_non_noise):
        try:
            sil_metric = "cityblock" if metric == "manhattan" else ("cosine" if metric == "cosine" else "euclidean")
            silhouette = float(round(silhouette_score(X_scaled[non_noise_mask], labels[non_noise_mask], metric=sil_metric), 4))
            db_index = float(round(davies_bouldin_score(X_scaled[non_noise_mask], labels[non_noise_mask]), 4))
            ch_index = float(round(calinski_harabasz_score(X_scaled[non_noise_mask], labels[non_noise_mask]), 2))
        except Exception:
            silhouette = None
            db_index = None
            ch_index = None

    # Build assignments list
    assignments: List[ClusterAssignment] = []
    for i in range(n_samples):
        rec = dataset[i]
        p_id = rec.persona_id if hasattr(rec, "persona_id") else rec.get("persona_id", str(i))
        h = rec.handle if hasattr(rec, "handle") else rec.get("handle", f"Persona_{i}")
        act = rec.actor_name if hasattr(rec, "actor_name") else rec.get("actor_name", "Unattributed")
        plat = rec.platform if hasattr(rec, "platform") else rec.get("platform", "Unknown")
        c = int(labels[i])
        core = is_core_flags[i] if is_core_flags else None
        d = distances_to_centers[i] if distances_to_centers else 0.0

        raw_f = {feature_names[j]: float(X_raw[i, j]) for j in range(len(feature_names))}

        assignments.append(ClusterAssignment(
            persona_id=p_id,
            handle=h,
            actor_name=act,
            platform=plat,
            cluster=c,
            is_core=core,
            distance_to_center=d,
            features=raw_f
        ))

    # Build cluster summaries
    centroids_arr = km.cluster_centers_ if algorithm == "kmeans" else None
    summaries = generate_cluster_summaries(
        dataset=dataset,
        labels=labels,
        medoid_indices=medoid_indices,
        centroids=centroids_arr,
        X_scaled=X_scaled
    )

    return ClusteringResponse(
        algorithm=algorithm,
        n_clusters=len(np.unique(labels)),
        distance_metric=metric,
        scaling_method=req.scaling_method,
        inertia=round(inertia, 2) if inertia is not None else None,
        silhouette_score=silhouette,
        davies_bouldin_index=db_index,
        calinski_harabasz_index=ch_index,
        cluster_centers=cluster_centers,
        medoids=medoids,
        assignments=assignments,
        cluster_summaries=summaries,
        feature_names=feature_names
    )


# ---------------------------------------------------------------------------
# SIH 2026 Proposed Actor Groups Engine
# ---------------------------------------------------------------------------

def generate_proposed_actor_groups(req: ProposedActorGroupsRequest) -> ProposedActorGroupsResponse:
    """
    SIH 2026 Core Workflow (SIH26151):
    Groups anonymous handles by writing style and behavioral signature WITHOUT identity labels.
    Generates proposed actor groups with granular forensic evidence breakdown, confidence ratings,
    and investigator review status.
    """
    dataset = req.dataset
    n_samples = len(dataset)
    if n_samples < 2:
        return ProposedActorGroupsResponse(
            algorithm=req.algorithm,
            feature_subset=req.feature_subset,
            n_groups=0,
            groups=[],
            unassigned_outliers=[]
        )

    # 1. Unsupervised feature extraction (NO identity labels used as features)
    X_raw, feature_names = extract_feature_matrix(dataset, feature_subset=req.feature_subset)
    X_scaled = scale_features(X_raw, method=req.scaling_method)

    metric = req.distance_metric.lower()
    algo = req.algorithm.lower()
    k = min(req.n_clusters, max(2, n_samples - 1))

    dist_matrix = compute_distance_matrix(X_scaled, metric=metric)

    # 2. Fit clustering model
    if algo == "kmeans":
        X_in = normalize_l2(X_scaled) if metric == "cosine" else X_scaled
        km = KMeans(n_clusters=k, init="k-means++", n_init=10, random_state=42)
        labels = km.fit_predict(X_in)
        centers = km.cluster_centers_
    elif algo == "kmedoids":
        labels, medoid_indices, _ = run_kmedoids_pam(dist_matrix, n_clusters=k, random_state=42)
        centers = X_scaled[medoid_indices]
    elif algo == "dbscan":
        db_metric = "cityblock" if metric == "manhattan" else ("cosine" if metric == "cosine" else "euclidean")
        db = DBSCAN(eps=0.8, min_samples=2, metric=db_metric)
        labels = db.fit_predict(X_scaled)
        centers = None
    else:  # hierarchical
        link = "complete"
        agg_metric = "euclidean" if metric == "euclidean" else ("cityblock" if metric == "manhattan" else "cosine")
        agg = AgglomerativeClustering(n_clusters=k, metric=agg_metric, linkage=link)
        labels = agg.fit_predict(X_scaled)
        centers = None

    unique_clusters = sorted([c for c in set(labels) if c != -1])
    unassigned = [
        dataset[i].handle for i in range(n_samples) if labels[i] == -1
    ]

    proposed_groups: List[ProposedActorGroup] = []

    for c in unique_clusters:
        indices = np.where(labels == c)[0]
        group_records = [dataset[i] for i in indices]
        member_count = len(indices)

        # Centroid distance
        c_distances = []
        if centers is not None and c < len(centers):
            centroid = centers[c].reshape(1, -1)
            pts = X_scaled[indices]
            dists = cdist(pts, centroid, metric="euclidean").flatten()
            c_distances = [float(d) for d in dists]
        else:
            c_distances = [0.0] * member_count

        members: List[ProposedActorGroupMember] = []
        for idx_pos, i in enumerate(indices):
            r = dataset[i]
            members.append(ProposedActorGroupMember(
                persona_id=r.persona_id if hasattr(r, "persona_id") else r.get("persona_id", str(i)),
                handle=r.handle if hasattr(r, "handle") else r.get("handle", f"Persona_{i}"),
                platform=r.platform if hasattr(r, "platform") else r.get("platform", "Unknown"),
                reputation_score=float(r.reputation_score if hasattr(r, "reputation_score") else r.get("reputation_score", 0.0)),
                distance_to_centroid=round(c_distances[idx_pos], 3) if idx_pos < len(c_distances) else 0.0
            ))

        # Intra-group similarity
        if member_count > 1:
            sub_dists = dist_matrix[np.ix_(indices, indices)]
            upper_tri = sub_dists[np.triu_indices(member_count, k=1)]
            mean_dist = float(np.mean(upper_tri)) if len(upper_tri) > 0 else 0.0
            # Normalize to 0-100% similarity score
            sim_score = max(35.0, min(99.0, round(100.0 * (1.0 / (1.0 + mean_dist * 0.4)), 1)))
        else:
            sim_score = 60.0

        # Extract writing style evidence
        writing_evidence = []
        ttr_vals = [r.features.get("ttr", 0.7) for r in group_records if hasattr(r, "features") and "ttr" in r.features]
        yule_vals = [r.features.get("yules_k", 30.0) for r in group_records if hasattr(r, "features") and "yules_k" in r.features]
        punct_vals = [r.features.get("punctuation_rate", 0.05) for r in group_records if hasattr(r, "features") and "punctuation_rate" in r.features]
        smiley_vals = [r.features.get("slavic_smiley_rate", 0.0) for r in group_records if hasattr(r, "features") and "slavic_smiley_rate" in r.features]

        if ttr_vals:
            avg_ttr = float(np.mean(ttr_vals))
            writing_evidence.append(f"Type-Token Ratio (TTR): {avg_ttr:.2f} (Vocabulary Diversity)")
        if yule_vals:
            avg_yule = float(np.mean(yule_vals))
            richness = "High" if avg_yule > 40 else ("Moderate" if avg_yule > 25 else "Low")
            writing_evidence.append(f"Yule's Characteristic K: {avg_yule:.1f} ({richness} Vocabulary Richness)")
        if punct_vals:
            avg_p = float(np.mean(punct_vals))
            writing_evidence.append(f"Punctuation Density: {avg_p * 100:.1f}% per token")
        if smiley_vals and np.mean(smiley_vals) > 0.02:
            writing_evidence.append("Slavic bracket smiley signature detected (e.g. '))', ')))')")

        # Extract behavioral evidence
        behav_evidence = []
        tz_vals = [r.features.get("active_timezone_offset", 0.0) for r in group_records if hasattr(r, "features") and "active_timezone_offset" in r.features]
        infra_vals = [r.features.get("infrastructure_count", 0.0) for r in group_records if hasattr(r, "features") and "infrastructure_count" in r.features]
        id_vals = [r.features.get("identifier_count", 0.0) for r in group_records if hasattr(r, "features") and "identifier_count" in r.features]
        platforms = list(set([m.platform for m in members]))

        if tz_vals:
            avg_tz = float(np.mean(tz_vals))
            sign = "+" if avg_tz >= 0 else ""
            behav_evidence.append(f"Primary Operating Timezone: UTC{sign}{avg_tz:.1f}")
        behav_evidence.append(f"Cross-Platform Footprint: {', '.join(platforms)}")
        if infra_vals:
            total_infra = int(sum(infra_vals))
            behav_evidence.append(f"Correlated Infrastructure Indicators: {total_infra} hidden service endpoints")
        if id_vals:
            total_id = int(sum(id_vals))
            behav_evidence.append(f"Associated Digital Identifiers: {total_id} addresses / PGP subkeys")

        # Confidence level
        if sim_score >= 80.0 and member_count >= 3:
            conf = "HIGH"
        elif sim_score >= 60.0 and member_count >= 2:
            conf = "MEDIUM"
        else:
            conf = "LOW"

        # Forensic explanation
        tz_str = f"UTC{'+' if np.mean(tz_vals) >= 0 else ''}{np.mean(tz_vals):.0f}" if tz_vals else "UTC+0"
        yule_str = f"{np.mean(yule_vals):.1f}" if yule_vals else "35.0"
        ttr_str = f"{np.mean(ttr_vals):.2f}" if ttr_vals else "0.72"

        explanation = (
            f"Unsupervised clustering identified high statistical alignment among {member_count} dark-web handles "
            f"across {len(platforms)} platform(s) ({', '.join(platforms)}). "
            f"Key indicators include coherent stylometric syntax (Yule's K={yule_str}, TTR={ttr_str}) "
            f"and aligned diurnal activity in {tz_str}. "
            f"Intra-group similarity is measured at {sim_score}%. "
            f"This grouping is proposed as a candidate multi-platform threat actor association requiring human investigator verification."
        )

        proposed_groups.append(ProposedActorGroup(
            group_id=f"ACTOR-GRP-{c + 1:03d}",
            cluster_id=c,
            member_count=member_count,
            members=members,
            intra_group_similarity=sim_score,
            confidence_level=conf,
            writing_style_evidence=writing_evidence,
            behavioral_evidence=behav_evidence,
            forensic_explanation=explanation,
            review_status="Proposed association — requires investigator verification"
        ))

    return ProposedActorGroupsResponse(
        algorithm=algo,
        feature_subset=req.feature_subset,
        n_groups=len(proposed_groups),
        groups=proposed_groups,
        unassigned_outliers=unassigned
    )
