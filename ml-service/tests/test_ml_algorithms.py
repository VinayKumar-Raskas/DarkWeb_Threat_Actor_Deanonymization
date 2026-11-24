import numpy as np
from models.schemas import (
    PersonaFeatureRecord,
    ClusteringRequest,
    DimensionalityRequest,
    ValidationRequest,
    AnomalyRequest,
    SIHBenchmarkRequest,
    ProposedActorGroupsRequest,
)
from algorithms import (
    extract_feature_matrix,
    scale_features,
    perform_clustering,
    perform_dimensionality_reduction,
    evaluate_clustering_metrics,
    detect_anomalies,
    evaluate_sih_benchmark,
    generate_proposed_actor_groups,
    extract_stylometric_features,
    extract_behavioral_features,
)

def create_synthetic_personas(count: int = 15):
    """Generates synthetic persona records with distinct feature clusters."""
    personas = []
    np.random.seed(42)

    for i in range(count):
        # Create 3 synthetic groups
        group = i % 3
        if group == 0:
            actor = "LockBit Syndicate"
            ttr = np.random.uniform(0.70, 0.85)
            yules_k = np.random.uniform(30.0, 45.0)
            smiley = np.random.uniform(0.05, 0.12)
            tz = 3.0
        elif group == 1:
            actor = "ShinyHunters Collective"
            ttr = np.random.uniform(0.50, 0.65)
            yules_k = np.random.uniform(15.0, 25.0)
            smiley = 0.0
            tz = -5.0
        else:
            actor = "BlackCat / ALPHV"
            ttr = np.random.uniform(0.60, 0.75)
            yules_k = np.random.uniform(22.0, 35.0)
            smiley = np.random.uniform(0.01, 0.04)
            tz = 2.0

        p = PersonaFeatureRecord(
            persona_id=f"persona-{i:03d}",
            handle=f"operator_{i}",
            actor_name=actor,
            platform="XSS.is" if group == 0 else ("Breached" if group == 1 else "Exploit.in"),
            reputation_score=float(np.random.uniform(50.0, 95.0)),
            features={
                "ttr": float(ttr),
                "yules_k": float(yules_k),
                "avg_sentence_len": float(np.random.uniform(8.0, 16.0)),
                "avg_word_len": float(np.random.uniform(4.0, 6.0)),
                "punctuation_rate": float(np.random.uniform(0.04, 0.09)),
                "slavic_smiley_rate": float(smiley),
                "active_timezone_offset": float(tz),
                "identifier_count": float(np.random.randint(1, 5)),
                "infrastructure_count": float(np.random.randint(1, 4))
            }
        )
        personas.append(p)
    return personas


def test_feature_extraction_and_scaling():
    dataset = create_synthetic_personas(10)
    X, names = extract_feature_matrix(dataset)
    assert X.shape[0] == 10
    assert X.shape[1] >= 8
    assert "ttr" in names

    X_scaled = scale_features(X, method="standard")
    assert X_scaled.shape == X.shape
    # Check approximately zero mean
    assert np.allclose(np.mean(X_scaled, axis=0), 0.0, atol=1e-5)


def test_raw_feature_extraction():
    text = "Hello to all members of the board! We are releasing the decryptor tool today. Contact via Tox or PGP key. )))"
    stylo = extract_stylometric_features(text)
    assert stylo["total_tokens"] > 10
    assert stylo["ttr"] > 0.0
    assert stylo["slavic_smiley_rate"] > 0.0

    timestamps = ["2026-08-14T10:00:00Z", "2026-08-14T14:30:00Z", "2026-08-15T09:15:00Z"]
    behav = extract_behavioral_features(timestamps, "UTC+3 (MSK)")
    assert behav["post_count"] == 3.0
    assert behav["active_timezone_offset"] == 3.0


def test_kmeans_clustering():
    dataset = create_synthetic_personas(15)
    req = ClusteringRequest(
        algorithm="kmeans",
        n_clusters=3,
        distance_metric="euclidean",
        scaling_method="standard",
        init="k-means++",
        dataset=dataset
    )
    res = perform_clustering(req)
    assert res.algorithm == "kmeans"
    assert res.n_clusters == 3
    assert len(res.assignments) == 15
    assert res.inertia is not None
    assert res.inertia >= 0.0
    assert len(res.cluster_summaries) == 3


def test_kmedoids_clustering():
    dataset = create_synthetic_personas(15)
    for metric in ["euclidean", "manhattan", "cosine"]:
        req = ClusteringRequest(
            algorithm="kmedoids",
            n_clusters=3,
            distance_metric=metric,
            scaling_method="standard",
            dataset=dataset
        )
        res = perform_clustering(req)
        assert res.algorithm == "kmedoids"
        assert res.n_clusters == 3
        assert len(res.assignments) == 15
        assert res.medoids is not None
        assert len(res.medoids) == 3


