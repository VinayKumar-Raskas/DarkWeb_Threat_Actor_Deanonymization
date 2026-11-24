'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/services/api';
import {
  ClusteringResult,
  ProposedActorGroup,
  LinkageAnalysis,
  LinkagePersona,
} from '@/types';

// ── helpers ──────────────────────────────────────────────────────────────────
const confidenceColour = (level: string) => {
  switch (level) {
    case 'VERY_HIGH': return 'text-green-400 border-green-400/40 bg-green-400/10';
    case 'HIGH': return 'text-cyan-400 border-cyan-400/40 bg-cyan-400/10';
    case 'MODERATE': return 'text-yellow-400 border-yellow-400/40 bg-yellow-400/10';
    default: return 'text-red-400 border-red-400/40 bg-red-400/10';
  }
};

const scoreBar = (val: number, max: number) => {
  const pct = Math.min(100, (val / max) * 100);
  return (
    <div className="w-full bg-slate-700 rounded-full h-1.5 mt-1">
      <div
        className="h-1.5 rounded-full bg-cyan-500"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
};

// ── Cross-Persona Analysis Tab ────────────────────────────────────────────────
function CrossPersonaTab() {
  const [personas, setPersonas] = useState<LinkagePersona[]>([]);
  const [personaA, setPersonaA] = useState<string>('');
  const [personaB, setPersonaB] = useState<string>('');
  const [linkage, setLinkage] = useState<LinkageAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [personasLoading, setPersonasLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.getPersonasForComparison()
      .then(list => {
        setPersonas(list || []);
        if (list && list.length >= 2) {
          setPersonaA(list[0].id);
          setPersonaB(list[1].id);
        }
      })
      .catch(() => setPersonas([]))
      .finally(() => setPersonasLoading(false));
  }, []);

  const handleRecalculate = useCallback(async () => {
    if (!personaA || !personaB) return;
    setLoading(true);
    setError(null);
    try {
      const result = await api.computeLinkage({
        sourcePersonaId: personaA,
        targetPersonaId: personaB,
      });
      setLinkage(result);
    } catch (e: unknown) {
      const err = e as { message?: string };
      setError(err?.message || 'Failed to compute linkage.');
    } finally {
      setLoading(false);
    }
  }, [personaA, personaB]);

  const getPersonaById = (id: string) => personas.find(p => p.id === id);
  const pA = getPersonaById(personaA);
  const pB = getPersonaById(personaB);

  const connectionLabel = (score: number) => {
    if (score >= 85) return 'STRONG CONNECTION';
    if (score >= 65) return 'PROBABLE CONNECTION';
    if (score >= 45) return 'WEAK CONNECTION';
    return 'INSUFFICIENT EVIDENCE';
  };
  const connectionColor = (score: number) => {
    if (score >= 85) return 'text-green-400 border-green-400/40 bg-green-400/10';
    if (score >= 65) return 'text-cyan-400 border-cyan-400/40 bg-cyan-400/10';
    if (score >= 45) return 'text-yellow-400 border-yellow-400/40 bg-yellow-400/10';
    return 'text-red-400 border-red-400/40 bg-red-400/10';
  };

  // suppress unused warning for confidenceColour (used in ProposedGroupsTab)
  void confidenceColour;

  return (
    <div className="space-y-6">
      {/* Persona selectors */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
        <div className="flex flex-col md:flex-row gap-4 items-end">
          <div className="flex-1">
            <label className="block text-xs text-slate-400 mb-1 uppercase tracking-wide">Persona A</label>
            <select
              value={personaA}
              onChange={e => setPersonaA(e.target.value)}
              disabled={personasLoading}
              className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2.5 text-sm text-white"
            >
              {personasLoading
                ? <option>Loading personas...</option>
                : personas.map(p => (
                    <option key={p.id} value={p.id}>@{p.handle} ({p.platform})</option>
                  ))}
            </select>
          </div>
          <span className="material-icons text-cyan-400 text-2xl pb-1 hidden md:block">compare_arrows</span>
          <div className="flex-1">
            <label className="block text-xs text-slate-400 mb-1 uppercase tracking-wide">Persona B</label>
            <select
              value={personaB}
              onChange={e => setPersonaB(e.target.value)}
              disabled={personasLoading}
              className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2.5 text-sm text-white"
            >
              {personasLoading
                ? <option>Loading personas...</option>
                : personas.map(p => (
                    <option key={p.id} value={p.id}>@{p.handle} ({p.platform})</option>
                  ))}
            </select>
          </div>
          <button
            onClick={handleRecalculate}
            disabled={loading || !personaA || !personaB || personaA === personaB}
            className="flex items-center gap-2 px-5 py-2.5 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 rounded-lg text-sm font-semibold transition-colors"
          >
            <span className="material-icons text-base">{loading ? 'sync' : 'refresh'}</span>
            {loading ? 'Calculating...' : 'Recalculate Connection'}
          </button>
        </div>
        {personas.length === 0 && !personasLoading && (
          <div className="mt-3 text-xs text-yellow-400 bg-yellow-400/5 border border-yellow-400/20 rounded p-2">
            No personas found. Import a research dataset first to populate this list.
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 bg-red-900/30 border border-red-500/30 rounded-xl text-sm text-red-300">{error}</div>
      )}

      {/* Linkage result */}
      {linkage && (
        <>
          {/* Confidence card */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
            <div className="grid md:grid-cols-3 gap-6 items-center">
              {/* Persona A card */}
              <div className="bg-slate-900 rounded-xl p-4 border border-slate-700">
                <div className="text-xs text-slate-500 uppercase mb-1">{pA?.platform || linkage.sourcePersonaPlatform}</div>
                <div className="text-lg font-bold text-cyan-400">@{linkage.sourcePersonaHandle}</div>
                {linkage.sourceSampleCount !== undefined && (
                  <div className="text-xs text-slate-400 mt-1">{linkage.sourceSampleCount} samples</div>
                )}
              </div>

              {/* Score center */}
              <div className="text-center space-y-3">
                <div className="text-xs text-slate-400 uppercase tracking-widest">Connection Confidence</div>
                <div className="text-5xl font-black text-white">{linkage.attributionScore.toFixed(1)}%</div>
                <span className={`inline-block text-xs font-bold px-3 py-1 rounded-full border ${connectionColor(linkage.attributionScore)}`}>
                  {connectionLabel(linkage.attributionScore)}
                </span>
              </div>

              {/* Persona B card */}
              <div className="bg-slate-900 rounded-xl p-4 border border-slate-700">
                <div className="text-xs text-slate-500 uppercase mb-1">{pB?.platform || linkage.targetPersonaPlatform}</div>
                <div className="text-lg font-bold text-cyan-400">@{linkage.targetPersonaHandle}</div>
                {linkage.targetSampleCount !== undefined && (
                  <div className="text-xs text-slate-400 mt-1">{linkage.targetSampleCount} samples</div>
                )}
              </div>
            </div>
          </div>

          {/* Factor breakdown */}
          <div>
            <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wide mb-3">Why Do We See This Connection?</h3>
            <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">
              {[
                { label: 'Identity / Username Match', score: linkage.identifierScore, max: 35, desc: 'Shared identifiers, PGP keys, cryptographic artifacts, shared handles' },
                { label: 'Writing Style Match', score: linkage.stylometricScore, max: 25, desc: 'Vocabulary richness, sentence structure, punctuation habits, function words' },
                { label: 'Activity Pattern Match', score: linkage.behavioralScore, max: 20, desc: 'Posting hours, timezone distribution, activity cadence, inter-post interval' },
                { label: 'Technical Connection', score: linkage.infrastructureScore, max: 20, desc: 'Shared hosting, Tor nodes, SSL certificates, network infrastructure' },
              ].map(factor => (
                <div
                  key={factor.label}
                  className={`bg-slate-800 border rounded-xl p-4 ${factor.score >= factor.max * 0.7 ? 'border-green-500/30' : factor.score > 0 ? 'border-cyan-500/20' : 'border-slate-600'}`}
                >
                  {factor.score >= factor.max * 0.7 && (
                    <span className="material-icons text-green-400 text-sm mb-1 block">check_circle</span>
                  )}
                  <div className="text-sm font-semibold text-white mb-1">{factor.label}</div>
                  <div className="text-2xl font-bold text-cyan-400">{factor.score.toFixed(1)} <span className="text-sm text-slate-400">/ {factor.max}</span></div>
                  {scoreBar(factor.score, factor.max)}
                  <div className="text-xs text-slate-400 mt-2">{factor.desc}</div>
                </div>
              ))}
            </div>
          </div>

          {/* AI Summary */}
          {linkage.aiExplanationSummary && (
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <span className="material-icons text-cyan-400 text-sm">psychology</span>
                <span className="text-sm font-semibold text-white uppercase tracking-wide">AI Investigation Summary</span>
                <span className="text-xs text-slate-500 ml-auto">Automated Synthesis</span>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">{linkage.aiExplanationSummary}</p>
            </div>
          )}

          {/* Missing evidence */}
          {linkage.missingEvidenceLayers && linkage.missingEvidenceLayers.length > 0 && (
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
              <div className="text-sm font-semibold text-white mb-3">Missing Evidence Layers</div>
              <div className="flex flex-wrap gap-2">
                {linkage.missingEvidenceLayers.map(m => (
                  <span key={m} className="text-xs px-2 py-1 bg-slate-700 text-slate-400 rounded border border-slate-600">{m}</span>
                ))}
              </div>
            </div>
          )}

          {/* Evidence items */}
          {linkage.evidenceItems && linkage.evidenceItems.length > 0 && (
            <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
              <div className="p-4 border-b border-slate-700 text-sm font-semibold text-white">Available Evidence ({linkage.evidenceItems.length})</div>
              <div className="divide-y divide-slate-700">
                {linkage.evidenceItems.map((item, i) => (
                  <div key={i} className="p-4 flex gap-3">
                    <span className="material-icons text-cyan-400 text-sm mt-0.5">fiber_manual_record</span>
                    <div>
                      <div className="text-sm text-white font-medium">{item.title || (item as any).evidenceType}</div>
                      <div className="text-xs text-slate-400 mt-0.5">{item.details || (item as any).description || (item as any).summary}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="text-xs text-slate-500 italic">
            ⚠ Connection scores reflect observable forensic feature overlap, not probabilistic identity claims. Scores are computed from available evidence only.
          </div>
        </>
      )}

      {!linkage && !loading && (
        <div className="text-center py-16 text-slate-500">
          <span className="material-icons text-5xl mb-3 block">compare_arrows</span>
          <div>Select two personas and click Recalculate Connection to compare them.</div>
        </div>
      )}
    </div>
  );
}

// ── Proposed Groups Tab ───────────────────────────────────────────────────────
function ProposedGroupsTab() {
  const [loading, setLoading] = useState(true);
  const [clusterResult, setClusterResult] = useState<ClusteringResult | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<ProposedActorGroup | null>(null);
  const [reviewDecisions, setReviewDecisions] = useState<Record<string, 'CONFIRMED' | 'FLAGGED'>>({});
  const [error, setError] = useState<string | null>(null);

  const loadClusterRun = async () => {
    setLoading(true);
    setError(null);
    try {
      let activeRunId: string | null = null;
      if (typeof window !== 'undefined') activeRunId = localStorage.getItem('dwd_active_run_id');
      let res: ClusteringResult;
      try {
        res = activeRunId ? await api.getClusterRunById(activeRunId) : await api.getLatestClusterRun();
      } catch {
        res = await api.getLatestClusterRun();
      }
      setClusterResult(res);
      if (res.proposed_groups?.length) setSelectedGroup(res.proposed_groups[0]);
    } catch (err: unknown) {
      const e = err as { message?: string };
      setError(e?.message || 'Failed to load clustering results.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClusterRun();
    const handler = (e: Event) => {
      const ce = e as CustomEvent<ClusteringResult | null>;
      if (ce.detail) {
        setClusterResult(ce.detail);
        if (ce.detail.proposed_groups?.length) setSelectedGroup(ce.detail.proposed_groups[0]);
      } else {
        loadClusterRun();
      }
    };
    window.addEventListener('dwd_cluster_run_updated', handler);
    return () => window.removeEventListener('dwd_cluster_run_updated', handler);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const confidenceBadge = (level: string) => {
    const cls: Record<string, string> = {
      HIGH: 'text-green-400 bg-green-400/10 border-green-400/30',
      MEDIUM: 'text-yellow-400 bg-yellow-400/10 border-yellow-400/30',
      LOW: 'text-red-400 bg-red-400/10 border-red-400/30',
    };
    const badgeCls = cls[level] || 'text-slate-400 bg-slate-400/10 border-slate-400/30';
    return <span className={`text-xs font-bold px-2 py-0.5 rounded border ${badgeCls}`}>{level} CONFIDENCE</span>;
  };

  if (loading) return (
    <div className="flex items-center justify-center py-16 text-slate-400">
      <span className="material-icons animate-spin mr-2">sync</span> Loading clustering results...
    </div>
  );
  if (error) return (
    <div className="p-6 bg-red-900/20 border border-red-500/30 rounded-xl text-red-300 text-sm">
      {error}
      <button onClick={loadClusterRun} className="ml-3 text-xs underline">Retry</button>
    </div>
  );
  if (!clusterResult?.proposed_groups?.length) return (
    <div className="text-center py-16 text-slate-500">
      <span className="material-icons text-5xl mb-3 block">groups</span>
      <div>No clustering results yet. Run the clustering engine from Actor Discovery first.</div>
    </div>
  );

  const groups = clusterResult.proposed_groups;

  return (
    <div className="grid xl:grid-cols-3 gap-6">
      {/* Group list */}
      <div className="xl:col-span-1 space-y-3">
        <h3 className="text-xs text-slate-400 uppercase tracking-wide mb-2">
          {groups.length} Candidate Threat Actor Groups
        </h3>
        {groups.map(g => (
          <button
            key={g.group_id}
            onClick={() => setSelectedGroup(g)}
            className={`w-full text-left bg-slate-800 border rounded-xl p-4 transition-all hover:border-cyan-500/40
              ${selectedGroup?.group_id === g.group_id ? 'border-cyan-500 bg-slate-700' : 'border-slate-700'}`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-mono text-slate-400">ACTOR-GRP-{String(g.cluster_id).padStart(3, '0')}</span>
              {confidenceBadge(g.confidence_level)}
            </div>
            <div className="text-sm font-semibold text-white">{g.group_id}</div>
            <div className="text-xs text-slate-400 mt-1">{g.member_count} handles · {(g.intra_group_similarity * 100).toFixed(0)}% similarity</div>
            {reviewDecisions[g.group_id] && (
              <div className={`text-xs font-bold mt-1 ${reviewDecisions[g.group_id] === 'CONFIRMED' ? 'text-green-400' : 'text-red-400'}`}>
                ● {reviewDecisions[g.group_id]}
              </div>
            )}
          </button>
        ))}
      </div>

      {/* Group detail */}
      {selectedGroup && (
        <div className="xl:col-span-2 space-y-4">
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
            <div className="flex justify-between items-start mb-4">
              <div>
                <div className="text-xs font-mono text-slate-400 mb-1">ACTOR-GRP-{String(selectedGroup.cluster_id).padStart(3, '0')}</div>
                <h2 className="text-xl font-bold text-white">{selectedGroup.group_id}</h2>
                <div className="text-sm text-slate-400 mt-1">{selectedGroup.member_count} handles grouped by unsupervised ML</div>
              </div>
              {confidenceBadge(selectedGroup.confidence_level)}
            </div>

            {/* Members */}
            <div className="space-y-2 mb-4">
              <div className="text-xs text-slate-400 uppercase tracking-wide mb-2">Associated Handles</div>
              <div className="flex flex-wrap gap-2">
                {selectedGroup.members.map(m => (
                  <div key={m.persona_id} className="flex items-center gap-2 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2">
                    <span className="material-icons text-xs text-cyan-400">person</span>
                    <span className="text-sm font-mono text-white">@{m.handle}</span>
                    <span className="text-xs text-slate-500">{m.platform}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Evidence */}
            {selectedGroup.forensic_explanation && (
              <div className="bg-slate-900 rounded-lg p-4 mb-4">
                <div className="text-xs text-slate-400 uppercase tracking-wide mb-2">Forensic Explanation</div>
                <p className="text-sm text-slate-300 leading-relaxed">{selectedGroup.forensic_explanation}</p>
              </div>
            )}

            {selectedGroup.writing_style_evidence.length > 0 && (
              <div className="mb-3">
                <div className="text-xs text-slate-400 uppercase mb-2">Writing Style Evidence</div>
                <div className="flex flex-wrap gap-1">
                  {selectedGroup.writing_style_evidence.map((e, i) => (
                    <span key={i} className="text-xs bg-cyan-900/40 text-cyan-300 border border-cyan-700/40 px-2 py-0.5 rounded">{e}</span>
                  ))}
                </div>
              </div>
            )}

            {selectedGroup.behavioral_evidence.length > 0 && (
              <div className="mb-4">
                <div className="text-xs text-slate-400 uppercase mb-2">Behavioral Evidence</div>
                <div className="flex flex-wrap gap-1">
                  {selectedGroup.behavioral_evidence.map((e, i) => (
                    <span key={i} className="text-xs bg-purple-900/40 text-purple-300 border border-purple-700/40 px-2 py-0.5 rounded">{e}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Review actions */}
            <div className="flex gap-3 pt-2 border-t border-slate-700">
              <button
                onClick={() => setReviewDecisions(d => ({ ...d, [selectedGroup.group_id]: 'CONFIRMED' }))}
                className="flex items-center gap-2 px-4 py-2 bg-green-700 hover:bg-green-600 rounded-lg text-sm font-semibold text-white"
              >
                <span className="material-icons text-sm">check_circle</span>Confirm Group
              </button>
              <button
                onClick={() => setReviewDecisions(d => ({ ...d, [selectedGroup.group_id]: 'FLAGGED' }))}
                className="flex items-center gap-2 px-4 py-2 bg-red-800 hover:bg-red-700 rounded-lg text-sm font-semibold text-white"
              >
                <span className="material-icons text-sm">flag</span>Flag for Review
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function GroupAnalysisPage() {
  const [activeTab, setActiveTab] = useState<'cross-persona' | 'proposed-groups'>('proposed-groups');

  const tabs = [
    { id: 'proposed-groups' as const, label: 'Proposed Threat Actor Groups', icon: 'groups' },
    { id: 'cross-persona' as const, label: 'Cross-Persona Analysis', icon: 'compare_arrows' },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6">
      {/* Header */}
      <div className="mb-6">
        <div className="text-xs text-cyan-400 font-mono mb-1 uppercase tracking-widest">WORKFLOW STAGE 05 · GROUP ANALYSIS</div>
        <h1 className="text-2xl font-bold text-white">Group Analysis</h1>
        <p className="text-sm text-slate-400 mt-1">Review proposed threat actor groups and compare individual persona connections</p>
      </div>

      {/* Tab switcher */}
      <div className="flex gap-1 bg-slate-800 border border-slate-700 rounded-xl p-1 mb-6 w-fit">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all
              ${activeTab === tab.id
                ? 'bg-cyan-600 text-white shadow'
                : 'text-slate-400 hover:text-white hover:bg-slate-700'}`}
          >
            <span className="material-icons text-sm">{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 'cross-persona' ? <CrossPersonaTab /> : <ProposedGroupsTab />}
    </div>
  );
}
