'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/services/api';
import { ExternalIntelStatus, ExternalThreatIndicatorRecord } from '@/types';

const statusBadge = (status: string) => {
  const st = status || 'NOT_CONFIGURED';
  if (st === 'CONNECTED') {
    return {
      label: 'CONNECTED',
      color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
      dot: 'bg-emerald-400',
    };
  }
  if (st === 'CONNECTED - NO NEW RECORDS') {
    return {
      label: 'CONNECTED (NO NEW)',
      color: 'text-teal-300 bg-teal-500/10 border-teal-500/30',
      dot: 'bg-teal-400',
    };
  }
  if (st === 'CURATED_ACTIVE' || st === 'CURATED ACTIVE') {
    return {
      label: 'CURATED ACTIVE',
      color: 'text-cyan-300 bg-cyan-500/10 border-cyan-500/30',
      dot: 'bg-cyan-400',
    };
  }
  if (st === 'NOT_CONFIGURED') {
    return {
      label: 'NOT CONFIGURED',
      color: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
      dot: 'bg-amber-400',
    };
  }
  if (st === 'STALE') {
    return {
      label: 'STALE',
      color: 'text-orange-400 bg-orange-500/10 border-orange-500/30',
      dot: 'bg-orange-400',
    };
  }
  if (st === 'PENDING_INITIAL_SYNC') {
    return {
      label: 'PENDING SYNC',
      color: 'text-sky-400 bg-sky-500/10 border-sky-500/30',
      dot: 'bg-sky-400',
    };
  }
  return {
    label: st.replace(/_/g, ' '),
    color: 'text-rose-400 bg-rose-500/10 border-rose-500/30',
    dot: 'bg-rose-400',
  };
};

interface SourceCardProps {
  name: string;
  displayName: string;
  description: string;
  icon: string;
  sourceType: string;
  status: any;
}

