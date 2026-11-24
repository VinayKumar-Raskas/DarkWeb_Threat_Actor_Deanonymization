'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { api } from '@/services/api';
import { ClusteringResult, ClusterAssignment, ClusterSummary } from '@/types';
import { PlotlyChart } from '@/components/charts/PlotlyChart';

const CLUSTER_COLORS = [
  '#4d8eff', '#00e676', '#ff9100', '#e040fb',
  '#00e5ff', '#ff5252', '#ffd600', '#b388ff'
];

export default function MLClusteringPage() {
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ClusteringResult | null>(null);
  const [selectedClusterFilter, setSelectedClusterFilter] = useState<number | 'ALL'>('ALL');
  const [showGroundTruth, setShowGroundTruth] = useState<boolean>(false);

  // Parameters
  const [algorithm, setAlgorithm] = useState<'kmeans' | 'kmedoids' | 'hierarchical' | 'dbscan'>('kmeans');
  const [nClusters, setNClusters] = useState<number>(4);
  const [distanceMetric, setDistanceMetric] = useState<'euclidean' | 'manhattan' | 'cosine'>('euclidean');
  const [scalingMethod, setScalingMethod] = useState<'standard' | 'minmax' | 'robust' | 'none'>('standard');
  const [init, setInit] = useState<'k-means++' | 'random'>('k-means++');
  const [linkage, setLinkage] = useState<'complete' | 'average' | 'single' | 'ward'>('complete');
  const [eps, setEps] = useState<number>(0.8);
  const [minSamples, setMinSamples] = useState<number>(3);

  const executeClustering = async () => {
    setRunning(true);
    setError(null);
    try {
      const res = await api.runClustering({
        algorithm,
        n_clusters: Number(nClusters),
        distance_metric: distanceMetric,
        scaling_method: scalingMethod,
        init,
        linkage,
        eps: Number(eps),
        min_samples: Number(minSamples)
      });
      setResult(res);
    } catch (err: any) {
      console.error('Clustering failed:', err);
      setError(err.message || 'Error executing clustering algorithm');
    } finally {
      setRunning(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    executeClustering();
  }, []);

  // Filtered persona list
  const filteredAssignments = useMemo(() => {
    if (!result?.assignments) return [];
    if (selectedClusterFilter === 'ALL') return result.assignments;
    return result.assignments.filter((a) => a.cluster === selectedClusterFilter);
  }, [result, selectedClusterFilter]);

  // Cluster sizes chart
  const clusterDistributionData = useMemo(() => {
    if (!result?.cluster_summaries) return [];
    return [{
      x: result.cluster_summaries.map((c) => `Cluster ${c.cluster_id}`),
      y: result.cluster_summaries.map((c) => c.size),
      type: 'bar',
      marker: {
        color: result.cluster_summaries.map((c) =>
          c.cluster_id === -1 ? '#8c909f' : CLUSTER_COLORS[c.cluster_id % CLUSTER_COLORS.length]
        )
      },
      text: result.cluster_summaries.map((c) => `${c.percentage}%`),
      textposition: 'auto'
    }];
  }, [result]);

  return (
    <div className="p-6 max-w-[1600px] mx-auto space-y-6">
      {/* Title Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-outline-variant/40 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-label-caps text-xs text-primary font-bold tracking-widest uppercase">
              ANALYTICS ENGINE // CLUSTERING BENCHMARK
            </span>
            <span className="px-2 py-0.5 text-[10px] font-mono rounded bg-primary/20 text-primary border border-primary/40 uppercase">
              {algorithm}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-on-surface">
            Threat Actor Stylometric & Behavioral Clustering
          </h1>
          <p className="text-sm text-on-surface-variant max-w-3xl mt-1">
            Group dark-web personas using K-Means (K-Means++), K-Medoids (PAM), Agglomerative Hierarchical, and DBSCAN algorithms across Euclidean, Manhattan, or Cosine vector spaces.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/actor-grouping"
            className="px-3.5 py-2 text-xs font-mono font-bold rounded bg-primary/20 text-primary border border-primary/40 hover:bg-primary/30 flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[16px]">fingerprint</span>
            <span>SIH26151 Grouping Workflow</span>
          </Link>
          <button
            onClick={executeClustering}
            disabled={running}
            className="btn-primary px-4 py-2 text-xs font-semibold shadow-md active:scale-95 disabled:opacity-50 shrink-0"
          >
            <span className={`material-symbols-outlined text-[17px] ${running ? 'animate-spin' : ''}`}>
              play_arrow
            </span>
            <span>{running ? 'Clustering...' : 'Execute Clustering'}</span>
          </button>
        </div>
      </div>

      {/* Algorithm Configuration Drawer */}
      <div className="card-panel-low p-4 rounded border border-outline-variant/50">
        <div className="text-xs font-mono font-semibold text-primary uppercase mb-3 flex items-center gap-2">
          <span className="material-symbols-outlined text-[16px]">tune</span>
          <span>Algorithm Configuration & Distance Metrics</span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 text-xs font-mono">
          {/* Algorithm Selection */}
          <div>
            <label className="block text-[11px] text-on-surface-variant mb-1">Algorithm</label>
            <select
              value={algorithm}
              onChange={(e: any) => setAlgorithm(e.target.value)}
              className="w-full px-2 py-1.5 rounded bg-surface border border-outline-variant text-on-surface"
            >
              <option value="kmeans">K-Means (K-Means++)</option>
              <option value="kmedoids">K-Medoids (PAM)</option>
              <option value="hierarchical">Hierarchical (Agglomerative)</option>
              <option value="dbscan">DBSCAN (Density-based)</option>
            </select>
          </div>

          {/* Number of Clusters */}
          {algorithm !== 'dbscan' && (
            <div>
              <label className="block text-[11px] text-on-surface-variant mb-1">Number of Clusters ($k$)</label>
              <input
                type="number"
                min={2}
                max={10}
                value={nClusters}
                onChange={(e) => setNClusters(Number(e.target.value))}
                className="w-full px-2 py-1.5 rounded bg-surface border border-outline-variant text-on-surface"
              />
            </div>
          )}

          {/* Distance Metric */}
          <div>
            <label className="block text-[11px] text-on-surface-variant mb-1">Distance Metric</label>
            <select
              value={distanceMetric}
              onChange={(e: any) => setDistanceMetric(e.target.value)}
              className="w-full px-2 py-1.5 rounded bg-surface border border-outline-variant text-on-surface"
            >
              <option value="euclidean">Euclidean ($L_2$ Norm)</option>
              <option value="manhattan">Manhattan ($L_1$ Norm)</option>
              <option value="cosine">Cosine Distance</option>
            </select>
          </div>

          {/* Scaling Method */}
          <div>
            <label className="block text-[11px] text-on-surface-variant mb-1">Feature Standardization</label>
            <select
              value={scalingMethod}
              onChange={(e: any) => setScalingMethod(e.target.value)}
              className="w-full px-2 py-1.5 rounded bg-surface border border-outline-variant text-on-surface"
            >
              <option value="standard">StandardScaler (Z-Score)</option>
              <option value="minmax">MinMaxScaler [0, 1]</option>
              <option value="robust">RobustScaler (IQR)</option>
              <option value="none">No Scaling (Raw)</option>
            </select>
          </div>

          {/* Conditional Algorithm Options */}
          {algorithm === 'kmeans' && (
            <div>
              <label className="block text-[11px] text-on-surface-variant mb-1">Initialization</label>
              <select
                value={init}
                onChange={(e: any) => setInit(e.target.value)}
                className="w-full px-2 py-1.5 rounded bg-surface border border-outline-variant text-on-surface"
              >
                <option value="k-means++">K-Means++ (Smart Seed)</option>
                <option value="random">Random Sampling</option>
              </select>
            </div>
          )}

          {algorithm === 'hierarchical' && (
            <div>
              <label className="block text-[11px] text-on-surface-variant mb-1">Linkage Criterion</label>
              <select
                value={linkage}
                onChange={(e: any) => setLinkage(e.target.value)}
                className="w-full px-2 py-1.5 rounded bg-surface border border-outline-variant text-on-surface"
              >
                <option value="complete">Complete Linkage</option>
                <option value="average">Average Linkage</option>
                <option value="single">Single Linkage</option>
                <option value="ward">Ward (Euclidean Only)</option>
              </select>
            </div>
          )}

          {algorithm === 'dbscan' && (
            <>
              <div>
                <label className="block text-[11px] text-on-surface-variant mb-1">Epsilon ($\epsilon$): {eps}</label>
                <input
                  type="range"
                  min={0.2}
                  max={2.5}
                  step={0.1}
                  value={eps}
                  onChange={(e) => setEps(Number(e.target.value))}
                  className="w-full accent-primary mt-1"
                />
              </div>
              <div>
                <label className="block text-[11px] text-on-surface-variant mb-1">Min Samples</label>
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={minSamples}
                  onChange={(e) => setMinSamples(Number(e.target.value))}
                  className="w-full px-2 py-1.5 rounded bg-surface border border-outline-variant text-on-surface"
                />
              </div>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2 font-mono">
          <span className="material-symbols-outlined text-[18px]">error</span>
          <span>{error}</span>
        </div>
      )}

      {/* Metrics Banner */}
      {result && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="card-panel p-4">
            <span className="text-[11px] font-mono text-outline block uppercase">Silhouette Score</span>
            <span className="text-xl font-bold font-mono text-emerald-400">
              {result.silhouette_score != null ? result.silhouette_score.toFixed(3) : 'N/A'}
            </span>
            <span className="text-[10px] font-mono text-on-surface-variant block mt-1">
              Range: [-1, +1] (Higher is superior)
            </span>
          </div>

          <div className="card-panel p-4">
            <span className="text-[11px] font-mono text-outline block uppercase">Davies-Bouldin Index</span>
            <span className="text-xl font-bold font-mono text-primary">
              {result.davies_bouldin_index != null ? result.davies_bouldin_index.toFixed(3) : 'N/A'}
            </span>
            <span className="text-[10px] font-mono text-on-surface-variant block mt-1">
              Compactness (Lower is superior)
            </span>
          </div>

          <div className="card-panel p-4">
            <span className="text-[11px] font-mono text-outline block uppercase">Inertia / WCSS</span>
            <span className="text-xl font-bold font-mono text-amber-400">
              {result.inertia != null ? result.inertia.toFixed(1) : 'N/A'}
            </span>
            <span className="text-[10px] font-mono text-on-surface-variant block mt-1">
              Within-cluster variance sum
            </span>
          </div>

          <div className="card-panel p-4">
            <span className="text-[11px] font-mono text-outline block uppercase">Partition Count</span>
            <span className="text-xl font-bold font-mono text-on-surface">
              {result.n_clusters} Clusters
            </span>
            <span className="text-[10px] font-mono text-on-surface-variant block mt-1">
              Active Distance: {result.distance_metric}
            </span>
          </div>
        </div>
      )}

      {/* Cluster Distribution & Summary Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <PlotlyChart
            data={clusterDistributionData}
            title="Cluster Population Distribution"
            exportFileName="cluster_population_chart"
            height={320}
            layout={{
              yaxis: { title: 'Personas Count' }
            }}
          />
        </div>

        <div className="lg:col-span-2 card-panel overflow-hidden flex flex-col justify-between">
          <div className="px-4 py-3 border-b border-outline-variant/40 bg-surface-container-low flex items-center justify-between">
            <span className="text-xs font-mono font-bold text-primary uppercase">
              Cluster Profiles & Exemplar Entities
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setSelectedClusterFilter('ALL')}
                className={`px-2 py-0.5 text-[11px] font-mono rounded ${
                  selectedClusterFilter === 'ALL'
                    ? 'bg-primary text-on-primary font-bold'
                    : 'bg-surface-container-high text-on-surface-variant'
                }`}
              >
                ALL
              </button>
              {result?.cluster_summaries?.map((c) => (
                <button
                  key={c.cluster_id}
                  onClick={() => setSelectedClusterFilter(c.cluster_id)}
                  className={`px-2 py-0.5 text-[11px] font-mono rounded ${
                    selectedClusterFilter === c.cluster_id
                      ? 'bg-primary text-on-primary font-bold'
                      : 'bg-surface-container-high text-on-surface-variant'
                  }`}
                >
                  C{c.cluster_id}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 overflow-y-auto">
            {result?.cluster_summaries?.map((c) => (
              <div
                key={c.cluster_id}
                onClick={() => setSelectedClusterFilter(c.cluster_id)}
                className={`p-3 rounded border transition-all cursor-pointer ${
                  selectedClusterFilter === c.cluster_id
                    ? 'border-primary bg-primary/10'
                    : 'border-outline-variant/40 bg-surface-container-low hover:border-outline-variant'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-mono font-bold text-on-surface flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full inline-block"
                      style={{ backgroundColor: c.cluster_id === -1 ? '#8c909f' : CLUSTER_COLORS[c.cluster_id % CLUSTER_COLORS.length] }}
                    ></span>
                    {c.cluster_id === -1 ? 'Noise / Outlier' : `Proposed Group ACTOR-GRP-${String(c.cluster_id + 1).padStart(3, '0')}`}
                  </span>
                  <span className="text-[11px] font-mono text-outline">
                    {c.size} personas ({c.percentage}%)
                  </span>
                </div>
                <div className="text-[11px] text-on-surface-variant space-y-0.5 font-mono">
                  <div>Dominant Group: <span className="text-emerald-400 font-semibold">{c.predominant_actor}</span></div>
                  <div>Primary Platform: <span className="text-on-surface">{c.predominant_platform}</span></div>
                  <div>Exemplar Handle: <span className="text-primary font-semibold">{c.exemplar_handle}</span></div>
                  <div className="text-[10px] text-amber-300/80 pt-1 border-t border-outline-variant/20 mt-1">
                    Proposed association — requires verification
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Cluster Persona Assignments Table */}
      <div className="card-panel overflow-hidden">
        <div className="px-4 py-3 border-b border-outline-variant/40 bg-surface-container-low flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="text-xs font-mono font-bold text-primary uppercase">
            Persona Cluster Assignments Table ({filteredAssignments.length} records)
          </span>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowGroundTruth(!showGroundTruth)}
              className={`px-2.5 py-1 text-[11px] font-mono rounded border transition-colors ${
                showGroundTruth
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 font-bold'
                  : 'bg-surface border-outline-variant text-outline hover:text-on-surface'
              }`}
            >
              {showGroundTruth ? '✓ Evaluator Mode: Ground Truth Visible' : '👁 Reveal Ground Truth (Evaluator Mode)'}
            </button>
            <span className="text-[11px] font-mono text-on-surface-variant">
              Filtered: {selectedClusterFilter === 'ALL' ? 'All Clusters' : `Cluster #${selectedClusterFilter}`}
            </span>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[500px]">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-surface-container-lowest text-outline border-b border-outline-variant/30 uppercase text-[10px] sticky top-0 z-10">
              <tr>
                <th className="py-2.5 px-4">Handle</th>
                <th className="py-2.5 px-4">Platform</th>
                <th className="py-2.5 px-4">{showGroundTruth ? 'Held-Out Ground Truth' : 'Proposed Group'}</th>
                <th className="py-2.5 px-4">Assigned Cluster</th>
                <th className="py-2.5 px-4">Distance to Center</th>
                <th className="py-2.5 px-4">TTR</th>
                <th className="py-2.5 px-4">Yule's K</th>
                <th className="py-2.5 px-4">Timezone</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20">
              {filteredAssignments.map((a) => (
                <tr key={a.persona_id} className="hover:bg-surface-variant/40 transition-colors">
                  <td className="py-2.5 px-4 font-bold text-on-surface">{a.handle}</td>
                  <td className="py-2.5 px-4 text-on-surface-variant">{a.platform}</td>
                  <td className="py-2.5 px-4 font-semibold">
                    {showGroundTruth ? (
                      <span className="text-emerald-400">{a.actor_name}</span>
                    ) : (
                      <span className="text-primary font-mono">
                        {a.cluster === -1 ? 'Unassigned Outlier' : `ACTOR-GRP-${String(a.cluster + 1).padStart(3, '0')}`}
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-4 font-bold">
                    <span
                      className="px-2 py-0.5 rounded text-[11px] text-on-surface font-mono"
                      style={{
                        backgroundColor: a.cluster === -1 ? '#424754' : `${CLUSTER_COLORS[a.cluster % CLUSTER_COLORS.length]}33`,
                        border: `1px solid ${a.cluster === -1 ? '#8c909f' : CLUSTER_COLORS[a.cluster % CLUSTER_COLORS.length]}`
                      }}
                    >
                      {a.cluster === -1 ? 'Noise / Outlier' : `Cluster ${a.cluster}`}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-outline">{a.distance_to_center != null ? a.distance_to_center.toFixed(3) : 'N/A'}</td>
                  <td className="py-2.5 px-4">{a.features?.ttr?.toFixed(2) || 'N/A'}</td>
                  <td className="py-2.5 px-4">{a.features?.yules_k?.toFixed(1) || 'N/A'}</td>
                  <td className="py-2.5 px-4">UTC{a.features?.active_timezone_offset >= 0 ? '+' : ''}{a.features?.active_timezone_offset || 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
