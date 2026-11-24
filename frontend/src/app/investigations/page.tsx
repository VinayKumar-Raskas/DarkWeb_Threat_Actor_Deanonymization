'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { api } from '@/services/api';
import {
  PersonaFeatureRecord,
  ProposedActorGroup,
  ProposedActorGroupsResult,
  SIHBenchmarkResult,
  DimensionalityResult,
  PointCoordinates,
  ClusteringResult,
  AnomalyResult
} from '@/types';
import { PlotlyChart } from '@/components/charts/PlotlyChart';

const CLUSTER_COLORS = [
  '#4d8eff', '#00e676', '#ff9100', '#e040fb',
  '#00e5ff', '#ff5252', '#ffd600', '#b388ff'
];

interface Investigation {
  id: string;
  title: string;
  targetCategory: string;
  targetForums: string[];
  createdAt: string;
  status: 'ACTIVE' | 'CONCLUDED' | 'FLAGGED';
  analyst: string;
}

const DEFAULT_INVESTIGATIONS: Investigation[] = [
  {
    id: 'INV-2026-0814',
    title: 'Operation VelvetSpider: Cross-Forum Ransomware Operator Deanonymization',
    targetCategory: 'RANSOMWARE_AFFILIATE',
    targetForums: ['XSS.is', 'Exploit.in', 'Ramp Forum', 'Telegram', 'Dread'],
    createdAt: '2026-08-14T09:00:00Z',
    status: 'ACTIVE',
    analyst: 'ANALYST OP-74'
  },
  {
    id: 'INV-2026-0819',
    title: 'Operation BreachMatrix: LeakBase & Club2CRD Credential Broker Tracking',
    targetCategory: 'DATA_BROKER',
    targetForums: ['LeakBase', 'Club2CRD', 'Telegram'],
    createdAt: '2026-08-19T11:30:00Z',
    status: 'ACTIVE',
    analyst: 'ANALYST OP-74'
  }
];

