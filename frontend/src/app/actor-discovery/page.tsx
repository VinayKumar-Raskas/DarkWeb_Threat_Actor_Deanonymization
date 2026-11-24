'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { api } from '@/services/api';
import {
  ClusteringResult,
  ProposedActorGroupsResult,
  ProposedActorGroup,
  AnomalyResult
} from '@/types';

export default function ActorDiscoveryPage() {
  const [algorithm, setAlgorithm] = useState<'kmeans' | 'kmedoids' | 'hierarchical' | 'dbscan'>('kmeans');
  const [featureSubset, setFeatureSubset] = useState<'all' | 'stylometry' | 'behavior'>('all');
  const [nClusters, setNClusters] = useState<number>(10);
  const [distanceMetric, setDistanceMetric] = useState<'euclidean' | 'manhattan' | 'cosine'>('euclidean');
  const [scalingMethod, setScalingMethod] = useState<'standard' | 'minmax' | 'robust' | 'none'>('standard');
  const [useAnomalyFilter, setUseAnomalyFilter] = useState<boolean>(true);

  const [loading, setLoading] = useState<boolean>(false);
  const [clusteringResult, setClusteringResult] = useState<ClusteringResult | null>(null);
  const [groupsResult, setGroupsResult] = useState<ProposedActorGroupsResult | null>(null);
  const [anomalyResult, setAnomalyResult] = useState<AnomalyResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const executeDiscovery = async () => {
    setLoading(true);
    setError(null);
    try {
      // 1. Run clustering
      const cRes = await api.runClustering({
        algorithm,
        feature_subset: featureSubset,
        n_clusters: nClusters,
        distance_metric: distanceMetric,
        scaling_method: scalingMethod,
      });
      setClusteringResult(cRes);

      // Synchronize active run state across application
      if (typeof window !== 'undefined') {
        const activeRunId = cRes.run_id || cRes.db_record_id;
        if (activeRunId) {
          localStorage.setItem('dwd_active_run_id', activeRunId);
          window.dispatchEvent(new CustomEvent('dwd_cluster_run_updated', { detail: cRes }));
        }
      }

      // 2. Fetch proposed actor groups with evidence summaries
      if (cRes.proposed_groups && cRes.proposed_groups.length > 0) {
        setGroupsResult({
          algorithm: cRes.algorithm,
          feature_subset: featureSubset,
          n_groups: cRes.proposed_groups.length,
          groups: cRes.proposed_groups,
          unassigned_outliers: []
        });
      } else {
        const gRes = await api.getProposedActorGroups({
          algorithm,
          feature_subset: featureSubset,
          n_clusters: nClusters,
        });
        setGroupsResult(gRes);
      }

      // 3. Optional anomaly detection
      if (useAnomalyFilter) {
        const aRes = await api.runAnomalyDetection({
          algorithm: 'isolation_forest',
          contamination: 0.1,
          scaling_method: scalingMethod,
        });
        setAnomalyResult(aRes);
      }
    } catch (err: any) {
      console.error('Actor Discovery execution error:', err);
      setError(err?.message || 'Failed to complete unsupervised actor discovery.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    executeDiscovery();
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-primary/20 text-primary border border-primary/30 uppercase">
              Workflow Stage 03
            </span>
            <span className="text-xs text-outline font-mono">UNSUPERVISED CLUSTERING ENGINE</span>
          </div>
          <h1 className="text-2xl font-bold text-on-surface tracking-tight">
            Actor Discovery & Unsupervised Handle Clustering
          </h1>
          <p className="text-xs text-on-surface-variant max-w-2xl mt-0.5">
            Groups dark web handles by writing style and behavioral signature without ground-truth identity labels.
            Generates candidate threat actor clusters awaiting investigator confirmation.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={executeDiscovery}
            disabled={loading}
            className="px-4 py-2 rounded-lg bg-primary text-on-primary font-semibold text-xs flex items-center gap-2 shadow hover:bg-primary/90 transition-all active:scale-95 disabled:opacity-50"
          >
            <span className={`material-symbols-outlined text-[17px] ${loading ? 'animate-spin' : ''}`}>
              {loading ? 'refresh' : 'play_arrow'}
            </span>
            {loading ? 'Discovering Groups...' : 'Run Clustering Engine'}
          </button>
          <Link
            href="/group-analysis"
            className="px-3.5 py-2 rounded-lg bg-surface-container-high text-primary border border-primary/40 font-semibold text-xs flex items-center gap-1.5 hover:bg-surface-container-highest transition-all"
          >
            <span>Inspect in Group Analysis</span>
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px]">error</span>
          <span>{error}</span>
        </div>
      )}

      {/* Control Panel: Algorithms, Feature Space, Metrics */}
      <div className="rounded-xl bg-surface-container border border-outline-variant/40 p-4 space-y-4">
        <div className="text-xs font-bold text-on-surface uppercase tracking-wider flex items-center justify-between">
          <span>Clustering Hyperparameters & Feature Selection</span>
          <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block animate-pulse" />
            Unsupervised Mode (Zero Label Leakage)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Algorithm */}
          <div>
            <label className="block text-[11px] font-semibold text-outline mb-1">Clustering Algorithm</label>
            <select
              value={algorithm}
              onChange={(e) => setAlgorithm(e.target.value as any)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/40 text-xs text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="kmeans">K-Means (K-Means++ Init)</option>
              <option value="kmedoids">K-Medoids (Robust Medoids)</option>
              <option value="hierarchical">Hierarchical Agglomerative</option>
              <option value="dbscan">DBSCAN (Density-Based)</option>
            </select>
          </div>

          {/* Feature Space */}
          <div>
            <label className="block text-[11px] font-semibold text-outline mb-1">Feature Space</label>
            <select
              value={featureSubset}
              onChange={(e) => setFeatureSubset(e.target.value as any)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/40 text-xs text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="all">Combined (Stylometry + Behavior)</option>
              <option value="stylometry">Writing Style Only</option>
              <option value="behavior">Behavior Only</option>
            </select>
          </div>

          {/* Distance Metric */}
          <div>
            <label className="block text-[11px] font-semibold text-outline mb-1">Distance Metric</label>
            <select
              value={distanceMetric}
              onChange={(e) => setDistanceMetric(e.target.value as any)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/40 text-xs text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="euclidean">Euclidean Distance (L2)</option>
              <option value="manhattan">Manhattan Distance (L1)</option>
              <option value="cosine">Cosine Similarity Distance</option>
            </select>
          </div>

          {/* Target Clusters / Eps */}
          <div>
            <label className="block text-[11px] font-semibold text-outline mb-1">
              {algorithm === 'dbscan' ? 'DBSCAN Epsilon (eps)' : 'Target Clusters (k)'}
            </label>
            {algorithm === 'dbscan' ? (
              <input
                type="number"
                step="0.1"
                min="0.1"
                max="5.0"
                defaultValue={1.2}
                className="w-full px-2.5 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/40 text-xs text-on-surface focus:outline-none focus:border-primary"
              />
            ) : (
              <input
                type="number"
                min="2"
                max="25"
                value={nClusters}
                onChange={(e) => setNClusters(parseInt(e.target.value) || 10)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/40 text-xs text-on-surface focus:outline-none focus:border-primary"
              />
            )}
          </div>

          {/* Anomaly Pre-Filter Toggle */}
          <div>
            <label className="block text-[11px] font-semibold text-outline mb-1">Anomaly Pre-Filter</label>
            <button
              onClick={() => setUseAnomalyFilter(!useAnomalyFilter)}
              className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 border transition-all ${
                useAnomalyFilter
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                  : 'bg-surface-container-low border-outline-variant/40 text-outline'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">
                {useAnomalyFilter ? 'crisis_alert' : 'filter_alt_off'}
              </span>
              <span>{useAnomalyFilter ? 'Isolation Forest Active' : 'Off (All Points)'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Cluster Quality Metrics Banner */}
      {clusteringResult && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between text-xs px-1 text-on-surface-variant font-mono">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>ACTIVE CLUSTER RUN:</span>
              <span className="text-primary font-bold">{clusteringResult.run_id || clusteringResult.db_record_id || 'LOCAL-SYNC'}</span>
            </div>
            <div className="flex items-center gap-3">
              <span>ALGORITHM: <b className="text-on-surface uppercase">{clusteringResult.algorithm}</b></span>
              <span>SCALING: <b className="text-on-surface uppercase">{clusteringResult.scaling_method}</b></span>
              {clusteringResult.executed_at && (
                <span className="text-[10px] text-outline">({new Date(clusteringResult.executed_at).toLocaleTimeString()})</span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-surface-container border border-outline-variant/40">
              <div className="text-[10px] font-mono text-outline uppercase tracking-wider">Silhouette Score</div>
              <div className="text-xl font-bold font-mono text-emerald-400 mt-1">
                {clusteringResult.silhouette_score != null ? clusteringResult.silhouette_score.toFixed(3) : '—'}
              </div>
              <div className="text-[10px] text-outline mt-0.5">Range [-1, +1] • Higher is tighter</div>
            </div>

            <div className="p-3.5 rounded-xl bg-surface-container border border-outline-variant/40">
              <div className="text-[10px] font-mono text-outline uppercase tracking-wider">Davies-Bouldin Index</div>
              <div className="text-xl font-bold font-mono text-cyan-400 mt-1">
                {clusteringResult.davies_bouldin_index != null ? clusteringResult.davies_bouldin_index.toFixed(3) : '—'}
              </div>
              <div className="text-[10px] text-outline mt-0.5">Lower indicates better separation</div>
            </div>

            <div className="p-3.5 rounded-xl bg-surface-container border border-outline-variant/40">
              <div className="text-[10px] font-mono text-outline uppercase tracking-wider">Calinski-Harabasz</div>
              <div className="text-xl font-bold font-mono text-amber-400 mt-1">
                {clusteringResult.calinski_harabasz_index != null ? clusteringResult.calinski_harabasz_index.toFixed(1) : '—'}
              </div>
              <div className="text-[10px] text-outline mt-0.5">Variance ratio criterion</div>
            </div>

            <div className="p-3.5 rounded-xl bg-surface-container border border-outline-variant/40">
              <div className="text-[10px] font-mono text-outline uppercase tracking-wider">Clusters Formed</div>
              <div className="text-xl font-bold font-mono text-primary mt-1">
                {clusteringResult.n_clusters ?? nClusters} Groups
              </div>
              <div className="text-[10px] text-outline mt-0.5">{clusteringResult.assignments?.length ?? 0} total handles</div>
            </div>
          </div>
        </div>
      )}

      {/* Proposed Threat Actor Groups List */}
      <div className="rounded-xl bg-surface-container border border-outline-variant/40 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-on-surface">Proposed Threat Actor Groups</h2>
            <p className="text-xs text-on-surface-variant">
              High-confidence handle associations generated from unsupervised multi-modal clustering
            </p>
          </div>
          <span className="text-[11px] font-mono text-outline">
            {groupsResult?.groups?.length ?? 0} Candidate Syndicate Clusters
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {groupsResult?.groups?.map((group) => (
            <div
              key={group.group_id}
              className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/30 hover:border-primary/40 transition-all flex flex-col justify-between space-y-3"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-primary/20 text-primary border border-primary/30">
                      {group.group_id}
                    </span>
                    <span className="text-xs font-bold text-on-surface">Cluster #{group.cluster_id}</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                      group.confidence_level === 'HIGH'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                        : group.confidence_level === 'MEDIUM'
                        ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                        : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                    }`}
                  >
                    {group.confidence_level} CONFIDENCE
                  </span>
                </div>

                <div className="text-xs text-on-surface-variant leading-relaxed">
                  {group.forensic_explanation}
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {group.members.map((m) => (
                    <span
                      key={m.persona_id}
                      className="px-2 py-1 rounded bg-surface-container-high border border-outline-variant/30 text-[11px] font-mono text-on-surface flex items-center gap-1.5"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                      <span>{m.handle}</span>
                      <span className="text-[9px] text-outline">({m.platform})</span>
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-outline-variant/20 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3 text-[11px] font-mono">
                  <span className="text-outline">Cohesion:</span>
                  <span className="text-emerald-400 font-bold">
                    {(group.intra_group_similarity * 100).toFixed(1)}%
                  </span>
                </div>

                <Link
                  href="/group-analysis"
                  className="text-primary font-semibold hover:underline flex items-center gap-1 text-[11px]"
                >
                  <span>Deep-Dive Analysis</span>
                  <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
