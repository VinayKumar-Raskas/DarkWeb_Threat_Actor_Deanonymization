'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { api } from '@/services/api';
import { AnomalyResult, AnomalyRecord } from '@/types';
import { PlotlyChart } from '@/components/charts/PlotlyChart';

export default function AnomalyDetectionPage() {
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnomalyResult | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<AnomalyRecord | null>(null);

  // Controls
  const [algorithm, setAlgorithm] = useState<'isolation_forest' | 'lof' | 'both'>('both');
  const [contamination, setContamination] = useState<number>(0.12);
  const [nEstimators, setNEstimators] = useState<number>(100);
  const [nNeighbors, setNNeighbors] = useState<number>(10);
  const [distanceMetric, setDistanceMetric] = useState<string>('euclidean');
  const [scalingMethod, setScalingMethod] = useState<string>('standard');

  const executeDetection = async () => {
    setRunning(true);
    setError(null);
    try {
      const res = await api.runAnomalyDetection({
        algorithm,
        contamination: Number(contamination),
        n_estimators: Number(nEstimators),
        n_neighbors: Number(nNeighbors),
        distance_metric: distanceMetric,
        scaling_method: scalingMethod
      });
      setResult(res);
      if (res.anomalies && res.anomalies.length > 0) {
        setSelectedRecord(res.anomalies[0]);
      } else if (res.normal_records && res.normal_records.length > 0) {
        setSelectedRecord(res.normal_records[0]);
      }
    } catch (err: any) {
      console.error('Anomaly detection failed:', err);
      setError(err.message || 'Error executing anomaly detection');
    } finally {
      setRunning(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    executeDetection();
  }, []);

  // Anomaly Score Ranking Bar Chart
  const scoreRankingPlotData = useMemo(() => {
    if (!result) return [];
    const allRecords = [...result.anomalies, ...result.normal_records]
      .sort((a, b) => b.anomaly_score - a.anomaly_score);

    return [{
      x: allRecords.map((r) => r.handle),
      y: allRecords.map((r) => r.anomaly_score),
      type: 'bar',
      marker: {
        color: allRecords.map((r) => r.is_anomaly ? '#ff5252' : '#4d8eff')
      },
      text: allRecords.map((r) => `${(r.anomaly_score * 100).toFixed(0)}%`),
      textposition: 'auto'
    }];
  }, [result]);

  return (
    <div className="p-6 max-w-[1600px] mx-auto space-y-6">
      {/* Title Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-outline-variant/40 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-label-caps text-xs text-rose-400 font-bold tracking-widest uppercase">
              THREAT HEURISTICS // ANOMALY DETECTION
            </span>
            <span className="px-2 py-0.5 text-[10px] font-mono rounded bg-rose-500/15 text-rose-300 border border-rose-500/30 uppercase">
              {algorithm.replace('_', ' ')}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-on-surface">
            Outlier Persona & Rogue Operator Detection
          </h1>
          <p className="text-sm text-on-surface-variant max-w-3xl mt-1">
            Detect rogue forum personas, sockpuppets, and atypical operators exhibiting extreme stylometric deviation or anomalous temporal patterns via Isolation Forest and Local Outlier Factor (LOF).
          </p>
        </div>

        <button
          onClick={executeDetection}
          disabled={running}
          className="btn-primary px-4 py-2 text-xs font-semibold shadow-md active:scale-95 disabled:opacity-50 shrink-0"
        >
          <span className={`material-symbols-outlined text-[17px] ${running ? 'animate-spin' : ''}`}>
            crisis_alert
          </span>
          <span>{running ? 'Scanning Outliers...' : 'Scan For Anomalies'}</span>
        </button>
      </div>

      {/* Control Drawer */}
      <div className="card-panel-low p-4 rounded border border-outline-variant/50">
        <div className="text-xs font-mono font-semibold text-primary uppercase mb-3 flex items-center gap-2">
          <span className="material-symbols-outlined text-[16px]">tune</span>
          <span>Ensemble Settings & Contamination Rate</span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-6 gap-4 text-xs font-mono">
          <div>
            <label className="block text-[11px] text-on-surface-variant mb-1">Detection Method</label>
            <select
              value={algorithm}
              onChange={(e: any) => setAlgorithm(e.target.value)}
              className="w-full px-2 py-1.5 rounded bg-surface border border-outline-variant text-on-surface"
            >
              <option value="both">Ensemble (iForest + LOF)</option>
              <option value="isolation_forest">Isolation Forest Only</option>
              <option value="lof">Local Outlier Factor Only</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-on-surface-variant mb-1">
              Contamination: {(contamination * 100).toFixed(0)}%
            </label>
            <input
              type="range"
              min={0.02}
              max={0.35}
              step={0.01}
              value={contamination}
              onChange={(e) => setContamination(Number(e.target.value))}
              className="w-full accent-primary mt-1"
            />
          </div>

          <div>
            <label className="block text-[11px] text-on-surface-variant mb-1">iForest Estimators</label>
            <input
              type="number"
              min={50}
              max={300}
              step={25}
              value={nEstimators}
              onChange={(e) => setNEstimators(Number(e.target.value))}
              className="w-full px-2 py-1.5 rounded bg-surface border border-outline-variant text-on-surface"
            />
          </div>

          <div>
            <label className="block text-[11px] text-on-surface-variant mb-1">LOF Neighbors</label>
            <input
              type="number"
              min={3}
              max={25}
              value={nNeighbors}
              onChange={(e) => setNNeighbors(Number(e.target.value))}
              className="w-full px-2 py-1.5 rounded bg-surface border border-outline-variant text-on-surface"
            />
          </div>

          <div>
            <label className="block text-[11px] text-on-surface-variant mb-1">Distance Metric</label>
            <select
              value={distanceMetric}
              onChange={(e) => setDistanceMetric(e.target.value)}
              className="w-full px-2 py-1.5 rounded bg-surface border border-outline-variant text-on-surface"
            >
              <option value="euclidean">Euclidean</option>
              <option value="manhattan">Manhattan</option>
              <option value="cosine">Cosine</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-on-surface-variant mb-1">Standardization</label>
            <select
              value={scalingMethod}
              onChange={(e) => setScalingMethod(e.target.value)}
              className="w-full px-2 py-1.5 rounded bg-surface border border-outline-variant text-on-surface"
            >
              <option value="standard">StandardScaler</option>
              <option value="robust">RobustScaler (Outlier-safe)</option>
              <option value="minmax">MinMaxScaler</option>
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2 font-mono">
          <span className="material-symbols-outlined text-[18px]">error</span>
          <span>{error}</span>
        </div>
      )}

      {/* Stats Counter */}
      {result && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="card-panel p-4 border-l-4 border-l-rose-500">
            <span className="text-[11px] font-mono text-outline block uppercase">Flagged Anomalies</span>
            <span className="text-2xl font-bold font-mono text-rose-400">
              {result.anomaly_count} Outliers
            </span>
            <span className="text-[10px] font-mono text-on-surface-variant block mt-1">
              {result.anomaly_percentage}% of population
            </span>
          </div>

          <div className="card-panel p-4 border-l-4 border-l-emerald-500">
            <span className="text-[11px] font-mono text-outline block uppercase">Inlier Population</span>
            <span className="text-2xl font-bold font-mono text-emerald-400">
              {result.normal_records.length} Personas
            </span>
            <span className="text-[10px] font-mono text-on-surface-variant block mt-1">
              Consistent behavior patterns
            </span>
          </div>

          <div className="card-panel p-4">
            <span className="text-[11px] font-mono text-outline block uppercase">Threshold Score</span>
            <span className="text-2xl font-bold font-mono text-primary">
              {(result.threshold_score * 100).toFixed(1)}%
            </span>
            <span className="text-[10px] font-mono text-on-surface-variant block mt-1">
              Top percentile boundary
            </span>
          </div>

          <div className="card-panel p-4">
            <span className="text-[11px] font-mono text-outline block uppercase">Total Scanned</span>
            <span className="text-2xl font-bold font-mono text-on-surface">
              {result.total_samples} Profiles
            </span>
            <span className="text-[10px] font-mono text-on-surface-variant block mt-1">
              100% multidimensional vector scan
            </span>
          </div>
        </div>
      )}

      {/* Main Ranking Chart & Diagnostic Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <PlotlyChart
            data={scoreRankingPlotData}
            title="Persona Anomaly Score Ranking (Red = Flagged Outliers)"
            exportFileName="persona_anomaly_ranking"
            height={380}
            layout={{
              xaxis: { title: 'Tracked Persona Handle', automargin: true },
              yaxis: { title: 'Anomaly Score (0 = Normal, 1 = Outlier)', range: [0, 1.05] }
            }}
          />
        </div>

        {/* Selected Persona Outlier Diagnostic Panel */}
        <div className="card-panel p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant/40 mb-3">
              <span className="text-xs font-mono text-primary font-bold uppercase">
                ANOMALY FORENSIC DOSSIER
              </span>
              {selectedRecord && (
                <span
                  className={`px-2 py-0.5 text-[10px] font-mono rounded border ${
                    selectedRecord.is_anomaly
                      ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                      : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  }`}
                >
                  {selectedRecord.is_anomaly ? 'FLAGGED ANOMALY' : 'NORMAL INLIER'}
                </span>
              )}
            </div>

            {selectedRecord ? (
              <div className="space-y-3 font-mono">
                <div className="flex items-center justify-between">
                  <span className="text-lg font-bold text-on-surface">
                    {selectedRecord.handle}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded bg-surface-container-high border border-outline-variant text-on-surface-variant">
                    {selectedRecord.platform}
                  </span>
                </div>

                <div className="text-xs text-on-surface-variant">
                  Attributed Group: <span className="text-emerald-400 font-semibold">{selectedRecord.actor_name}</span>
                </div>

                <div className="text-xs text-on-surface-variant">
                  Anomaly Score: <span className="text-rose-400 font-bold text-sm">{(selectedRecord.anomaly_score * 100).toFixed(1)}%</span>
                </div>

                {/* Forensic Anomaly Reasons */}
                <div className="pt-2 border-t border-outline-variant/30 space-y-2">
                  <div className="text-[11px] text-outline uppercase font-semibold">
                    Contributing Outlier Factors:
                  </div>
                  {selectedRecord.contributing_reasons && selectedRecord.contributing_reasons.length > 0 ? (
                    <ul className="space-y-1.5 text-xs text-on-surface">
                      {selectedRecord.contributing_reasons.map((r, idx) => (
                        <li key={idx} className="flex items-start gap-2 bg-surface-container-lowest p-2 rounded border border-outline-variant/30">
                          <span className="material-symbols-outlined text-rose-400 text-[15px] shrink-0 mt-0.5">warning</span>
                          <span className="text-[11px]">{r}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="text-xs text-emerald-400 p-2 rounded bg-emerald-500/10 border border-emerald-500/20">
                      Features conform to standard cluster baseline metrics. No statistical deviations found.
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-xs text-on-surface-variant font-mono">
                Select a persona from the table below to review its outlier diagnostics.
              </div>
            )}
          </div>

          <div className="text-[10px] font-mono text-outline border-t border-outline-variant/30 pt-3 mt-4">
            Detection Method: {selectedRecord?.method || algorithm.toUpperCase()}
          </div>
        </div>
      </div>

      {/* Anomalous Personas Table */}
      {result?.anomalies && result.anomalies.length > 0 && (
        <div className="card-panel overflow-hidden">
          <div className="px-4 py-3 border-b border-outline-variant/40 bg-surface-container-low flex items-center justify-between">
            <span className="text-xs font-mono font-bold text-rose-400 uppercase flex items-center gap-2">
              <span className="material-symbols-outlined text-[16px]">priority_high</span>
              <span>Detected High-Risk Outlier Personas ({result.anomalies.length} Records)</span>
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-surface-container-lowest text-outline border-b border-outline-variant/30 uppercase text-[10px]">
                <tr>
                  <th className="py-2.5 px-4">Persona Handle</th>
                  <th className="py-2.5 px-4">Platform</th>
                  <th className="py-2.5 px-4">Attributed Group</th>
                  <th className="py-2.5 px-4">Anomaly Score</th>
                  <th className="py-2.5 px-4">Primary Deviations</th>
                  <th className="py-2.5 px-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/20">
                {result.anomalies.map((anom) => (
                  <tr
                    key={anom.persona_id}
                    onClick={() => setSelectedRecord(anom)}
                    className="hover:bg-surface-variant/40 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4 font-bold text-rose-300 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
                      <span>{anom.handle}</span>
                    </td>
                    <td className="py-3 px-4 text-on-surface-variant">{anom.platform}</td>
                    <td className="py-3 px-4 text-emerald-400 font-semibold">{anom.actor_name}</td>
                    <td className="py-3 px-4 font-bold text-rose-400">
                      {(anom.anomaly_score * 100).toFixed(1)}%
                    </td>
                    <td className="py-3 px-4 text-on-surface-variant max-w-md truncate">
                      {anom.contributing_reasons.join('; ')}
                    </td>
                    <td className="py-3 px-4">
                      <button className="px-2 py-1 rounded bg-primary/15 text-primary text-[11px] font-semibold hover:bg-primary/25">
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