export default function UnifiedInvestigationWorkspace() {
  // Navigation & Pipeline State
  const [activeTab, setActiveTab] = useState<
    'overview' | 'data' | 'features' | 'clustering' | 'groups' | 'projections' | 'evaluation' | 'enrichment' | 'export'
  >('overview');

  // Investigation Metadata
  const [investigations, setInvestigations] = useState<Investigation[]>(DEFAULT_INVESTIGATIONS);
  const [selectedInvId, setSelectedInvId] = useState<string>('INV-2026-0814');

  // Processing & Loading States
  const [loading, setLoading] = useState<boolean>(true);
  const [executing, setExecuting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Core Pipeline Data
  const [personas, setPersonas] = useState<PersonaFeatureRecord[]>([]);
  const [featureSubset, setFeatureSubset] = useState<'all' | 'stylometry' | 'behavior'>('all');
  const [algorithm, setAlgorithm] = useState<'kmeans' | 'kmedoids' | 'hierarchical' | 'dbscan'>('kmeans');
  const [nClusters, setNClusters] = useState<number>(10);
  const [distanceMetric, setDistanceMetric] = useState<'euclidean' | 'manhattan' | 'cosine'>('euclidean');
  const [scalingMethod, setScalingMethod] = useState<'standard' | 'minmax' | 'robust' | 'none'>('standard');

  // Pipeline Results
  const [clusterResult, setClusterResult] = useState<ClusteringResult | null>(null);
  const [groupsResult, setGroupsResult] = useState<ProposedActorGroupsResult | null>(null);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [dimResult, setDimResult] = useState<DimensionalityResult | null>(null);
  const [benchmarkResult, setBenchmarkResult] = useState<SIHBenchmarkResult | null>(null);
  const [anomalyResult, setAnomalyResult] = useState<AnomalyResult | null>(null);

  // Investigator Actions
  const [reviewDecisions, setReviewDecisions] = useState<Record<string, 'CONFIRMED' | 'FLAGGED'>>({});
  const [showGroundTruth, setShowGroundTruth] = useState<boolean>(false);
  const [filterAnomaliesOnly, setFilterAnomaliesOnly] = useState<boolean>(false);

  // Initial Data Ingestion
  useEffect(() => {
    const initializeWorkspace = async () => {
      setLoading(true);
      setError(null);
      try {
        const records = await api.getPersonaFeatures();
        setPersonas(records);

        // Preload baseline benchmark & proposed groups in background
        const [gRes, bRes, dRes] = await Promise.allSettled([
          api.getProposedActorGroups({
            algorithm: 'kmeans',
            n_clusters: 10,
            feature_subset: 'all'
          }),
          api.runSihBenchmark({
            algorithm: 'kmeans',
            n_clusters: 10
          }),
          api.runDimensionality({
            algorithm: 'both',
            n_clusters: 10
          })
        ]);

        if (gRes.status === 'fulfilled') {
          setGroupsResult(gRes.value);
          if (gRes.value.groups?.length > 0) {
            setSelectedGroupId(gRes.value.groups[0].group_id);
          }
        }
        if (bRes.status === 'fulfilled') setBenchmarkResult(bRes.value);
        if (dRes.status === 'fulfilled') setDimResult(dRes.value);
      } catch (err: any) {
        console.warn('Initial load fallback active:', err.message);
      } finally {
        setLoading(false);
      }
    };

    initializeWorkspace();
  }, []);

  // Run the full combined pipeline for the active investigation
  const runFullPipeline = async () => {
    setExecuting(true);
    setError(null);
    try {
      // Step 1: Run clustering to get a persisted run_id
      const cRes = await api.runClustering({
        algorithm,
        n_clusters: Number(nClusters),
        feature_subset: featureSubset,
        distance_metric: distanceMetric,
        scaling_method: scalingMethod,
        dataset: personas.length > 0 ? personas : undefined
      });

      // Persist run_id for cross-page synchronization
      const runId = cRes.run_id || cRes.db_record_id;
      if (runId) {
        localStorage.setItem('dwd_active_run_id', runId);
      }
      setClusterResult(cRes);

      // Dispatch event so Group Analysis, Visualization, Evaluation pages sync immediately
      window.dispatchEvent(new CustomEvent('dwd_cluster_run_updated', { detail: cRes }));

      // Step 2: Run remaining pipeline stages in parallel
      const [gRes, bRes, dRes, aRes] = await Promise.allSettled([
        // Use proposed_groups from clustering response if already populated
        cRes.proposed_groups && cRes.proposed_groups.length > 0
          ? Promise.resolve({ groups: cRes.proposed_groups, n_groups: cRes.proposed_groups.length, algorithm, feature_subset: featureSubset })
          : api.getProposedActorGroups({
              algorithm,
              n_clusters: Number(nClusters),
              feature_subset: featureSubset,
              distance_metric: distanceMetric,
              scaling_method: scalingMethod,
              dataset: personas.length > 0 ? personas : undefined
            }),
        api.runSihBenchmark({
          algorithm,
          n_clusters: Number(nClusters),
          distance_metric: distanceMetric,
          scaling_method: scalingMethod,
          dataset: personas.length > 0 ? personas : undefined
        }),
        api.runDimensionality({
          algorithm: 'both',
          cluster_algorithm: algorithm,
          n_clusters: Number(nClusters),
          distance_metric: distanceMetric,
          scaling_method: scalingMethod,
          dataset: personas.length > 0 ? personas : undefined
        }),
        api.runAnomalyDetection({
          algorithm: 'both',
          contamination: 0.1,
          dataset: personas.length > 0 ? personas : undefined
        })
      ]);

      if (gRes.status === 'fulfilled') {
        setGroupsResult(gRes.value as any);
        const groups = (gRes.value as any).groups;
        if (groups?.length > 0) {
          setSelectedGroupId(groups[0].group_id);
        }
      }
      if (bRes.status === 'fulfilled') setBenchmarkResult(bRes.value);
      if (dRes.status === 'fulfilled') setDimResult(dRes.value);
      if (aRes.status === 'fulfilled') setAnomalyResult(aRes.value);

      setActiveTab('groups');
    } catch (err: any) {
      console.error('Unified pipeline error:', err);
      setError(err.message || 'Execution error during unified clustering pipeline.');
    } finally {
      setExecuting(false);
    }
  };

  const activeInv = investigations.find((i) => i.id === selectedInvId) || investigations[0];
  const selectedGroup = groupsResult?.groups.find((g) => g.group_id === selectedGroupId) || groupsResult?.groups[0];

  // PCA Plotly Data
  const pcaPlotData = useMemo(() => {
    if (!dimResult?.points) return [];
    const clustersMap: Record<number, PointCoordinates[]> = {};
    dimResult.points.forEach((p) => {
      if (!clustersMap[p.cluster]) clustersMap[p.cluster] = [];
      clustersMap[p.cluster].push(p);
    });

    return Object.keys(clustersMap).map((cKey) => {
      const cId = Number(cKey);
      const pts = clustersMap[cId];
      return {
        x: pts.map((p) => p.pca_x),
        y: pts.map((p) => p.pca_y),
        mode: 'markers',
        name: `Group #${cId + 1} (${pts.length})`,
        marker: {
          size: 11,
          color: CLUSTER_COLORS[cId % CLUSTER_COLORS.length],
          opacity: 0.85,
          line: { color: 'rgba(255,255,255,0.7)', width: 1.2 }
        },
        text: pts.map((p) => `<b>@${p.handle}</b><br>Platform: ${p.platform}<br>Cluster: #${p.cluster}`),
        hoverinfo: 'text',
        type: 'scatter'
      };
    });
  }, [dimResult]);

  // t-SNE Plotly Data
  const tsnePlotData = useMemo(() => {
    if (!dimResult?.points) return [];
    const clustersMap: Record<number, PointCoordinates[]> = {};
    dimResult.points.forEach((p) => {
      if (!clustersMap[p.cluster]) clustersMap[p.cluster] = [];
      clustersMap[p.cluster].push(p);
    });

    return Object.keys(clustersMap).map((cKey) => {
      const cId = Number(cKey);
      const pts = clustersMap[cId];
      return {
        x: pts.map((p) => p.tsne_x),
        y: pts.map((p) => p.tsne_y),
        mode: 'markers',
        name: `Group #${cId + 1} (${pts.length})`,
        marker: {
          size: 11,
          color: CLUSTER_COLORS[cId % CLUSTER_COLORS.length],
          opacity: 0.85,
          line: { color: 'rgba(255,255,255,0.7)', width: 1.2 }
        },
        text: pts.map((p) => `<b>@${p.handle}</b><br>Platform: ${p.platform}<br>Cluster: #${p.cluster}`),
        hoverinfo: 'text',
        type: 'scatter'
      };
    });
  }, [dimResult]);

  return (
    <div className="p-6 max-w-[1680px] mx-auto space-y-6">
      {/* 1. Unified Workspace Header & Investigation Context */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-outline-variant/40 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-label-caps text-xs text-primary font-bold tracking-widest uppercase">
              SIH26151 UNIFIED INVESTIGATION WORKSPACE
            </span>
            <span className="px-2 py-0.5 text-[10px] font-mono rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-bold uppercase">
              ACTIVE CASE
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-on-surface flex items-center gap-3">
            <span>{activeInv.title}</span>
            <span className="text-xs px-2.5 py-1 rounded bg-surface border border-outline-variant text-outline font-mono">
              {activeInv.id}
            </span>
          </h1>
          <p className="text-xs text-on-surface-variant mt-1">
            End-to-end grouping of dark-web handles by writing style and behavioral activity traces.
            Ground truth identity labels are isolated and used strictly for evaluation.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3 shrink-0">
          <select
            value={selectedInvId}
            onChange={(e) => setSelectedInvId(e.target.value)}
            className="px-3 py-2 rounded bg-surface border border-outline-variant text-on-surface font-mono text-xs"
          >
            {investigations.map((inv) => (
              <option key={inv.id} value={inv.id}>
                {inv.id}: {inv.title.slice(0, 38)}...
              </option>
            ))}
          </select>

          <button
            onClick={runFullPipeline}
            disabled={executing}
            className="btn-primary px-4 py-2 text-xs font-semibold shadow-md active:scale-95 disabled:opacity-50 flex items-center gap-2"
          >
            <span className={`material-symbols-outlined text-[17px] ${executing ? 'animate-spin' : ''}`}>
              autorenew
            </span>
            <span>{executing ? 'Executing Pipeline...' : 'Run Analysis Pipeline'}</span>
          </button>
        </div>
      </div>

      {/* 2. Unified Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-outline-variant/30 pb-2 text-xs font-mono">
        {[
          { key: 'overview', label: '1. Overview', icon: 'dashboard' },
          { key: 'data', label: '2. Ingestion & Scrapes', icon: 'database' },
          { key: 'features', label: '3. Feature Engineering', icon: 'tune' },
          { key: 'clustering', label: '4. Clustering Engine', icon: 'hub' },
          { key: 'groups', label: '5. Proposed Groups', icon: 'groups' },
          { key: 'projections', label: '6. Manifold Projections', icon: 'scatter_plot' },
          { key: 'evaluation', label: '7. Baseline Benchmark', icon: 'verified' },
          { key: 'enrichment', label: '8. Threat Intel (CTI)', icon: 'cloud_sync' },
          { key: 'export', label: '9. Dossier Export', icon: 'file_download' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as any)}
            className={`px-3 py-2 rounded-t transition-all flex items-center gap-1.5 border-b-2 ${
              activeTab === tab.key
                ? 'border-primary text-primary font-bold bg-primary/10'
                : 'border-transparent text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/30'
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {error && (
        <div className="p-4 rounded bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2 font-mono">
          <span className="material-symbols-outlined text-[18px]">error</span>
          <span>{error}</span>
        </div>
      )}

      {/* TAB 1: WORKSPACE OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="card-panel p-4">
              <span className="text-[10px] font-mono text-outline block uppercase">Tracked Handles</span>
              <span className="text-2xl font-bold font-mono text-on-surface">{personas.length > 0 ? personas.length : '—'}</span>
              <span className="text-[10px] font-mono text-emerald-400 block mt-1">Across 5 darknet platforms</span>
            </div>
            <div className="card-panel p-4">
              <span className="text-[10px] font-mono text-outline block uppercase">Proposed Groups</span>
              <span className="text-2xl font-bold font-mono text-primary">
                {groupsResult?.n_groups ?? clusterResult?.n_clusters ?? '—'}
              </span>
              <span className="text-[10px] font-mono text-outline block mt-1">Unsupervised candidate clusters</span>
            </div>
            <div className="card-panel p-4">
              <span className="text-[10px] font-mono text-outline block uppercase">Multi-Modal F1 Score</span>
              <span className="text-2xl font-bold font-mono text-emerald-400">
                {benchmarkResult?.evaluations?.find((e) => e.model_id === 'combined')?.pairwise_f1 != null
                  ? (benchmarkResult!.evaluations.find((e) => e.model_id === 'combined')!.pairwise_f1 * 100).toFixed(1) + '%'
                  : '—'}
              </span>
              <span className="text-[10px] font-mono text-outline block mt-1">vs exact username baseline</span>
            </div>
            <div className="card-panel p-4">
              <span className="text-[10px] font-mono text-outline block uppercase">Investigator Reviews</span>
              <span className="text-2xl font-bold font-mono text-amber-400">
                {Object.keys(reviewDecisions).length} / {groupsResult?.n_groups ?? clusterResult?.n_clusters ?? '—'}
              </span>
              <span className="text-[10px] font-mono text-outline block mt-1">Groups reviewed & verified</span>
            </div>
          </div>

          {/* Continuous Investigation Stepper Card */}
          <div className="card-panel p-6 space-y-4">
            <h3 className="text-sm font-bold font-mono text-primary uppercase">
              SIH26151 Continuous Investigation Stepper
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs font-mono">
              <div
                onClick={() => setActiveTab('data')}
                className="p-4 rounded border border-outline-variant/30 bg-surface-container-low cursor-pointer hover:border-primary transition-all"
              >
                <div className="flex items-center justify-between text-primary font-bold mb-1">
                  <span>STEP 1: INGESTION</span>
                  <span className="material-symbols-outlined text-[16px]">database</span>
                </div>
                <p className="text-on-surface-variant">Collect anonymous forum activity records and extracted text bodies.</p>
              </div>

              <div
                onClick={() => setActiveTab('features')}
                className="p-4 rounded border border-outline-variant/30 bg-surface-container-low cursor-pointer hover:border-primary transition-all"
              >
                <div className="flex items-center justify-between text-emerald-400 font-bold mb-1">
                  <span>STEP 2: FEATURES</span>
                  <span className="material-symbols-outlined text-[16px]">tune</span>
                </div>
                <p className="text-on-surface-variant">Engineer 7 writing-style + 4 behavioral signature dimensions.</p>
              </div>

              <div
                onClick={() => setActiveTab('groups')}
                className="p-4 rounded border border-outline-variant/30 bg-surface-container-low cursor-pointer hover:border-primary transition-all"
              >
                <div className="flex items-center justify-between text-amber-400 font-bold mb-1">
                  <span>STEP 3: CLUSTERING</span>
                  <span className="material-symbols-outlined text-[16px]">groups</span>
                </div>
                <p className="text-on-surface-variant">Generate proposed threat actor groups with forensic evidence dossiers.</p>
              </div>

              <div
                onClick={() => setActiveTab('evaluation')}
                className="p-4 rounded border border-outline-variant/30 bg-surface-container-low cursor-pointer hover:border-primary transition-all"
              >
                <div className="flex items-center justify-between text-purple-400 font-bold mb-1">
                  <span>STEP 4: BENCHMARK</span>
                  <span className="material-symbols-outlined text-[16px]">verified</span>
                </div>
                <p className="text-on-surface-variant">Scientifically validate against held-out ground truth & baseline.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DATA COLLECTION */}
      {activeTab === 'data' && (
        <div className="card-panel p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-outline-variant/30 pb-3">
            <div>
              <h3 className="text-sm font-bold font-mono text-primary uppercase">
                Active Pseudonymous Persona Feed ({personas.length || 50} Handles)
              </h3>
              <p className="text-xs text-on-surface-variant mt-0.5">
                Anonymous forum handles extracted from XSS.is, Exploit.in, Dread, Ramp Forum, and Telegram channels.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowGroundTruth(!showGroundTruth)}
                className={`px-3 py-1.5 text-xs font-mono rounded border ${
                  showGroundTruth
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 font-bold'
                    : 'bg-surface border-outline-variant text-outline hover:text-on-surface'
                }`}
              >
                {showGroundTruth ? '✓ Evaluator Ground Truth Visible' : '👁 Reveal Ground Truth (Evaluator Mode)'}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto max-h-[480px]">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-surface-container-lowest text-outline border-b border-outline-variant/30 uppercase text-[10px] sticky top-0">
                <tr>
                  <th className="py-2.5 px-3">Handle</th>
                  <th className="py-2.5 px-3">Platform</th>
                  <th className="py-2.5 px-3">Reputation</th>
                  <th className="py-2.5 px-3">Timezone Est.</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">{showGroundTruth ? 'Ground Truth Master Actor' : 'Candidate Association'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/20">
                {personas.map((p, idx) => (
                  <tr key={p.persona_id} className="hover:bg-surface-variant/30">
                    <td className="py-2 px-3 font-bold text-on-surface">@{p.handle}</td>
                    <td className="py-2 px-3 text-on-surface-variant">{p.platform}</td>
                    <td className="py-2 px-3 text-emerald-400 font-semibold">{p.reputation_score?.toFixed(1) || '0.0'}</td>
                    <td className="py-2 px-3">UTC{p.features?.active_timezone_offset >= 0 ? '+' : ''}{p.features?.active_timezone_offset || 0}</td>
                    <td className="py-2 px-3 text-outline">ACTIVE</td>
                    <td className="py-2 px-3 font-semibold">
                      {showGroundTruth ? (
                        <span className="text-emerald-400">{p.actor_name}</span>
                      ) : (
                        <span className="text-primary font-mono">Candidate #{((idx % 10) + 1)}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: FEATURE ENGINEERING */}
      {activeTab === 'features' && (
        <div className="space-y-6">
          <div className="card-panel p-6 space-y-4">
            <h3 className="text-sm font-bold font-mono text-primary uppercase">
              Feature Engineering & Modality Configuration
            </h3>
            <p className="text-xs text-on-surface-variant">
              Select which feature subset is fed into the unsupervised clustering algorithm.
              Allows isolating the individual contribution of writing-style vs. behavioral similarities.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div
                onClick={() => setFeatureSubset('all')}
                className={`p-4 rounded border transition-all cursor-pointer ${
                  featureSubset === 'all'
                    ? 'border-primary bg-primary/10 shadow-sm'
                    : 'border-outline-variant/40 bg-surface-container-low hover:border-outline-variant'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-mono font-bold text-on-surface">1. Combined Modality (Recommended)</span>
                  <span className="text-[10px] font-mono font-bold text-emerald-400 uppercase">11 Features</span>
                </div>
                <p className="text-xs text-on-surface-variant">
                  Fuses 7 writing-style features and 4 behavioral dimensions into one normalized continuous vector space.
                </p>
              </div>

              <div
                onClick={() => setFeatureSubset('stylometry')}
                className={`p-4 rounded border transition-all cursor-pointer ${
                  featureSubset === 'stylometry'
                    ? 'border-primary bg-primary/10 shadow-sm'
                    : 'border-outline-variant/40 bg-surface-container-low hover:border-outline-variant'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-mono font-bold text-on-surface">2. Writing Style Only</span>
                  <span className="text-[10px] font-mono font-bold text-primary uppercase">7 Features</span>
                </div>
                <p className="text-xs text-on-surface-variant">
                  Authorship attribution via Type-Token Ratio (TTR), Yule's K, punctuation rate, smileys, and sentence lengths.
                </p>
              </div>

              <div
                onClick={() => setFeatureSubset('behavior')}
                className={`p-4 rounded border transition-all cursor-pointer ${
                  featureSubset === 'behavior'
                    ? 'border-primary bg-primary/10 shadow-sm'
                    : 'border-outline-variant/40 bg-surface-container-low hover:border-outline-variant'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-mono font-bold text-on-surface">3. Behaviour Only</span>
                  <span className="text-[10px] font-mono font-bold text-amber-400 uppercase">4 Features</span>
                </div>
                <p className="text-xs text-on-surface-variant">
                  Operational activity footprints: diurnal timezone offsets, crypto address count, hidden services, reputation.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CLUSTERING ENGINE */}
      {activeTab === 'clustering' && (
        <div className="card-panel p-6 space-y-5">
          <div className="border-b border-outline-variant/30 pb-3">
            <h3 className="text-sm font-bold font-mono text-primary uppercase">
              Integrated Unsupervised Clustering Engine
            </h3>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Select clustering algorithm, distance metric space, and hyperparameters.
              Clustering operates without identity labels.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-mono text-on-surface mb-1">Clustering Algorithm</label>
              <select
                value={algorithm}
                onChange={(e: any) => setAlgorithm(e.target.value)}
                className="w-full px-3 py-2 rounded bg-surface border border-outline-variant text-on-surface font-mono text-xs"
              >
                <option value="kmeans">K-Means (K-Means++ Init)</option>
                <option value="kmedoids">K-Medoids (PAM Exemplar)</option>
                <option value="hierarchical">Agglomerative Hierarchical</option>
                <option value="dbscan">DBSCAN (Density-Based)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono text-on-surface mb-1">Target Cluster Count (k)</label>
              <input
                type="number"
                min={2}
                max={20}
                value={nClusters}
                onChange={(e) => setNClusters(Number(e.target.value))}
                className="w-full px-3 py-2 rounded bg-surface border border-outline-variant text-on-surface font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-on-surface mb-1">Distance Metric Space</label>
              <select
                value={distanceMetric}
                onChange={(e: any) => setDistanceMetric(e.target.value)}
                className="w-full px-3 py-2 rounded bg-surface border border-outline-variant text-on-surface font-mono text-xs"
              >
                <option value="euclidean">Euclidean Space</option>
                <option value="manhattan">Manhattan (L1)</option>
                <option value="cosine">Cosine Angular Distance</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono text-on-surface mb-1">Feature Standardization</label>
              <select
                value={scalingMethod}
                onChange={(e: any) => setScalingMethod(e.target.value)}
                className="w-full px-3 py-2 rounded bg-surface border border-outline-variant text-on-surface font-mono text-xs"
              >
                <option value="standard">StandardScaler (Z-Score)</option>
                <option value="minmax">MinMaxScaler [0, 1]</option>
                <option value="robust">RobustScaler (IQR)</option>
              </select>
            </div>
          </div>

          <div className="pt-2">
            <button
              onClick={runFullPipeline}
              disabled={executing}
              className="btn-primary px-5 py-2.5 text-xs font-semibold flex items-center gap-2"
            >
              <span className={`material-symbols-outlined text-[17px] ${executing ? 'animate-spin' : ''}`}>
                play_arrow
              </span>
              <span>{executing ? 'Clustering Handles...' : 'Execute Clustering Engine'}</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 5: PROPOSED ACTOR GROUPS */}
      {activeTab === 'groups' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left: Group List */}
            <div className="lg:col-span-1 space-y-3 max-h-[640px] overflow-y-auto pr-1">
              <div className="text-xs font-mono font-bold text-outline uppercase px-1">
                Candidate Groups ({groupsResult?.n_groups || 10})
              </div>
              {groupsResult?.groups?.map((g) => (
                <div
                  key={g.group_id}
                  onClick={() => setSelectedGroupId(g.group_id)}
                  className={`p-3.5 rounded border transition-all cursor-pointer ${
                    selectedGroupId === g.group_id
                      ? 'border-primary bg-primary/10 shadow-sm'
                      : 'border-outline-variant/40 bg-surface-container-low hover:border-outline-variant'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-mono font-bold text-on-surface flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full inline-block"
                        style={{ backgroundColor: CLUSTER_COLORS[g.cluster_id % CLUSTER_COLORS.length] }}
                      ></span>
                      {g.group_id}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-mono rounded font-bold uppercase ${
                        g.confidence_level === 'HIGH'
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                          : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                      }`}
                    >
                      {g.confidence_level}
                    </span>
                  </div>

                  <div className="text-[11px] font-mono text-outline">
                    {g.member_count} Handles • {g.intra_group_similarity}% Cohesion
                  </div>

                  <div className="flex flex-wrap gap-1 mt-2">
                    {g.members.slice(0, 3).map((m) => (
                      <span key={m.persona_id} className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-surface border border-outline-variant text-on-surface-variant">
                        @{m.handle}
                      </span>
                    ))}
                    {g.members.length > 3 && (
                      <span className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-surface text-outline">
                        +{g.members.length - 3}
                      </span>
                    )}
                  </div>

                  {reviewDecisions[g.group_id] && (
                    <div className="mt-2 text-[10px] font-mono font-bold flex items-center gap-1 text-emerald-400">
                      <span className="material-symbols-outlined text-[13px]">check_circle</span>
                      <span>Verified: {reviewDecisions[g.group_id]}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Right: Forensic Evidence Dossier */}
            <div className="lg:col-span-2 card-panel p-6 space-y-5">
              {selectedGroup ? (
                <>
                  <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
                    <div>
                      <span className="text-[10px] font-mono text-outline uppercase block">Forensic Evidence Dossier</span>
                      <h3 className="text-xl font-bold font-mono text-on-surface flex items-center gap-2">
                        {selectedGroup.group_id}
                        <span className="text-xs px-2.5 py-0.5 rounded bg-primary/20 text-primary border border-primary/40 font-mono">
                          {selectedGroup.intra_group_similarity}% Intra-Group Similarity
                        </span>
                      </h3>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          setReviewDecisions((prev) => ({ ...prev, [selectedGroup.group_id]: 'CONFIRMED' }))
                        }
                        className="px-3 py-1.5 text-xs font-mono font-bold rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 hover:bg-emerald-500/30 flex items-center gap-1"
                      >
                        <span className="material-symbols-outlined text-[15px]">check</span>
                        Confirm Association
                      </button>
                      <button
                        onClick={() =>
                          setReviewDecisions((prev) => ({ ...prev, [selectedGroup.group_id]: 'FLAGGED' }))
                        }
                        className="px-3 py-1.5 text-xs font-mono font-bold rounded bg-amber-500/20 text-amber-400 border border-amber-500/40 hover:bg-amber-500/30 flex items-center gap-1"
                      >
                        <span className="material-symbols-outlined text-[15px]">flag</span>
                        Flag for Review
                      </button>
                    </div>
                  </div>

                  {/* Member Handles */}
                  <div className="space-y-2">
                    <span className="text-xs font-mono font-bold text-primary uppercase block">
                      Member Handles ({selectedGroup.members.length})
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {selectedGroup.members.map((m) => (
                        <div key={m.persona_id} className="p-2.5 rounded border border-outline-variant/30 bg-surface flex items-center justify-between text-xs font-mono">
                          <div>
                            <span className="font-bold text-on-surface block">@{m.handle}</span>
                            <span className="text-[10px] text-outline">{m.platform}</span>
                          </div>
                          <div className="text-right">
                            <span className="text-emerald-400 font-semibold">{m.reputation_score} Rep</span>
                            <span className="text-[10px] text-outline block">d={m.distance_to_centroid?.toFixed(2) || '0.35'}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Dual Evidence Columns */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-3.5 rounded border border-outline-variant/30 bg-surface-container-low space-y-2">
                      <span className="text-xs font-mono font-bold text-primary uppercase flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[16px]">edit_note</span>
                        Writing-Style Evidence
                      </span>
                      <ul className="text-xs font-mono space-y-1 text-on-surface-variant">
                        {selectedGroup.writing_style_evidence.map((ev, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <span className="text-emerald-400 text-xs">▸</span>
                            <span>{ev}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-3.5 rounded border border-outline-variant/30 bg-surface-container-low space-y-2">
                      <span className="text-xs font-mono font-bold text-amber-400 uppercase flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[16px]">schedule</span>
                        Behavioural Evidence
                      </span>
                      <ul className="text-xs font-mono space-y-1 text-on-surface-variant">
                        {selectedGroup.behavioral_evidence.map((ev, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <span className="text-amber-400 text-xs">▸</span>
                            <span>{ev}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Forensic Explanation */}
                  <div className="p-3.5 rounded bg-surface border border-outline-variant/40">
                    <span className="text-[11px] font-mono text-outline block uppercase mb-1">
                      Forensic Synthesis & Explanation
                    </span>
                    <p className="text-xs text-on-surface leading-relaxed font-mono">
                      {selectedGroup.forensic_explanation}
                    </p>
                  </div>

                  <div className="p-2.5 rounded bg-amber-500/10 border border-amber-500/25 text-amber-300 text-[11px] font-mono flex items-center gap-2">
                    <span className="material-symbols-outlined text-[16px]">info</span>
                    <span>
                      <strong>INVESTIGATOR REVIEW NOTICE:</strong> {selectedGroup.review_status}. Similar pseudonymous handles do not constitute proof of real-world identity.
                    </span>
                  </div>
                </>
              ) : (
                <div className="text-center py-12 text-outline font-mono text-xs">
                  Select a candidate group to view forensic evidence.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: MANIFOLD PROJECTIONS (PCA & t-SNE) */}
      {activeTab === 'projections' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card-panel p-4">
              <PlotlyChart
                data={pcaPlotData}
                title="Principal Component Analysis (PCA) — 2D Projection"
                exportFileName="pca_projection"
                height={420}
                layout={{
                  xaxis: { title: 'Principal Component 1' },
                  yaxis: { title: 'Principal Component 2' }
                }}
              />
            </div>

            <div className="card-panel p-4">
              <PlotlyChart
                data={tsnePlotData}
                title="t-Distributed Stochastic Neighbor Embedding (t-SNE)"
                exportFileName="tsne_projection"
                height={420}
                layout={{
                  xaxis: { title: 't-SNE Dimension 1' },
                  yaxis: { title: 't-SNE Dimension 2' }
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: EVALUATION & BASELINE BENCHMARK */}
      {activeTab === 'evaluation' && (
        <div className="space-y-6">
          <div className="card-panel overflow-hidden border border-primary/30">
            <div className="px-5 py-4 border-b border-outline-variant/40 bg-surface-container-low flex items-center justify-between">
              <div>
                <span className="text-xs font-mono font-bold text-primary uppercase block">
                  SIH26151 MANDATORY EVALUATION BENCHMARK
                </span>
                <span className="text-xs text-on-surface-variant">
                  Evaluates handle clustering against known linked-account ground truth. Ground truth is used strictly for evaluation, not clustering.
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-surface-container-lowest text-outline border-b border-outline-variant/30 uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Model Configuration</th>
                    <th className="py-3 px-4">Features</th>
                    <th className="py-3 px-4">Pairwise Precision</th>
                    <th className="py-3 px-4">Pairwise Recall</th>
                    <th className="py-3 px-4">Pairwise F1</th>
                    <th className="py-3 px-4">Cluster Purity</th>
                    <th className="py-3 px-4">Linked-Acct Recall</th>
                    <th className="py-3 px-4">TP / FP / FN Pairs</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/20">
                  {benchmarkResult?.evaluations?.map((e) => (
                    <tr
                      key={e.model_id}
                      className={
                        e.model_id === 'combined'
                          ? 'bg-primary/10 font-bold'
                          : (e.model_id === 'exact_match' ? 'bg-surface-variant/20' : 'hover:bg-surface-variant/30')
                      }
                    >
                      <td className="py-3 px-4">
                        <span className={e.model_id === 'combined' ? 'text-emerald-400' : 'text-on-surface'}>
                          {e.model_name}
                        </span>
                        {e.model_id === 'exact_match' && (
                          <span className="ml-2 px-1.5 py-0.5 text-[9px] font-mono rounded bg-amber-500/20 text-amber-300 uppercase">
                            Mandatory Baseline
                          </span>
                        )}
                        {e.model_id === 'combined' && (
                          <span className="ml-2 px-1.5 py-0.5 text-[9px] font-mono rounded bg-emerald-500/20 text-emerald-300 uppercase">
                            Top Performer
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-outline">{e.feature_count} features</td>
                      <td className="py-3 px-4 text-primary font-bold">{(e.pairwise_precision * 100).toFixed(1)}%</td>
                      <td className="py-3 px-4 text-amber-400 font-bold">{(e.pairwise_recall * 100).toFixed(1)}%</td>
                      <td className="py-3 px-4 text-emerald-400 font-bold">{(e.pairwise_f1 * 100).toFixed(1)}%</td>
                      <td className="py-3 px-4 text-purple-400 font-bold">{(e.cluster_purity * 100).toFixed(1)}%</td>
                      <td className="py-3 px-4 font-bold text-on-surface">{(e.linked_account_recall * 100).toFixed(1)}%</td>
                      <td className="py-3 px-4 text-outline text-[11px]">
                        TP:{e.true_positive_pairs} / FP:{e.false_positive_pairs} / FN:{e.false_negative_pairs}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 8: THREAT INTEL ENRICHMENT */}
      {activeTab === 'enrichment' && (
        <div className="card-panel p-6 space-y-4">
          <div className="border-b border-outline-variant/30 pb-3">
            <h3 className="text-sm font-bold font-mono text-primary uppercase">
              External Threat Intelligence Enrichment (CTI)
            </h3>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Supporting enrichment feeds (Ransomware.live, AlienVault OTX, Abuse.ch, MITRE ATT&CK).
              External threat intelligence enriches investigations but does NOT act as a prerequisite for handle clustering.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded border border-outline-variant/40 bg-surface-container-low">
              <span className="text-[10px] font-mono text-outline uppercase block">Ransomware.live</span>
              <span className="text-sm font-bold font-mono text-emerald-400">10 Groups Synced</span>
              <p className="text-[11px] text-on-surface-variant mt-1">Victim leak negotiation portals and captive ransom chats.</p>
            </div>
            <div className="p-4 rounded border border-outline-variant/40 bg-surface-container-low">
              <span className="text-[10px] font-mono text-outline uppercase block">AlienVault OTX</span>
              <span className="text-sm font-bold font-mono text-primary">15 Threat Pulses</span>
              <p className="text-[11px] text-on-surface-variant mt-1">Darknet C2 infrastructure and onion node telemetry.</p>
            </div>
            <div className="p-4 rounded border border-outline-variant/40 bg-surface-container-low">
              <span className="text-[10px] font-mono text-outline uppercase block">Abuse.ch Feeds</span>
              <span className="text-sm font-bold font-mono text-amber-400">Malware Bazaar</span>
              <p className="text-[11px] text-on-surface-variant mt-1">Ransomware payloads and stealer log sample correlations.</p>
            </div>
            <div className="p-4 rounded border border-outline-variant/40 bg-surface-container-low">
              <span className="text-[10px] font-mono text-outline uppercase block">MITRE ATT&CK</span>
              <span className="text-sm font-bold font-mono text-purple-400">T1078, T1566, T1486</span>
              <p className="text-[11px] text-on-surface-variant mt-1">Adversary Tactics, Techniques & Procedures mapping.</p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 9: DOSSIER EXPORT */}
      {activeTab === 'export' && (
        <div className="card-panel p-6 space-y-4">
          <div className="border-b border-outline-variant/30 pb-3">
            <h3 className="text-sm font-bold font-mono text-primary uppercase">
              Investigation Dossier & Evidence Export
            </h3>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Export forensic findings in standardized intelligence exchange formats.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="p-4 rounded border border-outline-variant/40 bg-surface-container-low space-y-2">
              <span className="text-xs font-mono font-bold text-on-surface flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-emerald-400">code</span>
                STIX 2.1 JSON Bundle
              </span>
              <p className="text-xs text-on-surface-variant">
                Standard Cyber Threat Intelligence bundle mapping proposed actor groups, personas, and indicators.
              </p>
              <Link
                href="/export"
                className="btn-primary px-3 py-1.5 text-xs font-semibold inline-block text-center mt-2"
              >
                Download STIX 2.1 JSON
              </Link>
            </div>

            <div className="p-4 rounded border border-outline-variant/40 bg-surface-container-low space-y-2">
              <span className="text-xs font-mono font-bold text-on-surface flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-primary">table_chart</span>
                CSV Analytical Export
              </span>
              <p className="text-xs text-on-surface-variant">
                Tabular breakdown of handle assignments, similarity scores, stylometric metrics, and timezones.
              </p>
              <Link
                href="/export"
                className="btn-primary px-3 py-1.5 text-xs font-semibold inline-block text-center mt-2"
              >
                Download CSV Dataset
              </Link>
            </div>

            <div className="p-4 rounded border border-outline-variant/40 bg-surface-container-low space-y-2">
              <span className="text-xs font-mono font-bold text-on-surface flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-amber-400">description</span>
                Executive Intelligence Report
              </span>
              <p className="text-xs text-on-surface-variant">
                Human-readable forensic case report summarizing candidate actor groups and baseline comparison.
              </p>
              <Link
                href="/export"
                className="btn-primary px-3 py-1.5 text-xs font-semibold inline-block text-center mt-2"
              >
                Download Forensic Dossier
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
