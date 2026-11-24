from typing import List, Dict, Any, Optional, Literal
from pydantic import BaseModel, Field

class PersonaFeatureRecord(BaseModel):
    persona_id: str
    handle: str
    actor_id: Optional[str] = None
    actor_name: Optional[str] = "Unattributed"
    platform: Optional[str] = "Unknown"
    reputation_score: Optional[float] = 0.0
    features: Dict[str, float] = Field(default_factory=dict)
    metadata: Optional[Dict[str, Any]] = Field(default_factory=dict)

# ---------------------------------------------------------------------------
# Clustering Schemas
# ---------------------------------------------------------------------------
class ClusteringRequest(BaseModel):
    algorithm: Literal["kmeans", "kmedoids", "hierarchical", "dbscan"] = "kmeans"
    n_clusters: int = Field(default=4, ge=1, le=20)
    distance_metric: Literal["euclidean", "manhattan", "cosine"] = "euclidean"
    scaling_method: Literal["standard", "minmax", "robust", "none"] = "standard"
    init: Literal["k-means++", "random"] = "k-means++"
    linkage: Literal["ward", "complete", "average", "single"] = "complete"
    eps: float = Field(default=0.8, gt=0.0)
    min_samples: int = Field(default=3, ge=1)
    max_iter: int = Field(default=300, ge=10)
    feature_subset: Optional[str] = "all"
    dataset: List[PersonaFeatureRecord]

class ClusterAssignment(BaseModel):
    persona_id: str
    handle: str
    actor_name: Optional[str]
    platform: Optional[str]
    cluster: int
    is_core: Optional[bool] = None
    distance_to_center: Optional[float] = None
    features: Dict[str, float]

class ClusterSummary(BaseModel):
    cluster_id: int
    size: int
    percentage: float
    predominant_actor: str
    predominant_platform: str
    avg_reputation: float
    exemplar_handle: str

class ClusteringResponse(BaseModel):
    algorithm: str
    n_clusters: int
    distance_metric: str
    scaling_method: str
    inertia: Optional[float] = None
    silhouette_score: Optional[float] = None
    davies_bouldin_index: Optional[float] = None
    calinski_harabasz_index: Optional[float] = None
    cluster_centers: Optional[List[Dict[str, float]]] = None
    medoids: Optional[List[str]] = None
    assignments: List[ClusterAssignment]
    cluster_summaries: List[ClusterSummary]
    feature_names: List[str]

# ---------------------------------------------------------------------------
# Dimensionality Reduction Schemas
# ---------------------------------------------------------------------------
class DimensionalityRequest(BaseModel):
    algorithm: Literal["pca", "tsne", "both"] = "both"
    n_components: int = Field(default=2, ge=2, le=3)
    perplexity: float = Field(default=15.0, ge=2.0)
    learning_rate: float = Field(default=200.0, ge=10.0)
    n_iter: int = Field(default=1000, ge=250)
    distance_metric: Literal["euclidean", "manhattan", "cosine"] = "euclidean"
    scaling_method: Literal["standard", "minmax", "robust", "none"] = "standard"
    cluster_algorithm: Literal["kmeans", "kmedoids", "hierarchical", "dbscan"] = "kmeans"
    n_clusters: int = Field(default=4, ge=1, le=20)
    dataset: List[PersonaFeatureRecord]

class PointCoordinates(BaseModel):
    persona_id: str
    handle: str
    actor_name: str
    platform: str
    cluster: int
    reputation_score: float
    pca_x: Optional[float] = None
    pca_y: Optional[float] = None
    pca_z: Optional[float] = None
    tsne_x: Optional[float] = None
    tsne_y: Optional[float] = None
    tsne_z: Optional[float] = None
    hover_summary: str
    raw_features: Dict[str, float]

class ExplainedVarianceData(BaseModel):
    component: int
    variance_ratio: float
    cumulative_ratio: float

class DimensionalityResponse(BaseModel):
    algorithm: str
    n_components: int
    distance_metric: str
    scaling_method: str
    explained_variance: Optional[List[ExplainedVarianceData]] = None
    total_explained_variance: Optional[float] = None
    pca_loadings: Optional[Dict[str, List[float]]] = None
    points: List[PointCoordinates]
    clusters: List[ClusterSummary]

# ---------------------------------------------------------------------------
# Validation Schemas
# ---------------------------------------------------------------------------
class ValidationRequest(BaseModel):
    algorithm: Literal["kmeans", "kmedoids", "hierarchical"] = "kmeans"
    min_k: int = Field(default=2, ge=2)
    max_k: int = Field(default=8, le=15)
    distance_metric: Literal["euclidean", "manhattan", "cosine"] = "euclidean"
    scaling_method: Literal["standard", "minmax", "robust", "none"] = "standard"
    linkage: Literal["ward", "complete", "average", "single"] = "complete"
    dataset: List[PersonaFeatureRecord]

