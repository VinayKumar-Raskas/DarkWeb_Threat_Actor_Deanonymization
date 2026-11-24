import {
  ActorDetail,
  ActorSummary,
  DashboardStats,
  EvidenceItem,
  LinkageAnalysis,
  PageResponse,
  PersonaDetail,
  RelationshipGraph,
  SearchResult,
  StylometricComparison,
  TimelineEvent,
  PersonaFeatureRecord,
  ClusteringResult,
  DimensionalityResult,
  ValidationResult,
  AnomalyResult,
  ExternalIntelStatus,
  SIHBenchmarkResult,
  ProposedActorGroupsResult,
  DatasetRecord,
  DatasetImportResult,
  LinkagePersona,
  ExternalThreatIndicatorRecord,
} from '@/types';

/**
 * Returns the backend API base URL.
 *
 * Local development:
 *   NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8080
 *
 * Production:
 *   NEXT_PUBLIC_API_BASE_URL=https://your-backend.onrender.com
 */
export function buildApiUrl(endpoint: string): string {
  const cleanEndpoint = endpoint.startsWith('/')
    ? endpoint
    : `/${endpoint}`;

  const baseUrl = (
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    'http://127.0.0.1:8080'
  ).replace(/\/+$/, '');

  return `${baseUrl}${cleanEndpoint}`;
}

/**
 * Generic API request helper.
 */
async function fetchJson<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const cleanEndpoint = endpoint.startsWith('/')
    ? endpoint
    : `/${endpoint}`;

  const primaryUrl = buildApiUrl(cleanEndpoint);

  try {
    const res = await fetch(primaryUrl, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    });

    if (!res.ok) {
      let errorDetail = res.statusText;
      try {
        const data = await res.json();
        errorDetail = data.message || data.error || res.statusText || 'Internal Server Error';
      } catch (_) {
        try {
          const txt = await res.text();
          if (txt && txt.trim().length > 0) errorDetail = txt.trim();
        } catch (_) {}
      }
      throw new Error(
        `API returned ${res.status}: ${errorDetail || 'Internal Server Error'}`
      );
    }

    return await res.json();
  } catch (primaryErr: any) {
    // Local-development fallback only.
    // Production uses NEXT_PUBLIC_API_BASE_URL directly.
    if (typeof window !== 'undefined') {
      const fallbackUrls = [
        `http://localhost:8080${cleanEndpoint}`,
        `http://127.0.0.1:8080${cleanEndpoint}`,
      ];

      for (const directUrl of fallbackUrls) {
        // Don't retry the same URL we already attempted.
        if (directUrl === primaryUrl) {
          continue;
        }

        try {
          const directRes = await fetch(directUrl, {
            ...options,
            headers: {
              'Content-Type': 'application/json',
              ...options?.headers,
            },
          });

          if (directRes.ok) {
            return await directRes.json();
          }
        } catch (_) {
          // Continue to next fallback URL.
        }
      }
    }

    console.warn(
      `API request failed for [${endpoint}]:`,
      primaryErr?.message || primaryErr
    );

    throw primaryErr;
  }
}