def test_hierarchical_clustering():
    dataset = create_synthetic_personas(12)
    req = ClusteringRequest(
        algorithm="hierarchical",
        n_clusters=3,
        linkage="complete",
        distance_metric="cosine",
        scaling_method="standard",
        dataset=dataset
    )
    res = perform_clustering(req)
    assert res.algorithm == "hierarchical"
    assert len(res.assignments) == 12


def test_dbscan_clustering():
    dataset = create_synthetic_personas(15)
    req = ClusteringRequest(
        algorithm="dbscan",
        eps=1.5,
        min_samples=2,
        dataset=dataset
    )
    res = perform_clustering(req)
    assert res.algorithm == "dbscan"
    assert len(res.assignments) == 15


def test_dimensionality_reduction_pca_and_tsne():
    dataset = create_synthetic_personas(15)
    req = DimensionalityRequest(
        algorithm="both",
        n_components=2,
        perplexity=5.0,
        cluster_algorithm="kmeans",
        n_clusters=3,
        dataset=dataset
    )
    res = perform_dimensionality_reduction(req)
    assert len(res.points) == 15
    for p in res.points:
        assert p.pca_x is not None
        assert p.pca_y is not None
        assert p.tsne_x is not None
        assert p.tsne_y is not None
        assert p.hover_summary != ""

    assert res.explained_variance is not None
    assert len(res.explained_variance) == 2
    assert res.total_explained_variance is not None


def test_cluster_validation_metrics():
    dataset = create_synthetic_personas(15)
    req = ValidationRequest(
        algorithm="kmeans",
        min_k=2,
        max_k=5,
        distance_metric="euclidean",
        scaling_method="standard",
        dataset=dataset
    )
    res = evaluate_clustering_metrics(req)
    assert len(res.elbow_curve) == 4  # k=2,3,4,5
    assert res.recommended_k in [2, 3, 4, 5]
    assert len(res.sample_silhouettes) == 15
    assert res.explanation != ""


def test_anomaly_detection():
    dataset = create_synthetic_personas(20)
    # Inject one distinct outlier
    outlier = PersonaFeatureRecord(
        persona_id="outlier-999",
        handle="rogue_synthetic_bot",
        actor_name="Rogue Operator",
        platform="Secret_Onion",
        reputation_score=99.0,
        features={
            "ttr": 0.99,
            "yules_k": 180.0,
            "avg_sentence_len": 90.0,
            "avg_word_len": 15.0,
            "punctuation_rate": 0.45,
            "slavic_smiley_rate": 0.50,
            "active_timezone_offset": 12.0,
            "identifier_count": 50.0,
            "infrastructure_count": 40.0
        }
    )
    dataset.append(outlier)

    req = AnomalyRequest(
        algorithm="both",
        contamination=0.1,
        dataset=dataset
    )
    res = detect_anomalies(req)
    assert res.total_samples == 21
    assert res.anomaly_count >= 1

    # Verify our extreme outlier is detected among top anomalies
    anom_handles = [a.handle for a in res.anomalies]
    assert "rogue_synthetic_bot" in anom_handles


def test_sih_benchmark_evaluation():
    dataset = create_synthetic_personas(18)
    req = SIHBenchmarkRequest(
        algorithm="kmeans",
        n_clusters=3,
        distance_metric="euclidean",
        scaling_method="standard",
        dataset=dataset
    )
    res = evaluate_sih_benchmark(req)
    assert res.total_handles == 18
    assert res.known_linked_pairs > 0
    assert len(res.evaluations) == 4

    model_ids = [m.model_id for m in res.evaluations]
    assert "exact_match" in model_ids
    assert "style_only" in model_ids
    assert "behavior_only" in model_ids
    assert "combined" in model_ids

    for m in res.evaluations:
        assert 0.0 <= m.pairwise_precision <= 1.0
        assert 0.0 <= m.pairwise_recall <= 1.0
        assert 0.0 <= m.pairwise_f1 <= 1.0
        assert 0.0 <= m.cluster_purity <= 1.0
        assert 0.0 <= m.linked_account_recall <= 1.0


def test_proposed_actor_groups_generation():
    dataset = create_synthetic_personas(15)
    req = ProposedActorGroupsRequest(
        algorithm="kmeans",
        n_clusters=3,
        distance_metric="euclidean",
        scaling_method="standard",
        feature_subset="all",
        dataset=dataset
    )
    res = generate_proposed_actor_groups(req)
    assert res.n_groups == 3
    assert len(res.groups) == 3

    for grp in res.groups:
        assert grp.group_id.startswith("ACTOR-GRP-")
        assert grp.member_count > 0
        assert len(grp.members) == grp.member_count
        assert 0.0 <= grp.intra_group_similarity <= 100.0
        assert grp.confidence_level in ("HIGH", "MEDIUM", "LOW")
        assert len(grp.writing_style_evidence) > 0
        assert len(grp.behavioral_evidence) > 0
        assert "investigator" in grp.review_status.lower()