class KMetricStep(BaseModel):
    k: int
    inertia: float
    silhouette_score: float
    davies_bouldin_index: float

class SampleSilhouette(BaseModel):
    persona_id: str
    handle: str
    cluster: int
    silhouette_value: float

class ValidationResponse(BaseModel):
    algorithm: str
    distance_metric: str
    scaling_method: str
    elbow_curve: List[KMetricStep]
    optimal_k_elbow: int
    optimal_k_silhouette: int
    optimal_k_davies_bouldin: int
    recommended_k: int
    current_k_silhouette: float
    current_k_davies_bouldin: float
    sample_silhouettes: List[SampleSilhouette]
    explanation: str

# ---------------------------------------------------------------------------
# Anomaly Detection Schemas
# ---------------------------------------------------------------------------
class AnomalyRequest(BaseModel):
    algorithm: Literal["isolation_forest", "lof", "both"] = "both"
    contamination: float = Field(default=0.1, gt=0.0, le=0.5)
    n_estimators: int = Field(default=100, ge=10)
    n_neighbors: int = Field(default=10, ge=2)
    distance_metric: Literal["euclidean", "manhattan", "cosine"] = "euclidean"
    scaling_method: Literal["standard", "minmax", "robust", "none"] = "standard"
    dataset: List[PersonaFeatureRecord]

class AnomalyRecord(BaseModel):
    persona_id: str
    handle: str
    actor_name: str
    platform: str
    reputation_score: float
    is_anomaly: bool
    anomaly_score: float  # Normalized 0.0 (normal) to 1.0 (highly anomalous)
    method: str
    contributing_reasons: List[str]
    features: Dict[str, float]

class AnomalyResponse(BaseModel):
    algorithm: str
    contamination: float
    total_samples: int
    anomaly_count: int
    anomaly_percentage: float
    anomalies: List[AnomalyRecord]
    normal_records: List[AnomalyRecord]
    threshold_score: float

# ---------------------------------------------------------------------------
# SIH 2026 (SIH26151) Benchmark & Proposed Actor Groups Schemas
# ---------------------------------------------------------------------------
class SIHBenchmarkRequest(BaseModel):
    algorithm: Literal["kmeans", "kmedoids", "hierarchical", "dbscan"] = "kmeans"
    n_clusters: int = Field(default=10, ge=2, le=30)
    distance_metric: Literal["euclidean", "manhattan", "cosine"] = "euclidean"
    scaling_method: Literal["standard", "minmax", "robust", "none"] = "standard"
    init: Literal["k-means++", "random"] = "k-means++"
    linkage: Literal["ward", "complete", "average", "single"] = "complete"
    eps: float = Field(default=0.8, gt=0.0)
    min_samples: int = Field(default=2, ge=1)
    dataset: List[PersonaFeatureRecord]

class SIHModelEvaluation(BaseModel):
    model_id: str
    model_name: str
    feature_count: int
    pairwise_precision: float
    pairwise_recall: float
    pairwise_f1: float
    cluster_purity: float
    linked_account_recall: float
    true_positive_pairs: int
    false_positive_pairs: int
    false_negative_pairs: int
    total_linked_pairs: int
    clusters_formed: int
    notes: str
    precision_defined: bool = True

class SIHBenchmarkResponse(BaseModel):
    benchmark_timestamp: str
    total_handles: int
    known_linked_pairs: int
    evaluations: List[SIHModelEvaluation]
    best_model: str
    summary_findings: str

class ProposedActorGroupMember(BaseModel):
    persona_id: str
    handle: str
    platform: str
    reputation_score: float
    distance_to_centroid: Optional[float] = None

class ProposedActorGroup(BaseModel):
    group_id: str
    cluster_id: int
    member_count: int
    members: List[ProposedActorGroupMember]
    intra_group_similarity: float
    confidence_level: Literal["HIGH", "MEDIUM", "LOW"]
    writing_style_evidence: List[str]
    behavioral_evidence: List[str]
    forensic_explanation: str
    review_status: str = "Proposed association — requires investigator verification"

class ProposedActorGroupsRequest(BaseModel):
    algorithm: Literal["kmeans", "kmedoids", "hierarchical", "dbscan"] = "kmeans"
    n_clusters: int = Field(default=10, ge=2, le=30)
    distance_metric: Literal["euclidean", "manhattan", "cosine"] = "euclidean"
    scaling_method: Literal["standard", "minmax", "robust", "none"] = "standard"
    feature_subset: Literal["all", "stylometry", "behavior"] = "all"
    dataset: List[PersonaFeatureRecord]

class ProposedActorGroupsResponse(BaseModel):
    algorithm: str
    feature_subset: str
    n_groups: int
    groups: List[ProposedActorGroup]
    unassigned_outliers: List[str]