export const api = {
  // ============================================================
  // AUTH
  // ============================================================

  async login(credentials: {
    username: string;
    password?: string;
  }): Promise<{
    token: string;
    username: string;
    role: string;
    unit: string;
    classification: string;
  }> {
    return fetchJson('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  },

  // ============================================================
  // HEALTH
  // ============================================================

  async getHealth(): Promise<{
    status: string;
    service: string;
    aiArchitecture: any;
  }> {
    return fetchJson('/api/v1/health');
  },

  // ============================================================
  // DASHBOARD
  // ============================================================

  async getDashboardStats(): Promise<DashboardStats> {
    return fetchJson('/api/v1/dashboard/stats');
  },

  // ============================================================
  // THREAT ACTORS
  // ============================================================

  async getActors(params?: {
    page?: number;
    size?: number;
    sortBy?: string;
    direction?: string;
    category?: string;
    minConfidence?: number;
    q?: string;
  }): Promise<PageResponse<ActorSummary>> {
    const searchParams = new URLSearchParams();

    if (params?.page !== undefined) {
      searchParams.set('page', params.page.toString());
    }

    if (params?.size !== undefined) {
      searchParams.set('size', params.size.toString());
    }

    if (params?.sortBy) {
      searchParams.set('sortBy', params.sortBy);
    }

    if (params?.direction) {
      searchParams.set('direction', params.direction);
    }

    if (params?.category) {
      searchParams.set('category', params.category);
    }

    if (params?.minConfidence !== undefined) {
      searchParams.set('minConfidence', params.minConfidence.toString());
    }

    if (params?.q) {
      searchParams.set('q', params.q);
    }

    const qs = searchParams.toString();

    return fetchJson(
      `/api/v1/actors${qs ? `?${qs}` : ''}`
    );
  },

  async getActor(id: string): Promise<ActorDetail> {
    return fetchJson(`/api/v1/actors/${id}`);
  },

  async getActorRelationships(
    id: string
  ): Promise<RelationshipGraph> {
    return fetchJson(
      `/api/v1/actors/${id}/relationships`
    );
  },

  async getActorGraph(
    id: string
  ): Promise<RelationshipGraph> {
    return fetchJson(`/api/v1/graph/actor/${id}`);
  },

  async getActorTimeline(
    id: string,
    params?: {
      page?: number;
      size?: number;
    }
  ): Promise<PageResponse<TimelineEvent>> {
    const searchParams = new URLSearchParams();

    if (params?.page !== undefined) {
      searchParams.set(
        'page',
        params.page.toString()
      );
    }

    if (params?.size !== undefined) {
      searchParams.set(
        'size',
        params.size.toString()
      );
    }

    const qs = searchParams.toString();

    return fetchJson(
      `/api/v1/timeline/actor/${id}${qs ? `?${qs}` : ''
      }`
    );
  },

  // ============================================================
  // PERSONAS
  // ============================================================

  async getPersona(
    id: string
  ): Promise<PersonaDetail> {
    return fetchJson(`/api/v1/personas/${id}`);
  },

  async getPersonaTimeline(
    id: string,
    params?: {
      page?: number;
      size?: number;
    }
  ): Promise<PageResponse<TimelineEvent>> {
    const searchParams = new URLSearchParams();

    if (params?.page !== undefined) {
      searchParams.set(
        'page',
        params.page.toString()
      );
    }

    if (params?.size !== undefined) {
      searchParams.set(
        'size',
        params.size.toString()
      );
    }

    const qs = searchParams.toString();

    return fetchJson(
      `/api/v1/timeline/persona/${id}${qs ? `?${qs}` : ''
      }`
    );
  },

  // ============================================================
  // SEARCH
  // ============================================================

  async search(params: {
    query?: string;
    q?: string;
    type?: string;
    category?: string;
    page?: number;
    size?: number;
  }): Promise<SearchResult[]> {
    const searchParams = new URLSearchParams();

    const q = params.query || params.q || '';

    if (q) {
      searchParams.set('q', q);
    }

    if (params.type && params.type !== 'ALL') {
      searchParams.set('type', params.type);
    }

    if (params.category) {
      searchParams.set(
        'category',
        params.category
      );
    }

    if (params.page !== undefined) {
      searchParams.set(
        'page',
        params.page.toString()
      );
    }

    if (params.size !== undefined) {
      searchParams.set(
        'size',
        params.size.toString()
      );
    }

    const qs = searchParams.toString();

    const raw = await fetchJson<any>(
      `/api/v1/search${qs ? `?${qs}` : ''}`
    );

    const list: any[] = Array.isArray(raw)
      ? raw
      : raw?.content || [];

    return list.map((item) => ({
      ...item,

      confidenceScore:
        item.confidenceScore ??
        item.confidence ??
        null,

      confidence:
        item.confidence ??
        item.confidenceScore ??
        null,

      metadataSnippet:
        item.metadataSnippet ??
        item.secondaryText ??
        null,

      secondaryText:
        item.secondaryText ??
        item.metadataSnippet ??
        null,

      handle:
        item.handle ??
        item.personaHandle ??
        null,

      personaHandle:
        item.personaHandle ??
        item.handle ??
        null,
    }));
  },

  // ============================================================
  // LINKAGES
  // ============================================================

  async getLinkage(
    id: string
  ): Promise<LinkageAnalysis> {
    return fetchJson(`/api/v1/linkages/${id}`);
  },

  async getEvidence(
    linkageId: string
  ): Promise<EvidenceItem[]> {
    return fetchJson(
      `/api/v1/evidence/linkage/${linkageId}`
    );
  },

  // ============================================================
  // STYLOMETRY
  // ============================================================

  async compareStylometry(data: {
    sourcePersonaId?: string;
    targetPersonaId?: string;
    textA?: string;
    textB?: string;
  }): Promise<StylometricComparison> {
    return fetchJson(
      '/api/v1/stylometry/compare',
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );
  },

  // ============================================================
  // LINKAGE COMPUTATION
  // ============================================================

  async computeLinkage(data: {
    sourcePersonaId: string;
    targetPersonaId: string;
    includeAiExplanation?: boolean;
  }): Promise<LinkageAnalysis> {
    return fetchJson(
      '/api/v1/linkages/compute',
      {
        method: 'POST',
        body: JSON.stringify({
          ...data,
          includeAiExplanation:
            data.includeAiExplanation ?? true,
        }),
      }
    );
  },

  // ============================================================
  // EXPORT
  // ============================================================

  getExportUrl(
    format: 'pdf' | 'json' | 'csv',
    actorId: string
  ): string {
    return buildApiUrl(
      `/api/v1/export/${format}/${actorId}`
    );
  },

  // ============================================================
  // UNSUPERVISED MACHINE LEARNING & ANALYTICS
  // ============================================================

  async getPersonaFeatures(): Promise<PersonaFeatureRecord[]> {
    return fetchJson('/api/v1/ml/features');
  },

  async getLatestClusterRun(): Promise<ClusteringResult> {
    return fetchJson('/api/v1/ml/latest-run');
  },

  async getClusterRunById(id: string): Promise<ClusteringResult> {
    return fetchJson(`/api/v1/ml/runs/${id}`);
  },

  async runClustering(params: {
    algorithm?: string;
    feature_subset?: string;
    n_clusters?: number;
    distance_metric?: string;
    scaling_method?: string;
    init?: string;
    linkage?: string;
    eps?: number;
    min_samples?: number;
    dataset?: PersonaFeatureRecord[];
  }): Promise<ClusteringResult> {
    return fetchJson('/api/v1/ml/cluster', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  async runDimensionality(params: {
    algorithm?: string;
    n_components?: number;
    perplexity?: number;
    learning_rate?: number;
    n_iter?: number;
    distance_metric?: string;
    scaling_method?: string;
    cluster_algorithm?: string;
    n_clusters?: number;
    dataset?: PersonaFeatureRecord[];
  }): Promise<DimensionalityResult> {
    return fetchJson('/api/v1/ml/dimensionality', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  async runValidation(params: {
    algorithm?: string;
    min_k?: number;
    max_k?: number;
    distance_metric?: string;
    scaling_method?: string;
    linkage?: string;
    dataset?: PersonaFeatureRecord[];
  }): Promise<ValidationResult> {
    return fetchJson('/api/v1/ml/validation', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  async runAnomalyDetection(params: {
    algorithm?: string;
    contamination?: number;
    n_estimators?: number;
    n_neighbors?: number;
    distance_metric?: string;
    scaling_method?: string;
    dataset?: PersonaFeatureRecord[];
  }): Promise<AnomalyResult> {
    return fetchJson('/api/v1/ml/anomaly', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  // ============================================================
  // SIH 2026 PROBLEM STATEMENT (SIH26151) CORE ENGINES
  // ============================================================

  async runSihBenchmark(params?: {
    algorithm?: string;
    n_clusters?: number;
    distance_metric?: string;
    scaling_method?: string;
    dataset?: PersonaFeatureRecord[];
  }): Promise<SIHBenchmarkResult> {
    return fetchJson('/api/v1/ml/sih-benchmark', {
      method: 'POST',
      body: JSON.stringify(params || {}),
    });
  },

  async getProposedActorGroups(params?: {
    algorithm?: string;
    n_clusters?: number;
    feature_subset?: string;
    distance_metric?: string;
    scaling_method?: string;
    dataset?: PersonaFeatureRecord[];
  }): Promise<ProposedActorGroupsResult> {
    return fetchJson('/api/v1/ml/proposed-groups', {
      method: 'POST',
      body: JSON.stringify(params || {}),
    });
  },

  // ============================================================
  // EXTERNAL THREAT INTELLIGENCE (CTI)
  // ============================================================

  async getExternalIntelStatus(): Promise<ExternalIntelStatus> {
    return fetchJson('/api/v1/external-intel/status');
  },

  async triggerExternalSync(): Promise<Record<string, any>> {
    return fetchJson('/api/v1/external-intel/sync', {
      method: 'POST',
    });
  },

  async getRansomwareGroups(): Promise<Record<string, any>> {
    return fetchJson('/api/v1/external-intel/ransomware-groups');
  },

  async getMitreTactics(): Promise<Record<string, any>> {
    return fetchJson('/api/v1/external-intel/mitre-ttp');
  },

  async getAbuseIndicators(): Promise<Record<string, any>> {
    return fetchJson('/api/v1/external-intel/abuse-indicators');
  },

  async getOtxPulses(): Promise<Record<string, any>> {
    return fetchJson('/api/v1/external-intel/otx-pulses');
  },

  // ============================================================
  // Phase 4-5: Dataset Import
  // ============================================================

  async importDataset(records: DatasetRecord[], isDemonstration?: boolean): Promise<DatasetImportResult> {
    return fetchJson(`/api/v1/ml/import-dataset?isDemonstration=${isDemonstration ?? false}`, {
      method: 'POST',
      body: JSON.stringify(records),
    });
  },

  async importDatasetCsv(csvContent: string, isDemonstration?: boolean): Promise<DatasetImportResult> {
    return fetchJson(`/api/v1/ml/import-dataset-csv?is_demonstration=${isDemonstration ?? false}`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/csv' },
      body: csvContent,
    });
  },

  // ============================================================
  // Phase 7: Linkage personas list
  // ============================================================

  async getPersonasForComparison(): Promise<LinkagePersona[]> {
    return fetchJson('/api/v1/linkages/personas');
  },

  // ============================================================
  // Phase 10: Stored CTI indicators
  // ============================================================

  async getStoredThreatIndicators(source?: string): Promise<ExternalThreatIndicatorRecord[]> {
    const url = source ? `/api/v1/external-intel/indicators?source=${encodeURIComponent(source)}` : '/api/v1/external-intel/indicators';
    return fetchJson(url);
  },
};