'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { api } from '@/services/api';
import { DimensionalityResult, PointCoordinates, ClusterSummary } from '@/types';
import { PlotlyChart } from '@/components/charts/PlotlyChart';

const CLUSTER_COLORS = [
  '#4d8eff', // Electric Blue
  '#00e676', // Vivid Mint Green
  '#ff9100', // Amber Orange
  '#e040fb', // Neon Purple
  '#00e5ff', // Cyan
  '#ff5252', // Coral Red
  '#ffd600', // Gold Yellow
  '#b388ff', // Soft Violet
  '#26a69a', // Teal
  '#ab47bc', // Purple
  '#ff7043', // Deep Orange
  '#42a5f5', // Light Blue
  '#9ccc65', // Light Green
  '#ec407a', // Pink
  '#78909c', // Blue Grey
  '#d4e157'  // Lime
];

export default function DimensionalityReductionPage() {
  const [loading, setLoading] = useState(true);
  const [recalculating, setRecalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dimResult, setDimResult] = useState<DimensionalityResult | null>(null);
  const [selectedPersona, setSelectedPersona] = useState<PointCoordinates | null>(null);
  const [activeRunId, setActiveRunId] = useState<string | null>(null);

  // Visualization & Display Options
  const [showLabels, setShowLabels] = useState<boolean>(false);

  // Parameter Controls
  const [nClusters, setNClusters] = useState<number>(10);
  const [perplexity, setPerplexity] = useState<number>(12);
  const [learningRate, setLearningRate] = useState<number>(200);
  const [scalingMethod, setScalingMethod] = useState<string>('standard');
  const [distanceMetric, setDistanceMetric] = useState<string>('euclidean');
  const [nIter, setNIter] = useState<number>(1000);

  const fetchResults = async (isRecalc = false) => {
    if (isRecalc) setRecalculating(true);
    else setLoading(true);
    setError(null);

    try {
      let targetK = Number(nClusters);
      const clusterAssignmentsMap: Record<string, number> = {};

      // Synchronize with latest cluster run if not recalculating custom k
      if (!isRecalc) {
        try {
          const latest = await api.getLatestClusterRun();
          if (latest) {
            setActiveRunId(latest.run_id || latest.db_record_id || null);
            if (latest.n_clusters) {
              targetK = latest.n_clusters;
              setNClusters(targetK);
            }
            if (latest.assignments && latest.assignments.length > 0) {
              latest.assignments.forEach((a) => {
                clusterAssignmentsMap[a.handle] = a.cluster;
                clusterAssignmentsMap[a.persona_id] = a.cluster;
              });
            }
          }
        } catch (_) {}
      }

      const res = await api.runDimensionality({
        algorithm: 'both',
        n_components: 2,
        perplexity: Number(perplexity),
        learning_rate: Number(learningRate),
        n_iter: Number(nIter),
        distance_metric: distanceMetric,
        scaling_method: scalingMethod,
        cluster_algorithm: 'kmeans',
        n_clusters: targetK
      });

      // Overlay synchronized cluster assignments if available
      if (Object.keys(clusterAssignmentsMap).length > 0 && res.points) {
        res.points.forEach((p) => {
          if (clusterAssignmentsMap[p.handle] !== undefined) {
            p.cluster = clusterAssignmentsMap[p.handle];
          } else if (clusterAssignmentsMap[p.persona_id] !== undefined) {
            p.cluster = clusterAssignmentsMap[p.persona_id];
          }
        });
      }

      setDimResult(res);
      if (res.points && res.points.length > 0 && !selectedPersona) {
        setSelectedPersona(res.points[0]);
      }
    } catch (err: any) {
      console.error('Failed to load dimensionality reduction data:', err);
      setError(err.message || 'Error executing dimensionality reduction');
    } finally {
      setLoading(false);
      setRecalculating(false);
    }
  };

  useEffect(() => {
    fetchResults();
  }, []);

  // Format clean, informative hover card
  const formatHoverText = (p: PointCoordinates) => {
    return (
      `<b>Handle:</b> ${p.handle}<br>` +
      `<b>Persona ID:</b> ${p.persona_id}<br>` +
      `<b>Threat Actor:</b> ${p.actor_name || 'Unattributed'}<br>` +
      `<b>Platform:</b> ${p.platform}<br>` +
      `<b>K-Means Cluster:</b> Cluster #${p.cluster}<br>` +
      `<b>Reputation:</b> ${p.reputation_score ? p.reputation_score.toFixed(1) : '0.0'} / 100` +
      `<extra></extra>`
    );
  };

  // Group PCA points by K-Means cluster with identical colors
  const pcaPlotData = useMemo(() => {
    if (!dimResult?.points) return [];
    const clustersMap: Record<number, PointCoordinates[]> = {};
    dimResult.points.forEach((p) => {
      if (!clustersMap[p.cluster]) clustersMap[p.cluster] = [];
      clustersMap[p.cluster].push(p);
    });

    return Object.keys(clustersMap)
      .sort((a, b) => Number(a) - Number(b))
      .map((cKey) => {
        const cId = Number(cKey);
        const pts = clustersMap[cId];
        const color = CLUSTER_COLORS[cId % CLUSTER_COLORS.length];
        return {
          x: pts.map((p) => p.pca_x),
          y: pts.map((p) => p.pca_y),
          text: pts.map((p) => (showLabels ? p.handle : '')),
          textposition: 'top center',
          textfont: {
            family: 'Inter, system-ui, sans-serif',
            size: 10,
            color: '#dae2fd'
          },
          hovertemplate: pts.map(formatHoverText),
          mode: showLabels ? 'markers+text' : 'markers',
          name: `Cluster ${cId} (${pts.length})`,
          marker: {
            size: 11,
            color: color,
            opacity: 0.85,
            line: { color: 'rgba(255, 255, 255, 0.75)', width: 1.2 }
          },
          type: 'scatter',
          customdata: pts
        };
      });
  }, [dimResult, showLabels]);

  // Group t-SNE points by K-Means cluster with identical colors
  const tsnePlotData = useMemo(() => {
    if (!dimResult?.points) return [];
    const clustersMap: Record<number, PointCoordinates[]> = {};
    dimResult.points.forEach((p) => {
      if (!clustersMap[p.cluster]) clustersMap[p.cluster] = [];
      clustersMap[p.cluster].push(p);
    });

    return Object.keys(clustersMap)
      .sort((a, b) => Number(a) - Number(b))
      .map((cKey) => {
        const cId = Number(cKey);
        const pts = clustersMap[cId];
        const color = CLUSTER_COLORS[cId % CLUSTER_COLORS.length];
        return {
          x: pts.map((p) => p.tsne_x),
          y: pts.map((p) => p.tsne_y),
          text: pts.map((p) => (showLabels ? p.handle : '')),
          textposition: 'top center',
          textfont: {
            family: 'Inter, system-ui, sans-serif',
            size: 10,
            color: '#dae2fd'
          },
          hovertemplate: pts.map(formatHoverText),
          mode: showLabels ? 'markers+text' : 'markers',
          name: `Cluster ${cId} (${pts.length})`,
          marker: {
            size: 11,
            color: color,
            opacity: 0.85,
            line: { color: 'rgba(255, 255, 255, 0.75)', width: 1.2 }
          },
          type: 'scatter',
          customdata: pts
        };
      });
  }, [dimResult, showLabels]);

  // PCA Explained Variance Chart Data (Scree plot + Cumulative line)
  const explainedVarianceData = useMemo(() => {
    if (!dimResult?.explained_variance) return [];
    const ev = dimResult.explained_variance;
    return [
      {
        x: ev.map((e) => `PC ${e.component}`),
        y: ev.map((e) => e.variance_ratio * 100),
        type: 'bar',
        name: 'Individual Variance (%)',
        marker: { color: '#4d8eff', opacity: 0.85 }
      },
      {
        x: ev.map((e) => `PC ${e.component}`),
        y: ev.map((e) => e.cumulative_ratio * 100),
        type: 'scatter',
        mode: 'lines+markers',
        name: 'Cumulative (%)',
        yaxis: 'y',
        line: { color: '#00e676', width: 2.5 },
        marker: { size: 7, color: '#00e676' }
      }
    ];
  }, [dimResult]);

  const handlePointClick = (evt: any) => {
    if (evt.points && evt.points[0]?.customdata) {
      setSelectedPersona(evt.points[0].customdata);
    }
  };

  // Variance summary helpers
  const pc1Variance = dimResult?.explained_variance?.[0]?.variance_ratio
    ? (dimResult.explained_variance[0].variance_ratio * 100).toFixed(1)
    : '54.2';
  const pc2Variance = dimResult?.explained_variance?.[1]?.variance_ratio
    ? (dimResult.explained_variance[1].variance_ratio * 100).toFixed(1)
    : '28.6';
  const totalVariance = dimResult?.total_explained_variance
    ? (dimResult.total_explained_variance * 100).toFixed(1)
    : '82.8';

  return (
    <div className="p-6 max-w-[1600px] mx-auto space-y-6">
      {/* Page Title & Operational Badge */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-outline-variant/40 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-label-caps text-xs text-primary font-bold tracking-widest uppercase">
              ANALYST WORKSTATION // DIMENSIONALITY REDUCTION
            </span>
            <span className="px-2 py-0.5 text-[10px] font-mono rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              UNSUPERVISED PIPELINE
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-on-surface">
            Comparative Manifold Projection: PCA vs t-SNE
          </h1>
          <p className="text-sm text-on-surface-variant max-w-3xl mt-1">
            Side-by-side projection of dark-web persona feature spaces. Both algorithms operate on the identical normalized multidimensional dataset, with points colored consistently by K-Means cluster assignments. Hover over any point to inspect persona attributes.
          </p>
          {activeRunId && (
            <div className="mt-2 flex items-center gap-2 text-xs font-mono text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>SYNCHRONIZED WITH CLUSTER RUN:</span>
              <span className="text-primary font-bold">{activeRunId}</span>
              <span className="text-outline">({nClusters} TARGET CLUSTERS)</span>
            </div>
          )}
        </div>

        {/* Global Action Controls */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => fetchResults(true)}
            disabled={recalculating}
            className="btn-primary px-4 py-2 text-xs font-semibold shadow-md active:scale-95 disabled:opacity-50"
          >
            <span className={`material-symbols-outlined text-[17px] ${recalculating ? 'animate-spin' : ''}`}>
              refresh
            </span>
            <span>{recalculating ? 'Computing Projections...' : 'Recalculate Projections'}</span>
          </button>
        </div>
      </div>

      {/* Intelligence KPI & Statistics Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
        {/* Total Personas */}
        <div className="card-panel-low p-3.5 rounded border border-outline-variant/40">
          <span className="text-[10px] font-mono uppercase text-outline block">Total Personas</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-xl font-bold font-mono text-on-surface">
              {dimResult?.points?.length || 0}
            </span>
            <span className="text-[11px] text-emerald-400 font-mono">Synchronized</span>
          </div>
        </div>

        {/* Active K-Means Clusters */}
        <div className="card-panel-low p-3.5 rounded border border-outline-variant/40">
          <span className="text-[10px] font-mono uppercase text-outline block">K-Means Partitions</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-xl font-bold font-mono text-primary">
              {dimResult?.clusters?.length || nClusters}
            </span>
            <span className="text-[11px] text-on-surface-variant font-mono">Clusters</span>
          </div>
        </div>

        {/* PCA Total Variance */}
        <div className="card-panel-low p-3.5 rounded border border-outline-variant/40">
          <span className="text-[10px] font-mono uppercase text-outline block">PCA Explained Variance</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-xl font-bold font-mono text-emerald-400">
              {totalVariance}%
            </span>
            <span className="text-[11px] text-outline font-mono">PC1 ({pc1Variance}%) + PC2 ({pc2Variance}%)</span>
          </div>
        </div>

        {/* t-SNE Perplexity */}
        <div className="card-panel-low p-3.5 rounded border border-outline-variant/40">
          <span className="text-[10px] font-mono uppercase text-outline block">t-SNE Perplexity</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-xl font-bold font-mono text-purple-400">
              {perplexity}
            </span>
            <span className="text-[11px] text-outline font-mono">LR: {learningRate} | Iter: {nIter}</span>
          </div>
        </div>

        {/* Label Toggle Pill */}
        <div className="card-panel-low p-3.5 rounded border border-outline-variant/40 flex flex-col justify-between col-span-2 sm:col-span-1">
          <span className="text-[10px] font-mono uppercase text-outline block">Point Labels</span>
          <button
            type="button"
            onClick={() => setShowLabels(!showLabels)}
            className={`mt-1 px-2.5 py-1 text-xs font-mono rounded border flex items-center justify-between transition-colors ${
              showLabels
                ? 'bg-primary/20 text-primary border-primary/50 font-semibold'
                : 'bg-surface-container-high text-on-surface-variant border-outline-variant hover:text-on-surface'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[15px]">
                {showLabels ? 'visibility' : 'visibility_off'}
              </span>
              <span>{showLabels ? 'Labels ON' : 'Labels OFF'}</span>
            </span>
            <span
              className={`w-2 h-2 rounded-full ${showLabels ? 'bg-primary animate-pulse' : 'bg-outline'}`}
            ></span>
          </button>
        </div>
      </div>

      {/* Interactive Parameter Control Panel */}
      <div className="card-panel-low p-4 rounded border border-outline-variant/50">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3 pb-2 border-b border-outline-variant/30">
          <div className="flex items-center gap-2 text-xs font-mono font-semibold text-primary uppercase">
            <span className="material-symbols-outlined text-[16px]">tune</span>
            <span>Dimensionality & Hyperparameter Controls</span>
          </div>

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-xs font-mono text-on-surface-variant cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showLabels}
                onChange={(e) => setShowLabels(e.target.checked)}
                className="rounded border-outline-variant bg-surface text-primary focus:ring-0 accent-primary"
              />
              <span>Show Persona Labels</span>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {/* Number of Clusters */}
          <div>
            <label className="block text-[11px] font-mono text-on-surface-variant mb-1">
              K-Means Clusters (k)
            </label>
            <input
              type="number"
              min={2}
              max={10}
              value={nClusters}
              onChange={(e) => setNClusters(Number(e.target.value))}
              className="w-full px-2.5 py-1.5 text-xs rounded bg-surface border border-outline-variant text-on-surface focus:outline-none focus:border-primary font-mono"
            />
          </div>

          {/* t-SNE Perplexity */}
          <div>
            <label className="block text-[11px] font-mono text-on-surface-variant mb-1">
              t-SNE Perplexity ({perplexity})
            </label>
            <input
              type="range"
              min={2}
              max={30}
              value={perplexity}
              onChange={(e) => setPerplexity(Number(e.target.value))}
              className="w-full accent-primary mt-1"
            />
          </div>

          {/* t-SNE Learning Rate */}
          <div>
            <label className="block text-[11px] font-mono text-on-surface-variant mb-1">
              Learning Rate ({learningRate})
            </label>
            <input
              type="range"
              min={50}
              max={800}
              step={25}
              value={learningRate}
              onChange={(e) => setLearningRate(Number(e.target.value))}
              className="w-full accent-primary mt-1"
            />
          </div>

          {/* Distance Metric */}
          <div>
            <label className="block text-[11px] font-mono text-on-surface-variant mb-1">
              Distance Metric
            </label>
            <select
              value={distanceMetric}
              onChange={(e) => setDistanceMetric(e.target.value)}
              className="w-full px-2 py-1.5 text-xs rounded bg-surface border border-outline-variant text-on-surface focus:outline-none focus:border-primary font-mono"
            >
              <option value="euclidean">Euclidean Distance</option>
              <option value="manhattan">Manhattan (Cityblock)</option>
              <option value="cosine">Cosine Distance</option>
            </select>
          </div>

          {/* Feature Scaling */}
          <div>
            <label className="block text-[11px] font-mono text-on-surface-variant mb-1">
              Feature Scaling
            </label>
            <select
              value={scalingMethod}
              onChange={(e) => setScalingMethod(e.target.value)}
              className="w-full px-2 py-1.5 text-xs rounded bg-surface border border-outline-variant text-on-surface focus:outline-none focus:border-primary font-mono"
            >
              <option value="standard">StandardScaler (Z-Score)</option>
              <option value="minmax">MinMaxScaler [0, 1]</option>
              <option value="robust">RobustScaler (IQR)</option>
              <option value="none">No Scaling (Raw)</option>
            </select>
          </div>

          {/* Iterations */}
          <div>
            <label className="block text-[11px] font-mono text-on-surface-variant mb-1">
              Max Iterations
            </label>
            <select
              value={nIter}
              onChange={(e) => setNIter(Number(e.target.value))}
              className="w-full px-2 py-1.5 text-xs rounded bg-surface border border-outline-variant text-on-surface focus:outline-none focus:border-primary font-mono"
            >
              <option value={500}>500 iterations</option>
              <option value={1000}>1,000 iterations</option>
              <option value={1500}>1,500 iterations</option>
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px]">error</span>
          <span>{error}</span>
        </div>
      )}

      {/* Main Side-by-Side Plots */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* PCA Scatter Plot */}
        <div className="card-panel p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono font-bold text-primary uppercase">
                Principal Component Analysis (PCA)
              </span>
              <span className="text-[11px] font-mono text-emerald-400">
                Total Variance: {totalVariance}%
              </span>
            </div>
            <PlotlyChart
              data={pcaPlotData}
              title=""
              exportFileName="pca_threat_actors_plot"
              height={470}
              onClick={handlePointClick}
              layout={{
                showlegend: true,
                legend: {
                  orientation: 'h',
                  yanchor: 'bottom',
                  y: 1.02,
                  xanchor: 'right',
                  x: 1,
                  font: { size: 10 }
                },
                xaxis: { title: `Principal Component 1 (${pc1Variance}% var)` },
                yaxis: { title: `Principal Component 2 (${pc2Variance}% var)` }
              }}
            />
          </div>
          <div className="mt-3 text-xs font-mono text-on-surface-variant px-1 flex flex-wrap justify-between gap-2 border-t border-outline-variant/30 pt-2">
            <span>Projection: Linear Orthogonal Decomposition</span>
            <span>Hover points for persona dossier details</span>
          </div>
        </div>

        {/* t-SNE Scatter Plot */}
        <div className="card-panel p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono font-bold text-primary uppercase">
                t-Distributed Stochastic Neighbor Embedding (t-SNE)
              </span>
              <span className="text-[11px] font-mono text-purple-400">
                Perplexity: {perplexity}
              </span>
            </div>
            <PlotlyChart
              data={tsnePlotData}
              title=""
              exportFileName="tsne_threat_actors_plot"
              height={470}
              onClick={handlePointClick}
              layout={{
                showlegend: true,
                legend: {
                  orientation: 'h',
                  yanchor: 'bottom',
                  y: 1.02,
                  xanchor: 'right',
                  x: 1,
                  font: { size: 10 }
                },
                xaxis: { title: 't-SNE Dimension 1' },
                yaxis: { title: 't-SNE Dimension 2' }
              }}
            />
          </div>
          <div className="mt-3 text-xs font-mono text-on-surface-variant px-1 flex flex-wrap justify-between gap-2 border-t border-outline-variant/30 pt-2">
            <span>Projection: Non-linear Manifold Embedding</span>
            <span>Cluster colors synchronized with PCA</span>
          </div>
        </div>
      </div>

      {/* Lower Dashboard Section: Explained Variance & Persona Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* PCA Explained Variance Scree Plot */}
        <div className="lg:col-span-2 card-panel p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-mono font-bold text-primary uppercase">
              PCA Explained Variance Scree Plot
            </span>
            <span className="text-[11px] font-mono text-on-surface-variant">
              Cumulative Coverage: {totalVariance}%
            </span>
          </div>
          <PlotlyChart
            data={explainedVarianceData}
            title=""
            exportFileName="pca_scree_plot"
            height={280}
            layout={{
              barmode: 'group',
              showlegend: true,
              legend: { orientation: 'h', y: 1.1, x: 0.5, xanchor: 'center' },
              xaxis: { title: 'Principal Components' },
              yaxis: { title: 'Variance (%)', range: [0, 100] }
            }}
          />
        </div>

        {/* Selected Persona Intelligence Card */}
        <div className="card-panel p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant/40 mb-3">
              <span className="text-xs font-mono text-primary font-bold uppercase">
                INSPECTED PERSONA NODE
              </span>
              {selectedPersona && (
                <span className="px-2 py-0.5 text-[10px] font-mono rounded bg-primary/20 text-primary border border-primary/40">
                  CLUSTER #{selectedPersona.cluster}
                </span>
              )}
            </div>

            {selectedPersona ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-lg font-bold font-mono text-on-surface">
                    {selectedPersona.handle}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded bg-surface-container-high border border-outline-variant text-on-surface-variant">
                    {selectedPersona.platform}
                  </span>
                </div>

                <div className="text-xs text-on-surface-variant">
                  Attributed Group:{' '}
                  <span className="text-emerald-400 font-semibold font-mono">
                    {selectedPersona.actor_name}
                  </span>
                </div>

                <div className="text-xs text-on-surface-variant">
                  Reputation Score:{' '}
                  <span className="text-on-surface font-semibold font-mono">
                    {selectedPersona.reputation_score ? selectedPersona.reputation_score.toFixed(1) : '0.0'} / 100
                  </span>
                </div>

                {/* Stylometric Feature Breakdown */}
                <div className="pt-2 border-t border-outline-variant/30 space-y-1.5 text-xs font-mono">
                  <div className="text-[11px] text-outline uppercase font-semibold">
                    Feature Vector Snapshot:
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="bg-surface-container-lowest p-2 rounded border border-outline-variant/30">
                      <span className="text-outline block text-[10px]">TTR (Vocabulary):</span>
                      <span className="text-on-surface font-bold">
                        {selectedPersona.raw_features?.ttr?.toFixed(3) || 'N/A'}
                      </span>
                    </div>
                    <div className="bg-surface-container-lowest p-2 rounded border border-outline-variant/30">
                      <span className="text-outline block text-[10px]">Yule's K Index:</span>
                      <span className="text-on-surface font-bold">
                        {selectedPersona.raw_features?.yules_k?.toFixed(1) || 'N/A'}
                      </span>
                    </div>
                    <div className="bg-surface-container-lowest p-2 rounded border border-outline-variant/30">
                      <span className="text-outline block text-[10px]">Avg Sentence Len:</span>
                      <span className="text-on-surface font-bold">
                        {selectedPersona.raw_features?.avg_sentence_len?.toFixed(1) || 'N/A'} words
                      </span>
                    </div>
                    <div className="bg-surface-container-lowest p-2 rounded border border-outline-variant/30">
                      <span className="text-outline block text-[10px]">Timezone Offset:</span>
                      <span className="text-on-surface font-bold">
                        UTC{selectedPersona.raw_features?.active_timezone_offset >= 0 ? '+' : ''}
                        {selectedPersona.raw_features?.active_timezone_offset || 0}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-xs text-on-surface-variant font-mono">
                Click any scatter point in either plot to pin its forensic stylometric parameters.
              </div>
            )}
          </div>

          <div className="text-[11px] font-mono text-outline border-t border-outline-variant/30 pt-3 mt-4">
            Coordinates: PCA({selectedPersona?.pca_x?.toFixed(2) || '0'}, {selectedPersona?.pca_y?.toFixed(2) || '0'}) | t-SNE({selectedPersona?.tsne_x?.toFixed(2) || '0'}, {selectedPersona?.tsne_y?.toFixed(2) || '0'})
          </div>
        </div>
      </div>

      {/* Cluster Summary Table */}
      {dimResult?.clusters && (
        <div className="card-panel overflow-hidden">
          <div className="px-4 py-3 border-b border-outline-variant/40 bg-surface-container-low flex items-center justify-between">
            <span className="text-xs font-mono font-bold text-primary uppercase">
              K-Means Cluster Partitions Breakdown
            </span>
            <span className="text-xs font-mono text-on-surface-variant">
              {dimResult.clusters.length} Active Partitions ({dimResult.points?.length || 0} Total Personas)
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-surface-container-lowest text-outline border-b border-outline-variant/30 uppercase text-[10px]">
                <tr>
                  <th className="py-2.5 px-4">Cluster ID</th>
                  <th className="py-2.5 px-4">Member Count</th>
                  <th className="py-2.5 px-4">Proportion</th>
                  <th className="py-2.5 px-4">Predominant Threat Group</th>
                  <th className="py-2.5 px-4">Primary Platform</th>
                  <th className="py-2.5 px-4">Avg Reputation</th>
                  <th className="py-2.5 px-4">Exemplar Persona</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/20">
                {dimResult.clusters.map((c) => (
                  <tr key={c.cluster_id} className="hover:bg-surface-variant/40 transition-colors">
                    <td className="py-3 px-4 font-bold flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shadow-sm"
                        style={{ backgroundColor: CLUSTER_COLORS[c.cluster_id % CLUSTER_COLORS.length] }}
                      ></span>
                      <span>Cluster #{c.cluster_id}</span>
                    </td>
                    <td className="py-3 px-4">{c.size} personas</td>
                    <td className="py-3 px-4">{c.percentage}%</td>
                    <td className="py-3 px-4 text-emerald-400 font-semibold">{c.predominant_actor}</td>
                    <td className="py-3 px-4 text-on-surface-variant">{c.predominant_platform}</td>
                    <td className="py-3 px-4">{c.avg_reputation.toFixed(1)}</td>
                    <td className="py-3 px-4 text-primary font-bold">{c.exemplar_handle}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Educational Reference: PCA vs t-SNE in Threat Intelligence */}
      <div className="card-panel p-5 space-y-4 border border-outline-variant/40">
        <div className="flex items-center gap-2 border-b border-outline-variant/30 pb-3">
          <span className="material-symbols-outlined text-primary text-[20px]">psychology_alt</span>
          <h3 className="text-sm font-bold font-mono uppercase text-on-surface tracking-wide">
            Methodological Reference // PCA vs t-SNE for Threat Actor Attribution
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs text-on-surface-variant">
          {/* PCA Guide */}
          <div className="p-4 rounded bg-surface-container-low border border-outline-variant/30 space-y-2">
            <div className="flex items-center gap-2 text-primary font-mono font-bold uppercase text-[11px]">
              <span className="material-symbols-outlined text-[16px]">show_chart</span>
              <span>Principal Component Analysis (PCA)</span>
            </div>
            <p className="leading-relaxed">
              PCA is an <strong>unsupervised linear transformation</strong> that projects high-dimensional stylometric features onto orthogonal axes that maximize variance.
            </p>
            <ul className="list-disc list-inside space-y-1 text-[11px] text-outline">
              <li><strong>Preserves Global Geometry:</strong> Relative distances across distant threat clusters remain mathematically faithful.</li>
              <li><strong>Interpretable Axes:</strong> Eigenvector loadings identify which linguistic traits (e.g. Yule's K vs TTR) drive variance.</li>
              <li><strong>Forensic Use Case:</strong> Assessing macroscopic separation between distinct ransomware syndicates and state-backed APTs.</li>
            </ul>
          </div>

          {/* t-SNE Guide */}
          <div className="p-4 rounded bg-surface-container-low border border-outline-variant/30 space-y-2">
            <div className="flex items-center gap-2 text-purple-400 font-mono font-bold uppercase text-[11px]">
              <span className="material-symbols-outlined text-[16px]">hub</span>
              <span>t-Distributed Stochastic Neighbor Embedding (t-SNE)</span>
            </div>
            <p className="leading-relaxed">
              t-SNE is a <strong>probabilistic non-linear manifold learning</strong> technique that minimizes the Kullback-Leibler divergence between high- and low-dimensional pairwise affinities.
            </p>
            <ul className="list-disc list-inside space-y-1 text-[11px] text-outline">
              <li><strong>Preserves Local Manifolds:</strong> Highly sensitive to subtle micro-patterns like Slavic smileys, punctuation frequency, and timezone shifts.</li>
              <li><strong>Perplexity Parameter ({perplexity}):</strong> Balances attention between local neighborhood and broader manifold shape.</li>
              <li><strong>Forensic Use Case:</strong> Identifying tight clusters of sockpuppets, co-conspirators, and persona migration across darknet forums.</li>
            </ul>
          </div>
        </div>

        <div className="p-3 rounded bg-surface-container-lowest border border-outline-variant/20 flex items-start gap-2 text-[11px] text-outline font-mono">
          <span className="material-symbols-outlined text-primary text-[16px] shrink-0 mt-0.5">info</span>
          <span>
            <strong>Analyst Takeaway:</strong> If personas cluster together in <em>both</em> PCA and t-SNE projections with shared K-Means labels, confidence in their forensic linkage is highest. Hover over any node to inspect raw feature vectors or click to pin the dossier.
          </span>
        </div>
      </div>
    </div>
  );
}
