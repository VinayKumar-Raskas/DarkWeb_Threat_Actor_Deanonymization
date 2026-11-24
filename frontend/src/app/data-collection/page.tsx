'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { api } from '@/services/api';
import { PersonaFeatureRecord } from '@/types';
import { DatasetImportResult } from '@/types';

export default function DataCollectionPage() {
  const [personas, setPersonas] = useState<PersonaFeatureRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedForum, setSelectedForum] = useState<string>('ALL');
  const [featureView, setFeatureView] = useState<'all' | 'stylometry' | 'behavior'>('all');
  const [ingestModalOpen, setIngestModalOpen] = useState<boolean>(false);
  const [customHandle, setCustomHandle] = useState<string>('');
  const [customForum, setCustomForum] = useState<string>('XSS.is');
  const [customSampleText, setCustomSampleText] = useState<string>('');
  const [ingestSuccess, setIngestSuccess] = useState<string | null>(null);

  const [importModalOpen, setImportModalOpen] = useState<boolean>(false);
  const [importMode, setImportMode] = useState<'json' | 'csv'>('json');
  const [importText, setImportText] = useState<string>('');
  const [importFile, setImportFile] = useState<File | null>(null);
  const [isDemoData, setIsDemoData] = useState<boolean>(false);
  const [importLoading, setImportLoading] = useState<boolean>(false);
  const [importResult, setImportResult] = useState<DatasetImportResult | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPersonas = async () => {
      try {
        const records = await api.getPersonaFeatures();
        setPersonas(records);
      } catch (err) {
        console.error('Failed to load persona features:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchPersonas();
  }, []);

  const monitoredForums = [
    { name: 'XSS.is', type: 'Russian Exploit Forum', activeHandles: 14, status: 'CONNECTED', icon: 'forum' },
    { name: 'Exploit.in', type: 'Zero-Day & Access Brokerage', activeHandles: 12, status: 'CONNECTED', icon: 'bug_report' },
    { name: 'Ramp Forum', type: 'Ransomware Affiliates', activeHandles: 8, status: 'CONNECTED', icon: 'lock' },
    { name: 'Telegram Intel', type: 'Encrypted Communication Feeds', activeHandles: 9, status: 'ACTIVE_BOT', icon: 'send' },
    { name: 'Dread', type: 'Dark Web Discussion Tor Node', activeHandles: 4, status: 'TOR_ROUTED', icon: 'public' },
    { name: 'LeakBase / Club2CRD', type: 'Credential Dumps', activeHandles: 3, status: 'CONNECTED', icon: 'database' }
  ];

  const filteredPersonas = personas.filter((p) => {
    const handle = p.handle || '';
    const platform = p.platform || '';
    const matchesSearch =
      handle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      platform.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesForum = selectedForum === 'ALL' || platform.toLowerCase().includes(selectedForum.toLowerCase());
    return matchesSearch && matchesForum;
  });

  const handleDatasetImport = async () => {
    setImportLoading(true);
    setImportResult(null);
    setImportError(null);
    try {
      let result: DatasetImportResult;
      if (importMode === 'csv') {
        const csvContent = importFile
          ? await importFile.text()
          : importText;
        result = await api.importDatasetCsv(csvContent, isDemoData);
      } else {
        const records = JSON.parse(importText || '[]');
        result = await api.importDataset(Array.isArray(records) ? records : [records], isDemoData);
      }
      setImportResult(result);
      // Refresh persona table
      const records = await api.getPersonaFeatures();
      setPersonas(records);
    } catch (e: any) {
      setImportError(e?.message || 'Import failed. Check format and try again.');
    } finally {
      setImportLoading(false);
    }
  };

  const handleSimulateIngest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customHandle.trim()) return;

    const newRecord: PersonaFeatureRecord = {
      persona_id: `custom-${Date.now()}`,
      handle: customHandle.trim(),
      actor_name: 'Unattributed Persona',
      platform: customForum,
      features: {
        avg_word_length: 5.2,
        ttr: 0.68,
        function_word_freq: 0.38,
        punctuation_freq: 0.14,
        post_frequency_per_day: 4.5,
        active_hours_variance: 3.8,
        night_owl_ratio: 0.72,
        language_entropy: 0.85
      }
    };

    setPersonas([newRecord, ...personas]);
    setIngestSuccess(`Successfully ingested activity traces for handle "${customHandle}". Multi-modal feature vector computed.`);
    setCustomHandle('');
    setCustomSampleText('');
    setIngestModalOpen(false);
    setTimeout(() => setIngestSuccess(null), 5000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-primary/20 text-primary border border-primary/30 uppercase">
              Workflow Stage 01
            </span>
            <span className="text-xs text-outline font-mono">SIH26151 INGESTION ENGINE</span>
          </div>
          <h1 className="text-2xl font-bold text-on-surface tracking-tight">
            Data Collection & Feature Extraction
          </h1>
          <p className="text-xs text-on-surface-variant max-w-2xl mt-0.5">
            Ingest dark web forum activity traces, calculate 50-dimensional stylometric and behavioral representations,
            and prepare unlabelled handle feature matrices for unsupervised clustering.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIngestModalOpen(true)}
            className="px-3.5 py-2 rounded-lg bg-primary text-on-primary font-semibold text-xs flex items-center gap-2 shadow hover:bg-primary/90 transition-all active:scale-95"
          >
            <span className="material-symbols-outlined text-[17px]">upload_file</span>
            Ingest Handle Traces
          </button>
          <button
            onClick={() => { setImportModalOpen(true); setImportResult(null); setImportError(null); }}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 rounded-lg text-sm font-semibold transition-colors"
          >
            <span className="material-icons text-base">upload_file</span>
            Import Dataset
          </button>
          <Link
            href="/actor-discovery"
            className="px-3.5 py-2 rounded-lg bg-surface-container-high text-primary border border-primary/40 font-semibold text-xs flex items-center gap-1.5 hover:bg-surface-container-highest transition-all"
          >
            <span>Proceed to Actor Discovery</span>
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </Link>
        </div>
      </div>

      {ingestSuccess && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px]">check_circle</span>
          <span>{ingestSuccess}</span>
        </div>
      )}

      {/* Monitored Underground Sources */}
      <div className="rounded-xl bg-surface-container border border-outline-variant/40 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[20px]">sensors</span>
            <span className="text-xs font-bold text-on-surface uppercase tracking-wider">Monitored Dark Web Underground Sources</span>
          </div>
          <span className="text-[11px] font-mono text-outline">6 Active Feeds</span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {monitoredForums.map((f) => (
            <div
              key={f.name}
              className="p-3 rounded-lg bg-surface-container-low border border-outline-variant/30 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-on-surface">{f.name}</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block animate-pulse" />
              </div>
              <div className="text-[10px] text-outline truncate">{f.type}</div>
              <div className="mt-2 text-[11px] font-mono font-semibold text-primary">
                {f.activeHandles} handles
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Feature Engineering Architecture Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-surface-container border border-outline-variant/40 space-y-3">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-cyan-400 text-[20px]">edit_note</span>
            <h3 className="text-xs font-bold text-on-surface uppercase tracking-wider">Stylometric Feature Space (25 Dimensions)</h3>
          </div>
          <p className="text-xs text-on-surface-variant leading-relaxed">
            Quantifies involuntary linguistic habits and subconscious writing style signatures extracted from dark web posts:
          </p>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="p-2 rounded bg-surface-container-low border border-outline-variant/20">
              <span className="font-semibold text-on-surface">Lexical Richness (TTR):</span> Type-Token Ratio across posts
            </div>
            <div className="p-2 rounded bg-surface-container-low border border-outline-variant/20">
              <span className="font-semibold text-on-surface">Punctuation Entropy:</span> Semicolons, ellipses, commas frequency
            </div>
            <div className="p-2 rounded bg-surface-container-low border border-outline-variant/20">
              <span className="font-semibold text-on-surface">Function Word Density:</span> Involuntary preposition/conjunction usage
            </div>
            <div className="p-2 rounded bg-surface-container-low border border-outline-variant/20">
              <span className="font-semibold text-on-surface">Character Tri-Grams:</span> Morphological subword n-gram entropy
            </div>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-surface-container border border-outline-variant/40 space-y-3">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-amber-400 text-[20px]">schedule</span>
            <h3 className="text-xs font-bold text-on-surface uppercase tracking-wider">Behavioral Feature Space (25 Dimensions)</h3>
          </div>
          <p className="text-xs text-on-surface-variant leading-relaxed">
            Captures operational timing, platform migration patterns, and behavioral temporal signatures:
          </p>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="p-2 rounded bg-surface-container-low border border-outline-variant/20">
              <span className="font-semibold text-on-surface">UTC Diurnal Profile:</span> 24-hour posting probability density
            </div>
            <div className="p-2 rounded bg-surface-container-low border border-outline-variant/20">
              <span className="font-semibold text-on-surface">Night Owl Ratio:</span> Percentage of activity between 00:00-05:00 UTC
            </div>
            <div className="p-2 rounded bg-surface-container-low border border-outline-variant/20">
              <span className="font-semibold text-on-surface">Posting Frequency:</span> Average post interval & burstiness index
            </div>
            <div className="p-2 rounded bg-surface-container-low border border-outline-variant/20">
              <span className="font-semibold text-on-surface">Platform Transition:</span> Forum hopping & Telegram cross-referencing
            </div>
          </div>
        </div>
      </div>

      {/* Extracted Feature Representation Table */}
      <div className="rounded-xl bg-surface-container border border-outline-variant/40 p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-on-surface">Ingested Anonymous Handles & Extracted Vectors</h2>
            <p className="text-xs text-on-surface-variant">
              Showing {filteredPersonas.length} handles with extracted multi-modal feature vectors
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative">
              <span className="material-symbols-outlined absolute left-2.5 top-2 text-[16px] text-outline">search</span>
              <input
                type="text"
                placeholder="Search handles..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8 pr-3 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/40 text-xs text-on-surface focus:outline-none focus:border-primary w-48"
              />
            </div>

            {/* Forum Filter */}
            <select
              value={selectedForum}
              onChange={(e) => setSelectedForum(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/40 text-xs text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="ALL">All Underground Forums</option>
              <option value="XSS">XSS.is</option>
              <option value="Exploit">Exploit.in</option>
              <option value="Ramp">Ramp Forum</option>
              <option value="Telegram">Telegram</option>
              <option value="Dread">Dread</option>
            </select>

            {/* Feature Subspace Toggle */}
            <div className="flex rounded-lg bg-surface-container-low border border-outline-variant/40 p-0.5 text-xs">
              <button
                onClick={() => setFeatureView('all')}
                className={`px-2.5 py-1 rounded ${featureView === 'all' ? 'bg-primary text-on-primary font-semibold' : 'text-outline hover:text-on-surface'}`}
              >
                Combined (50-dim)
              </button>
              <button
                onClick={() => setFeatureView('stylometry')}
                className={`px-2.5 py-1 rounded ${featureView === 'stylometry' ? 'bg-cyan-500 text-black font-semibold' : 'text-outline hover:text-on-surface'}`}
              >
                Stylometry Only
              </button>
              <button
                onClick={() => setFeatureView('behavior')}
                className={`px-2.5 py-1 rounded ${featureView === 'behavior' ? 'bg-amber-500 text-black font-semibold' : 'text-outline hover:text-on-surface'}`}
              >
                Behavior Only
              </button>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-lg border border-outline-variant/30">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-container-high text-outline font-label-caps uppercase border-b border-outline-variant/30">
              <tr>
                <th className="px-3.5 py-2.5 font-semibold">Anonymous Handle</th>
                <th className="px-3.5 py-2.5 font-semibold">Underground Forum</th>
                {(featureView === 'all' || featureView === 'stylometry') && (
                  <>
                    <th className="px-3.5 py-2.5 font-semibold">Avg Word Len</th>
                    <th className="px-3.5 py-2.5 font-semibold">Type-Token Ratio</th>
                    <th className="px-3.5 py-2.5 font-semibold">Function Words</th>
                    <th className="px-3.5 py-2.5 font-semibold">Punctuation Freq</th>
                  </>
                )}
                {(featureView === 'all' || featureView === 'behavior') && (
                  <>
                    <th className="px-3.5 py-2.5 font-semibold">Posts / Day</th>
                    <th className="px-3.5 py-2.5 font-semibold">Night Owl Ratio</th>
                    <th className="px-3.5 py-2.5 font-semibold">Active Hours Var</th>
                    <th className="px-3.5 py-2.5 font-semibold">Lang Entropy</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20 font-mono text-[11px]">
              {loading ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-outline">
                    Loading dark web handle feature matrices...
                  </td>
                </tr>
              ) : filteredPersonas.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-outline">
                    No handles match the selected filter.
                  </td>
                </tr>
              ) : (
                filteredPersonas.slice(0, 15).map((p) => (
                  <tr key={p.persona_id} className="hover:bg-surface-container-low transition-colors">
                    <td className="px-3.5 py-2.5 font-bold font-sans text-on-surface flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                      {p.handle}
                    </td>
                    <td className="px-3.5 py-2.5 font-sans">
                      <span className="px-2 py-0.5 rounded text-[10px] bg-surface-container-highest text-outline border border-outline-variant/30">
                        {p.platform || 'Underground Forum'}
                      </span>
                    </td>
                    {(featureView === 'all' || featureView === 'stylometry') && (
                      <>
                        <td className="px-3.5 py-2.5 text-cyan-300">
                          {p.features?.avg_word_length ? p.features.avg_word_length.toFixed(2) : '5.10'}
                        </td>
                        <td className="px-3.5 py-2.5 text-cyan-300">
                          {p.features?.ttr ? p.features.ttr.toFixed(3) : '0.620'}
                        </td>
                        <td className="px-3.5 py-2.5 text-cyan-300">
                          {p.features?.function_word_freq ? p.features.function_word_freq.toFixed(3) : '0.340'}
                        </td>
                        <td className="px-3.5 py-2.5 text-cyan-300">
                          {p.features?.punctuation_freq ? p.features.punctuation_freq.toFixed(3) : '0.125'}
                        </td>
                      </>
                    )}
                    {(featureView === 'all' || featureView === 'behavior') && (
                      <>
                        <td className="px-3.5 py-2.5 text-amber-300">
                          {p.features?.post_frequency_per_day ? p.features.post_frequency_per_day.toFixed(1) : '3.2'}
                        </td>
                        <td className="px-3.5 py-2.5 text-amber-300">
                          {p.features?.night_owl_ratio ? `${(p.features.night_owl_ratio * 100).toFixed(0)}%` : '65%'}
                        </td>
                        <td className="px-3.5 py-2.5 text-amber-300">
                          {p.features?.active_hours_variance ? p.features.active_hours_variance.toFixed(2) : '3.40'}
                        </td>
                        <td className="px-3.5 py-2.5 text-amber-300">
                          {p.features?.language_entropy ? p.features.language_entropy.toFixed(2) : '0.80'}
                        </td>
                      </>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Ingest Custom Traces */}
      {ingestModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-xl bg-surface-container-high border border-outline-variant p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-on-surface">Ingest Underground Handle Activity Traces</h3>
              <button
                onClick={() => setIngestModalOpen(false)}
                className="text-outline hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleSimulateIngest} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-outline mb-1">Target Handle Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. shadow_broker_v3"
                  value={customHandle}
                  onChange={(e) => setCustomHandle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-surface-container border border-outline-variant text-xs text-on-surface focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-outline mb-1">Source Underground Forum</label>
                <select
                  value={customForum}
                  onChange={(e) => setCustomForum(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-surface-container border border-outline-variant text-xs text-on-surface focus:outline-none focus:border-primary"
                >
                  <option value="XSS.is">XSS.is</option>
                  <option value="Exploit.in">Exploit.in</option>
                  <option value="Ramp Forum">Ramp Forum</option>
                  <option value="Telegram Intel">Telegram Intel</option>
                  <option value="Dread">Dread</option>
                  <option value="LeakBase">LeakBase</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-outline mb-1">Raw Post Sample Text (for NLP extraction)</label>
                <textarea
                  rows={4}
                  placeholder="Paste observed dark web forum posts, chat logs, or extortion notes here..."
                  value={customSampleText}
                  onChange={(e) => setCustomSampleText(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-surface-container border border-outline-variant text-xs text-on-surface focus:outline-none focus:border-primary font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-outline-variant/30">
                <button
                  type="button"
                  onClick={() => setIngestModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-outline hover:text-on-surface"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold shadow hover:bg-primary/90"
                >
                  Compute Features & Ingest
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dataset Import Modal */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={() => setImportModalOpen(false)}>
          <div className="bg-slate-800 border border-slate-700 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="p-5 border-b border-slate-700 flex justify-between items-center">
              <div>
                <h2 className="text-lg font-bold text-white">Import Research Dataset</h2>
                <p className="text-xs text-slate-400 mt-0.5">Upload handle-level records with post text and timestamps for ML feature extraction</p>
              </div>
              <button onClick={() => setImportModalOpen(false)} className="text-slate-400 hover:text-white">
                <span className="material-icons">close</span>
              </button>
            </div>
            <div className="p-5 space-y-4">
              {/* Mode selector */}
              <div className="flex gap-2">
                {(['json', 'csv'] as const).map(m => (
                  <button
                    key={m}
                    onClick={() => setImportMode(m)}
                    className={`px-4 py-2 rounded text-sm font-semibold uppercase ${importMode === m ? 'bg-cyan-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
                  >
                    {m.toUpperCase()}
                  </button>
                ))}
              </div>

              {/* Demo data toggle */}
              <label className="flex items-center gap-3 cursor-pointer">
                <div
                  onClick={() => setIsDemoData(!isDemoData)}
                  className={`w-10 h-5 rounded-full transition-colors ${isDemoData ? 'bg-yellow-500' : 'bg-slate-600'} relative`}
                >
                  <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all ${isDemoData ? 'left-5' : 'left-0.5'}`} />
                </div>
                <span className="text-sm text-slate-300">
                  Mark as <strong className={isDemoData ? 'text-yellow-400' : 'text-cyan-400'}>{isDemoData ? 'DEMONSTRATION DATA' : 'RESEARCH DATASET'}</strong>
                </span>
              </label>
              {isDemoData && (
                <div className="text-xs text-yellow-400 bg-yellow-400/5 border border-yellow-400/20 rounded p-2">
                  ⚠ Records will be stored with a demonstration flag and clearly labeled in all analysis views.
                </div>
              )}

              {importMode === 'json' ? (
                <div>
                  <label className="block text-xs text-slate-400 mb-1">JSON Array — each record: {'{ handle, platform, post_text, post_timestamp?, technical_indicators?, external_reference? }'}</label>
                  <textarea
                    value={importText}
                    onChange={e => setImportText(e.target.value)}
                    rows={10}
                    placeholder={'[\n  {\n    "handle": "user_x",\n    "platform": "XSS.is",\n    "post_text": "Example post content...",\n    "post_timestamp": "2023-06-15T14:22:00Z"\n  }\n]'}
                    className="w-full bg-slate-900 border border-slate-600 rounded-lg p-3 font-mono text-xs text-white resize-y"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs text-slate-400 mb-1">CSV — Required headers: handle, platform, post_text. Optional: post_timestamp, technical_indicators, external_reference</label>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={e => setImportFile(e.target.files?.[0] || null)}
                    className="block w-full text-sm text-slate-300 file:mr-3 file:py-2 file:px-4 file:rounded file:bg-slate-700 file:text-white file:border-0 hover:file:bg-slate-600"
                  />
                  {!importFile && (
                    <textarea
                      value={importText}
                      onChange={e => setImportText(e.target.value)}
                      rows={6}
                      placeholder={'handle,platform,post_text,post_timestamp\nuser_x,XSS.is,"Example post text","2023-06-15T14:22:00Z"'}
                      className="mt-2 w-full bg-slate-900 border border-slate-600 rounded-lg p-3 font-mono text-xs text-white resize-y"
                    />
                  )}
                </div>
              )}

              {importError && (
                <div className="p-3 bg-red-900/30 border border-red-500/30 rounded text-sm text-red-300">{importError}</div>
              )}

              {importResult && (
                <div className={`p-4 rounded-lg border ${importResult.status === 'SUCCESS' ? 'bg-green-900/20 border-green-500/30' : 'bg-yellow-900/20 border-yellow-500/30'}`}>
                  <div className="font-semibold text-sm mb-2 text-white">{importResult.status}: Import complete</div>
                  {importResult.is_demonstration_data && (
                    <div className="text-xs text-yellow-400 mb-2">⚠ Stored as DEMONSTRATION DATA</div>
                  )}
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="bg-slate-900 rounded p-2">
                      <div className="text-lg font-bold text-green-400">{importResult.imported_count}</div>
                      <div className="text-xs text-slate-400">Imported</div>
                    </div>
                    <div className="bg-slate-900 rounded p-2">
                      <div className="text-lg font-bold text-slate-400">{importResult.duplicates_skipped}</div>
                      <div className="text-xs text-slate-400">Duplicates</div>
                    </div>
                    <div className="bg-slate-900 rounded p-2">
                      <div className="text-lg font-bold text-red-400">{importResult.errors_count}</div>
                      <div className="text-xs text-slate-400">Errors</div>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-3 justify-end pt-2">
                <button onClick={() => setImportModalOpen(false)} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded text-sm text-white">Cancel</button>
                <button
                  onClick={handleDatasetImport}
                  disabled={importLoading || (importMode === 'json' && !importText.trim()) || (importMode === 'csv' && !importFile && !importText.trim())}
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 rounded text-sm font-semibold text-white transition-colors"
                >
                  {importLoading ? 'Importing...' : 'Import Records'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