function SourceCard({ name, displayName, description, icon, sourceType, status }: SourceCardProps) {
  const s = status || { status: 'NOT_CONFIGURED', records: 0, new_records: 0, duplicates_skipped: 0 };
  const rawStatus = s.status || 'NOT_CONFIGURED';
  const badge = statusBadge(rawStatus);
  const storedCount = s.records ?? s.total_records ?? 0;
  const newCount = s.new_records ?? 0;
  const dedupCount = s.duplicates_skipped ?? 0;

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4 shadow-sm hover:border-slate-700 transition-all">
      {/* Top Header Row */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="material-symbols-outlined text-[24px] text-cyan-400 shrink-0">
              {icon}
            </span>
            <span className="font-semibold text-white text-base truncate">
              {displayName}
            </span>
          </div>
          <span
            className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full border flex items-center gap-1.5 shrink-0 whitespace-nowrap ${badge.color}`}
          >
            <span className={`inline-block w-1.5 h-1.5 rounded-full ${badge.dot}`} />
            {badge.label}
          </span>
        </div>

        {/* Source Type & Description */}
        <div className="flex items-center gap-2 mb-1.5">
          <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700/60">
            {sourceType}
          </span>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed min-h-[32px]">
          {description}
        </p>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-3 gap-2 text-center pt-2 border-t border-slate-800/80">
        <div className="bg-slate-950/70 rounded-lg p-2 border border-slate-800/40">
          <div className="text-lg font-bold text-white font-mono">{storedCount.toLocaleString()}</div>
          <div className="text-[11px] text-slate-400 uppercase tracking-wider">Stored</div>
        </div>
        <div className="bg-slate-950/70 rounded-lg p-2 border border-slate-800/40">
          <div className="text-lg font-bold text-emerald-400 font-mono">+{newCount.toLocaleString()}</div>
          <div className="text-[11px] text-slate-400 uppercase tracking-wider">New</div>
        </div>
        <div className="bg-slate-950/70 rounded-lg p-2 border border-slate-800/40">
          <div className="text-lg font-bold text-slate-400 font-mono">{dedupCount.toLocaleString()}</div>
          <div className="text-[11px] text-slate-400 uppercase tracking-wider">Deduped</div>
        </div>
      </div>

      {/* Footer Info / Credential Notice */}
      <div className="text-[11px] space-y-1">
        {s.last_sync ? (
          <div className="text-slate-400 flex items-center gap-1">
            <span className="material-symbols-outlined text-[13px] text-slate-500">schedule</span>
            <span>Last sync: {new Date(s.last_sync).toLocaleString()}</span>
          </div>
        ) : (
          <div className="text-slate-500 flex items-center gap-1">
            <span className="material-symbols-outlined text-[13px] text-slate-600">history_toggle_off</span>
            <span>Never synchronized</span>
          </div>
        )}

        {s.last_error && s.last_error !== 'None' && rawStatus !== 'NOT_CONFIGURED' && (
          <div className="text-rose-400 truncate" title={s.last_error}>
            Error: {s.last_error}
          </div>
        )}

        {rawStatus === 'NOT_CONFIGURED' && (
          <div className="text-amber-400/90 bg-amber-500/5 border border-amber-500/20 rounded p-2 text-[11px] leading-tight">
            Set environment variable to enable live synchronization.
          </div>
        )}
      </div>
    </div>
  );
}

export default function ThreatIntelligencePage() {
  const [intelStatus, setIntelStatus] = useState<ExternalIntelStatus | null>(null);
  const [indicators, setIndicators] = useState<ExternalThreatIndicatorRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [status, inds] = await Promise.all([
        api.getExternalIntelStatus(),
        api.getStoredThreatIndicators(),
      ]);
      setIntelStatus(status);
      setIndicators(Array.isArray(inds) ? inds : []);
    } catch (e: any) {
      setError(e?.message || 'Failed to load threat intelligence data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSyncAll = async () => {
    setSyncing(true);
    setSyncMessage(null);
    try {
      const result = await api.triggerExternalSync();
      const rwResult = result?.ransomware_live;
      const otxResult = result?.alienvault_otx;
      const abuseResult = result?.abuse_ch;
      const mitreResult = result?.mitre_attack;

      const summaryParts = [];
      if (rwResult?.status) summaryParts.push(`Ransomware.live: ${rwResult.status} (+${rwResult.new_records ?? 0})`);
      if (mitreResult?.status) summaryParts.push(`MITRE ATT&CK: ${mitreResult.status} (+${mitreResult.new_records ?? 0})`);
      if (otxResult?.status) summaryParts.push(`OTX: ${otxResult.status}`);
      if (abuseResult?.status) summaryParts.push(`ThreatFox: ${abuseResult.status}`);

      setSyncMessage(`Synchronization complete: ${summaryParts.join(' | ')}`);
      await loadData();
    } catch (e: any) {
      setSyncMessage('Sync request failed: ' + (e?.message || 'Unknown network error'));
    } finally {
      setSyncing(false);
    }
  };

  const sources = [
    {
      name: 'ransomware_live',
      displayName: 'Ransomware.live',
      description: 'Active ransomware syndicate tracking & verified extortion victim records.',
      icon: 'security',
      sourceType: 'LIVE REST API',
    },
    {
      name: 'alienvault_otx',
      displayName: 'AlienVault OTX',
      description: 'Open Threat Exchange subscribed pulses, adversarial infrastructure & IOCs.',
      icon: 'radar',
      sourceType: 'API (KEY REQUIRED)',
    },
    {
      name: 'abuse_ch',
      displayName: 'abuse.ch ThreatFox',
      description: 'Community malware IOC repository, C2 domain/IP indicators and payload hashes.',
      icon: 'bug_report',
      sourceType: 'API (AUTH-KEY REQUIRED)',
    },
    {
      name: 'mitre_attack',
      displayName: 'MITRE ATT&CK',
      description: 'Curated enterprise adversarial tactics, techniques & dark web threat group matrix.',
      icon: 'account_tree',
      sourceType: 'CURATED KNOWLEDGE BASE',
    },
  ];

  const getSourceStatus = (key: string) => {
    if (!intelStatus?.sources) return null;
    return (intelStatus.sources as any)[key];
  };

  // Helper to extract fields safely across camelCase and snake_case DTO responses
  const getIndicatorRow = (ind: any) => {
    const source = ind.source_name || ind.sourceName || 'Not available';
    const type = ind.indicator_type || ind.indicatorType || 'Not available';
    const value = ind.indicator_value || ind.indicatorValue || 'Not available';
    const rawConf = ind.confidence ?? ind.confidenceScore ?? null;
    const actor = ind.malware_family || ind.associatedActor || ind.threatCategory || 'Not available';
    const collected = ind.collected_at || ind.lastUpdatedAt || null;
    const isSynthetic = ind.is_synthetic ?? ind.isSynthetic ?? false;
    return { source, type, value, rawConf, actor, collected, isSynthetic };
  };

  const uniqueSources = Array.from(new Set(indicators.map(i => (i as any).source_name || (i as any).sourceName).filter(Boolean)));
  const uniqueTypes = Array.from(new Set(indicators.map(i => (i as any).indicator_type || (i as any).indicatorType).filter(Boolean)));

  const filteredIndicators = indicators.filter(i => {
    const row = getIndicatorRow(i);
    const matchSrc = sourceFilter === 'ALL' || row.source.toUpperCase() === sourceFilter.toUpperCase();
    const matchType = typeFilter === 'ALL' || row.type.toUpperCase() === typeFilter.toUpperCase();
    return matchSrc && matchType;
  });

  // Calculate total stored records directly from sources for mathematical consistency
  const totalDbCount = (intelStatus as any)?.total_indicators ?? indicators.length;
  const activeSourcesCount = (intelStatus as any)?.active_sources ??
    sources.filter(s => {
      const st = getSourceStatus(s.name)?.status;
      return st && (st.startsWith('CONNECTED') || st.startsWith('CURATED'));
    }).length;

  const lastOverallSync = (intelStatus as any)?.last_overall_sync ??
    (intelStatus?.recent_sync_logs?.[0]?.lastSyncAt || null);

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div>
          <div className="text-xs text-cyan-400 font-mono mb-1 uppercase tracking-widest">
            WORKFLOW STAGE 08 · THREAT INTELLIGENCE
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Live Threat Intelligence Feeds
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            External threat intelligence ingestion &amp; forensic enrichment — Ransomware.live, AlienVault OTX, abuse.ch ThreatFox &amp; MITRE ATT&amp;CK
          </p>
        </div>
        <button
          onClick={handleSyncAll}
          disabled={syncing}
          className="flex items-center gap-2 px-5 py-2.5 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg text-sm font-semibold transition-all shadow-sm shrink-0 self-start"
        >
          <span className={`material-symbols-outlined text-[20px] ${syncing ? 'animate-spin' : ''}`}>
            {syncing ? 'sync' : 'cloud_sync'}
          </span>
          {syncing ? 'Synchronizing Feeds...' : 'Sync All Threat Feeds'}
        </button>
      </div>

      {syncMessage && (
        <div className="mb-5 p-3.5 bg-cyan-950/40 border border-cyan-500/40 rounded-xl text-sm text-cyan-200 flex items-center gap-2.5">
          <span className="material-symbols-outlined text-cyan-400 text-[18px]">info</span>
          <span>{syncMessage}</span>
        </div>
      )}

      {error && (
        <div className="mb-5 p-3.5 bg-rose-950/40 border border-rose-500/40 rounded-xl text-sm text-rose-200 flex items-center gap-2.5">
          <span className="material-symbols-outlined text-rose-400 text-[18px]">error</span>
          <span>{error}</span>
        </div>
      )}

      {/* Provider Cards */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
          {sources.map(s => (
            <div key={s.name} className="bg-slate-900 border border-slate-800 rounded-xl p-5 animate-pulse h-56" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
          {sources.map(s => (
            <SourceCard
              key={s.name}
              {...s}
              status={getSourceStatus(s.name)}
            />
          ))}
        </div>
      )}

      {/* Summary Statistics Bar */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 mb-6 flex flex-wrap items-center gap-8 shadow-sm">
        <div>
          <div className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">Total Stored Indicators</div>
          <div className="text-2xl font-bold text-white font-mono mt-0.5">{totalDbCount.toLocaleString()}</div>
        </div>
        <div className="h-8 w-px bg-slate-800 hidden sm:block" />
        <div>
          <div className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">Active Feeds</div>
          <div className="text-2xl font-bold text-emerald-400 font-mono mt-0.5">
            {activeSourcesCount} <span className="text-sm text-slate-500 font-normal">/ {sources.length}</span>
          </div>
        </div>
        <div className="h-8 w-px bg-slate-800 hidden sm:block" />
        <div>
          <div className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">Last Overall Synchronization</div>
          <div className="text-sm font-mono text-slate-200 mt-1">
            {lastOverallSync ? new Date(lastOverallSync).toLocaleString() : 'Never synchronized'}
          </div>
        </div>
      </div>

      {/* Indicator Table */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-800 flex flex-wrap gap-3 items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-cyan-400 text-[20px]">dataset</span>
            <span className="font-semibold text-white text-sm">Stored Threat Indicators</span>
            <span className="text-xs font-mono text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full border border-slate-700">
              {filteredIndicators.length} records
            </span>
          </div>
          <div className="flex gap-2.5">
            <select
              value={sourceFilter}
              onChange={e => setSourceFilter(e.target.value)}
              className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500"
            >
              <option value="ALL">All Sources</option>
              {uniqueSources.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <select
              value={typeFilter}
              onChange={e => setTypeFilter(e.target.value)}
              className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500"
            >
              <option value="ALL">All Indicator Types</option>
              {uniqueTypes.map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
        </div>

        {filteredIndicators.length === 0 ? (
          <div className="p-16 text-center text-slate-500">
            <span className="material-symbols-outlined text-5xl mb-3 block text-slate-600">cloud_off</span>
            <div className="text-sm font-medium text-slate-400">No threat indicators stored yet.</div>
            <div className="text-xs text-slate-500 mt-1">
              Click &quot;Sync All Threat Feeds&quot; to fetch live ransomware groups and MITRE ATT&amp;CK indicators.
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/80 text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-800">
                <tr>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Indicator Value</th>
                  <th className="px-4 py-3">Confidence</th>
                  <th className="px-4 py-3">Malware / Threat Actor</th>
                  <th className="px-4 py-3">Recorded At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 font-mono">
                {filteredIndicators.slice(0, 200).map((rawInd, idx) => {
                  const row = getIndicatorRow(rawInd);
                  return (
                    <tr key={rawInd.id || idx} className="hover:bg-slate-800/40 transition-colors">
                      <td className="px-4 py-3">
                        <span className="text-cyan-400 font-semibold">{row.source}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="bg-slate-800 px-2 py-0.5 rounded text-slate-300 border border-slate-700/60">
                          {row.type}
                        </span>
                      </td>
                      <td className="px-4 py-3 max-w-xs truncate text-slate-200" title={row.value}>
                        {row.value}
                      </td>
                      <td className="px-4 py-3">
                        {row.rawConf !== null && !isNaN(Number(row.rawConf)) ? (
                          <span
                            className={`font-bold ${
                              Number(row.rawConf) >= 80
                                ? 'text-emerald-400'
                                : Number(row.rawConf) >= 50
                                ? 'text-amber-400'
                                : 'text-rose-400'
                            }`}
                          >
                            {Number(row.rawConf).toFixed(0)}%
                          </span>
                        ) : (
                          <span className="text-slate-500 font-sans">Not available</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-sans text-slate-300">
                        {row.actor || 'Not available'}
                      </td>
                      <td className="px-4 py-3 text-slate-400 font-sans">
                        {row.collected ? new Date(row.collected).toLocaleString() : 'Not available'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filteredIndicators.length > 200 && (
              <div className="p-3 text-center text-xs text-slate-500 border-t border-slate-800">
                Showing 200 of {filteredIndicators.length} indicators
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
