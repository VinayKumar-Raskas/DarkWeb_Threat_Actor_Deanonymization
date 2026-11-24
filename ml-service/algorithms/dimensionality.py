from typing import List, Dict, Any, Optional
import numpy as np
from sklearn.decomposition import PCA
from sklearn.manifold import TSNE
from sklearn.cluster import KMeans

from .preprocessing import extract_feature_matrix, scale_features, normalize_l2
from .clustering import generate_cluster_summaries, perform_clustering
from models.schemas import (
    DimensionalityRequest,
    DimensionalityResponse,
    PointCoordinates,
    ExplainedVarianceData,
    ClusteringRequest,
)

def perform_dimensionality_reduction(req: DimensionalityRequest) -> DimensionalityResponse:
    """
    Computes PCA, t-SNE, or both side-by-side on the exact same dataset,
    with consistent cluster coloring and rich hover metadata.
    """
    dataset = req.dataset
    n_samples = len(dataset)
    if n_samples == 0:
        raise ValueError("Cannot perform dimensionality reduction on an empty dataset.")

    # 1. Extract and scale features
    X_raw, feature_names = extract_feature_matrix(dataset)
    X_scaled = scale_features(X_raw, method=req.scaling_method)

    # 2. Compute cluster assignments for coloring points
    effective_k = min(req.n_clusters, n_samples)
    if effective_k < 1:
        effective_k = 1

    cluster_req = ClusteringRequest(
        algorithm=req.cluster_algorithm,
        n_clusters=effective_k,
        distance_metric=req.distance_metric,
        scaling_method=req.scaling_method,
        dataset=dataset
    )
    clustering_res = perform_clustering(cluster_req)
    cluster_labels = [a.cluster for a in clustering_res.assignments]

    # 3. PCA Projection
    n_pca_components = min(req.n_components, X_scaled.shape[1], n_samples)
    pca = PCA(n_components=n_pca_components, random_state=42)
    pca_coords = pca.fit_transform(X_scaled)

    # Pad with zeros if fewer components returned
    pca_full = np.zeros((n_samples, 3))
    for c in range(pca_coords.shape[1]):
        pca_full[:, c] = pca_coords[:, c]

    # Explained variance data
    explained_variance_list: List[ExplainedVarianceData] = []
    cumulative = 0.0
    for idx, var in enumerate(pca.explained_variance_ratio_):
        cumulative += float(var)
        explained_variance_list.append(ExplainedVarianceData(
            component=idx + 1,
            variance_ratio=round(float(var), 4),
            cumulative_ratio=round(cumulative, 4)
        ))

    total_var = round(cumulative, 4)

    # PCA feature loadings
    pca_loadings: Dict[str, List[float]] = {}
    for i, name in enumerate(feature_names):
        loadings = [round(float(pca.components_[c, i]), 4) for c in range(n_pca_components)]
        pca_loadings[name] = loadings

    # 4. t-SNE Projection
    # Clamp perplexity strictly < n_samples
    clamped_perplexity = max(1.0, min(float(req.perplexity), float(n_samples - 1.0)))
    if clamped_perplexity < 1.0:
        clamped_perplexity = 1.0

    tsne_metric = "cityblock" if req.distance_metric == "manhattan" else (
        "cosine" if req.distance_metric == "cosine" else "euclidean"
    )

    n_tsne_components = min(req.n_components, 3)

    # For cosine metric, ensure positive distances or L2 normalized inputs
    X_tsne_input = normalize_l2(X_scaled) if req.distance_metric == "cosine" else X_scaled

    try:
        tsne = TSNE(
            n_components=n_tsne_components,
            perplexity=clamped_perplexity,
            learning_rate=req.learning_rate,
            max_iter=req.n_iter,
            metric="euclidean" if req.distance_metric == "cosine" else tsne_metric,
            random_state=42,
            init="pca" if n_samples > 10 else "random"
        )
        tsne_coords = tsne.fit_transform(X_tsne_input)
    except Exception:
        # Fallback with random initialization if PCA init encounters rank deficiency
        tsne = TSNE(
            n_components=n_tsne_components,
            perplexity=clamped_perplexity,
            learning_rate=req.learning_rate,
            max_iter=req.n_iter,
            metric="euclidean",
            random_state=42,
            init="random"
        )
        tsne_coords = tsne.fit_transform(X_tsne_input)

    tsne_full = np.zeros((n_samples, 3))
    for c in range(tsne_coords.shape[1]):
        tsne_full[:, c] = tsne_coords[:, c]

    # 5. Build Unified Points
    points: List[PointCoordinates] = []
    for i in range(n_samples):
        rec = dataset[i]
        p_id = rec.persona_id if hasattr(rec, "persona_id") else rec.get("persona_id", str(i))
        h = rec.handle if hasattr(rec, "handle") else rec.get("handle", f"Persona_{i}")
        act = rec.actor_name if hasattr(rec, "actor_name") else rec.get("actor_name", "Unattributed")
        plat = rec.platform if hasattr(rec, "platform") else rec.get("platform", "Unknown")
        rep = float((rec.reputation_score if hasattr(rec, "reputation_score") else rec.get("reputation_score", 0.0)) or 0.0)
        c = cluster_labels[i]

        raw_f = {feature_names[j]: float(X_raw[i, j]) for j in range(len(feature_names))}

        # Construct informative hover summary
        hover_summary = (
            f"<b>Handle:</b> {h}<br>"
            f"<b>Actor:</b> {act}<br>"
            f"<b>Platform:</b> {plat}<br>"
            f"<b>Cluster:</b> {c}<br>"
            f"<b>Reputation:</b> {rep:.1f}<br>"
            f"<b>TTR:</b> {raw_f.get('ttr', 0.0):.2f} | <b>Yule's K:</b> {raw_f.get('yules_k', 0.0):.1f}"
        )

        points.append(PointCoordinates(
            persona_id=p_id,
            handle=h,
            actor_name=act,
            platform=plat,
            cluster=c,
            reputation_score=rep,
            pca_x=round(float(pca_full[i, 0]), 4),
            pca_y=round(float(pca_full[i, 1]), 4),
            pca_z=round(float(pca_full[i, 2]), 4) if req.n_components == 3 else None,
            tsne_x=round(float(tsne_full[i, 0]), 4),
            tsne_y=round(float(tsne_full[i, 1]), 4),
            tsne_z=round(float(tsne_full[i, 2]), 4) if req.n_components == 3 else None,
            hover_summary=hover_summary,
            raw_features=raw_f
        ))

    return DimensionalityResponse(
        algorithm=req.algorithm,
        n_components=req.n_components,
        distance_metric=req.distance_metric,
        scaling_method=req.scaling_method,
        explained_variance=explained_variance_list,
        total_explained_variance=total_var,
        pca_loadings=pca_loadings,
        points=points,
        clusters=clustering_res.cluster_summaries
    )
