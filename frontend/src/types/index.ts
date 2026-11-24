export interface ActorSummary {
  id: string;
  canonicalName: string;
  threatCategory: string;
  primaryMotive: string;
  status: string;
  overallConfidenceScore: number;
  personaCount: number;
  associatedHandles: string[];
  lastObservedAt: string | null;
}

export interface PersonaSummary {
  id: string;
  handle: string;
  platform: string;
  status: string;
  reputationScore: number;
  activityTimezoneEstimated: string | null;
  identifierCount: number;
  infrastructureCount: number;
  firstSeenAt: string | null;
  lastSeenAt: string | null;
}

export interface Identifier {
  id: string;
  type: string;
  value: string;
  metadata: string | null;
  isVerified: boolean;
  firstSeenAt: string | null;
}

export interface Infrastructure {
  id: string;
  type: string;
  value: string;
  ipAddress: string | null;
  asn: string | null;
  sslCertFingerprint: string | null;
  isLive: boolean;
  lastScannedAt: string | null;
}

export interface StylometricSample {
  id: string;
  sampleTitle: string;
  rawText: string;
  tokenCount: number;
  lexicalMetrics: string | null;
  collectedAt: string | null;
}

export interface TimelineEvent {
  id: string;
  personaId: string | null;
  personaHandle: string | null;
  actorCanonicalName: string | null;
  eventType: string;
  title: string;
  description: string;
  sourceReference: string | null;
  eventTimestamp: string;
  severity: 'INFO' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export interface ActorDetail {
  id: string;
  canonicalName: string;
  threatCategory: string;
  primaryMotive: string;
  status: string;
  overallConfidenceScore: number;
  summary: string;
  firstObservedAt: string | null;
  lastObservedAt: string | null;
  personas: PersonaSummary[];
  identifiers: Identifier[];
  infrastructure: Infrastructure[];
  recentTimeline: TimelineEvent[];
}

export interface PersonaDetail {
  id: string;
  actorId: string | null;
  actorCanonicalName: string | null;
  handle: string;
  platform: string;
  reputationScore: number;
  status: string;
  activityTimezoneEstimated: string | null;
  firstSeenAt: string | null;
  lastSeenAt: string | null;
  identifiers: Identifier[];
  infrastructure: Infrastructure[];
  stylometricSamples: StylometricSample[];
  timelineEvents: TimelineEvent[];
}

export interface SearchResult {
  resultType: 'ACTOR' | 'PERSONA' | 'IDENTIFIER' | 'INFRASTRUCTURE';
  entityId: string;
  displayName: string;
  secondaryText?: string | null;
  actorId?: string | null;
  actorName?: string | null;
  personaId?: string | null;
  personaHandle?: string | null;
  handle?: string | null;
  category?: string | null;
  confidence?: number | null;
  confidenceScore?: number | null;
  lastObservedAt?: string | null;
  metadataSnippet?: string | null;
  metadata?: Record<string, any>;
}

export interface GraphNode {
  id: string;
  label: string;
  type: 'ACTOR' | 'PERSONA' | 'IDENTIFIER' | 'INFRASTRUCTURE' | 'EVIDENCE';
  subType: string | null;
  data: Record<string, any>;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  relationship: 'CONTROLS' | 'USES_IDENTIFIER' | 'OPERATES_INFRASTRUCTURE' | 'MIGRATED_TO';
  confidence: number | null;
  data: Record<string, any>;
}

export interface RelationshipGraph {
  actorId: string;
  actorName: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface EvidenceItem {
  id: string;
  factorCategory: 'IDENTIFIER' | 'STYLOMETRY' | 'BEHAVIOR' | 'INFRASTRUCTURE';
  title: string;
  contributionPoints: number;
  details: string;
  evidenceSnippet: string | null;
  source: string | null;
  sourceReliability: string | null;
  observedAt: string | null;
}

export interface LinkageAnalysis {
  id: string;
  sourcePersonaId: string;
  sourcePersonaHandle: string;
  sourcePersonaPlatform: string;
  targetPersonaId: string;
  targetPersonaHandle: string;
  targetPersonaPlatform: string;
  attributionScore: number;
  confidenceLevel: 'VERY_HIGH' | 'HIGH' | 'MODERATE' | 'LOW';
  identifierScore: number;
  stylometricScore: number;
  behavioralScore: number;
  infrastructureScore: number;
  aiExplanationSummary: string | null;
  analystReviewStatus: string;
  computedAt: string;
  evidenceItems: EvidenceItem[];
  sourceSampleCount?: number;
  targetSampleCount?: number;
  sourceTimelineEventCount?: number;
  targetTimelineEventCount?: number;
  missingEvidenceLayers?: string[];
  dataSourceSummary?: string;
  lastDataCollectionTime?: string;
}

export interface StylometricFeatures {
  ttr: number;
  yulesK: number;
  avgSentenceLength: number;
  avgWordLength: number;
  punctuationFrequency: number;
  functionWordRatio: number;
  smileyPatternFrequency: number;
  totalTokens: number;
  uniqueTokens: number;
  totalSentences: number;
}

export interface StylometricComparison {
  sourcePersonaId: string | null;
  targetPersonaId: string | null;
  sourceFeatures: StylometricFeatures;
  targetFeatures: StylometricFeatures;
  ttrSimilarity: number;
  yulesKSimilarity: number;
  charTrigramSimilarity: number;
  punctuationSimilarity: number;
  sentenceLengthSimilarity: number;
  wordLengthSimilarity: number;
  smileySimilarity: number;
  functionWordSimilarity: number;
  overallStylometricScore: number;
  analysisDetails: string;
}

export interface PageResponse<T> {
  content: T[];
  pageNumber: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface DashboardStats {
  totalThreatActors: number;
  trackedPersonas: number;
  activeInvestigations: number;
  highConfidenceLinkages: number;
  monitoredIdentifiers: number;
  activeInfrastructure: number;
  categoryDistribution: Record<string, number>;
}


// ---------------------------------------------------------------------------
// Machine Learning & Dimensionality Reduction Types
// ---------------------------------------------------------------------------

export interface PersonaFeatureRecord {
  persona_id: string;
  handle: string;
  actor_id?: string | null;
  actor_name?: string | null;
  platform?: string | null;
  reputation_score?: number;
  features: Record<string, number>;
  metadata?: Record<string, any>;
}

export interface ClusterAssignment {
  persona_id: string;
  handle: string;
  actor_name: string;
  platform: string;
  cluster: number;
  is_core?: boolean | null;
  distance_to_center?: number | null;
  features: Record<string, number>;
}

export interface ClusterSummary {
  cluster_id: number;
  size: number;
  percentage: number;
  predominant_actor: string;
  predominant_platform: string;
  avg_reputation: number;
  exemplar_handle: string;
}

export interface ClusteringResult {
  algorithm: string;
  n_clusters: number;
  distance_metric: string;
  scaling_method: string;
  inertia?: number | null;
  silhouette_score?: number | null;
  davies_bouldin_index?: number | null;
  calinski_harabasz_index?: number | null;
  total_samples?: number;
  assignments: ClusterAssignment[];
  cluster_summaries: ClusterSummary[];
  feature_names: string[];
  db_record_id?: string;
  run_id?: string;
  proposed_groups?: ProposedActorGroup[];
  executed_at?: string;
}

export interface PointCoordinates {
  persona_id: string;
  handle: string;
  actor_name: string;
  platform: string;
  cluster: number;
  reputation_score: number;
  pca_x: number;
  pca_y: number;
  pca_z?: number | null;
  tsne_x: number;
  tsne_y: number;
  tsne_z?: number | null;
  hover_summary: string;
  raw_features: Record<string, number>;
}

export interface ExplainedVarianceData {
  component: number;
  variance_ratio: number;
  cumulative_ratio: number;
}

export interface DimensionalityResult {
  algorithm: string;
  n_components: number;
  distance_metric: string;
  scaling_method: string;
  explained_variance?: ExplainedVarianceData[];
  total_explained_variance?: number;
  pca_loadings?: Record<string, number[]>;
  points: PointCoordinates[];
  clusters: ClusterSummary[];
}

export interface KMetricStep {
  k: number;
  inertia: number;
  silhouette_score: number;
  davies_bouldin_index: number;
}

export interface SampleSilhouette {
  persona_id: string;
  handle: string;
  cluster: number;
  silhouette_value: number;
}

export interface ValidationResult {
  algorithm: string;
  distance_metric: string;
  scaling_method: string;
  elbow_curve: KMetricStep[];
  optimal_k_elbow: number;
  optimal_k_silhouette: number;
  optimal_k_davies_bouldin: number;
  recommended_k: number;
  current_k_silhouette: number;
  current_k_davies_bouldin: number;
  sample_silhouettes: SampleSilhouette[];
  explanation: string;
}

export interface AnomalyRecord {
  persona_id: string;
  handle: string;
  actor_name: string;
  platform: string;
  reputation_score: number;
  is_anomaly: boolean;
  anomaly_score: number;
  method: string;
  contributing_reasons: string[];
  features: Record<string, number>;
}

export interface AnomalyResult {
  algorithm: string;
  contamination: number;
  total_samples: number;
  anomaly_count: number;
  anomaly_percentage: number;
  anomalies: AnomalyRecord[];
  normal_records: AnomalyRecord[];
  threshold_score: number;
  db_record_id?: string;
  executed_at?: string;
}

// ---------------------------------------------------------------------------
// External Threat Intelligence Types
// ---------------------------------------------------------------------------

export interface ExternalSyncHistoryRecord {
  id: string;
  sourceName: string;
  syncStatus: string;
  recordsSynced: number;
  durationMs: number;
  errorMessage?: string | null;
  lastSyncAt: string;
}

export interface SourceStatus {
  status: string;
  records: number;
  last_sync: string;
  auth_required: boolean;
  api_key_configured?: boolean;
  message?: string;
}

export interface ExternalIntelStatus {
  system_status: string;
  timestamp: string;
  sources: {
    ransomware_live: SourceStatus;
    alienvault_otx: SourceStatus;
    abuse_ch: SourceStatus;
    mitre_attack: SourceStatus;
  };
  recent_sync_logs: ExternalSyncHistoryRecord[];
}

export interface RansomwareGroup {
  name: string;
  captive_portal?: string;
  victim_count?: number;
  first_seen?: string;
  status?: string;
  locations?: string;
}

export interface MitreTactic {
  technique_id: string;
  technique_name: string;
  tactic: string;
  actors: string[];
}

// ============================================================
// SIH 2026 Problem Statement (SIH26151) Types
// ============================================================
export interface SIHModelEvaluation {
  model_id: string;
  model_name: string;
  feature_count: number;
  pairwise_precision: number;
  pairwise_recall: number;
  pairwise_f1: number;
  cluster_purity: number;
  linked_account_recall: number;
  true_positive_pairs: number;
  false_positive_pairs: number;
  false_negative_pairs: number;
  total_linked_pairs: number;
  clusters_formed: number;
  notes: string;
  precision_defined?: boolean;
}

export interface SIHBenchmarkResult {
  benchmark_timestamp: string;
  total_handles: number;
  known_linked_pairs: number;
  evaluations: SIHModelEvaluation[];
  best_model: string;
  summary_findings: string;
}

export interface ProposedActorGroupMember {
  persona_id: string;
  handle: string;
  platform: string;
  reputation_score: number;
  distance_to_centroid?: number;
}

export interface ProposedActorGroup {
  group_id: string;
  cluster_id: number;
  member_count: number;
  members: ProposedActorGroupMember[];
  intra_group_similarity: number;
  confidence_level: 'HIGH' | 'MEDIUM' | 'LOW';
  writing_style_evidence: string[];
  behavioral_evidence: string[];
  forensic_explanation: string;
  review_status: string;
}

export interface ProposedActorGroupsResult {
  algorithm: string;
  feature_subset: string;
  n_groups: number;
  groups: ProposedActorGroup[];
  unassigned_outliers: string[];
}

// ============================================================
// Phase 4-5: Research Dataset Import Types
// ============================================================
export interface DatasetRecord {
  handle: string;
  platform: string;
  post_text: string;
  post_timestamp?: string;
  technical_indicators?: string;
  external_reference?: string;
  is_demonstration?: boolean;
}

export interface DatasetImportResult {
  status: string;
  total_received: number;
  imported_count: number;
  duplicates_skipped: number;
  errors_count: number;
  sample_previews: DatasetRecord[];
  is_demonstration_data: boolean;
  message?: string;
}

// ============================================================
// Phase 7: Extended LinkageAnalysis with provenance fields
// ============================================================
export interface LinkagePersona {
  id: string;
  handle: string;
  platform: string;
}

// ============================================================
// Phase 10: External CTI Indicator
// ============================================================
export interface ExternalThreatIndicatorRecord {
  id: string;
  source_name: string;
  indicator_type: string;
  indicator_value: string;
  confidence: number;
  tags?: string;
  threat_actor_ref?: string;
  malware_family?: string;
  first_seen?: string;
  last_seen?: string;
  collected_at: string;
}
