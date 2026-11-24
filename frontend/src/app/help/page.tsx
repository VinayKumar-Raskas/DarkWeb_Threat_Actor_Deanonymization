'use client';

import React from 'react';

export default function HelpPage() {
  return (
    <div className="p-6 max-w-[1400px] mx-auto space-y-8 font-sans">
      {/* Page Title */}
      <div className="border-b border-outline-variant/40 pb-5">
        <div className="flex items-center gap-2 mb-1">
          <span className="font-label-caps text-xs text-primary font-bold tracking-widest uppercase">
            OPERATIONAL DOCUMENTATION & FIELD GUIDE
          </span>
          <span className="px-2 py-0.5 text-[10px] font-mono rounded bg-primary/15 text-primary border border-primary/30">
            SYSTEM MANUAL v1.0
          </span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-on-surface">
          Threat Intelligence Analyst Field Guide & API Setup
        </h1>
        <p className="text-sm text-on-surface-variant max-w-3xl mt-1">
          Comprehensive manual for dark-web threat actor attribution, unsupervised machine learning algorithms, dimensionality reduction interpretation, and external cyber threat intelligence (CTI) API configuration.
        </p>
      </div>

      {/* Section 1: API Configuration & Key Acquisition Instructions */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-primary font-mono text-sm font-bold uppercase">
          <span className="material-symbols-outlined text-[18px]">key</span>
          <span>1. External Cybersecurity API Configuration</span>
        </div>

        <div className="card-panel p-5 space-y-4">
          <p className="text-xs text-on-surface-variant leading-relaxed">
            All API keys and credentials must be set in your root <code className="text-primary font-mono bg-surface-container-high px-1.5 py-0.5 rounded">.env</code> file. The platform is architected with graceful degradation: <strong className="text-on-surface">if any API key is missing or unavailable, the application starts normally and operates in offline/benchmark mode with all core functionality intact.</strong>
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
            {/* OTX */}
            <div className="p-4 rounded bg-surface-container-low border border-outline-variant/40 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-on-surface">AlienVault OTX (Open Threat Exchange)</span>
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-primary/20 text-primary">Free Key</span>
              </div>
              <p className="text-on-surface-variant text-[11px]">
                Provides global threat pulses, malware hashes, adversary infrastructure, and IP indicators.
              </p>
              <div className="text-[11px] text-outline space-y-1">
                <div><strong>Steps to obtain:</strong></div>
                <div>1. Register free at <a href="https://otx.alienvault.com" target="_blank" rel="noreferrer" className="text-primary underline">https://otx.alienvault.com</a></div>
                <div>2. Navigate to your Profile Settings &rarr; API Key.</div>
                <div>3. Add to <code className="text-primary">.env</code>: <code className="text-emerald-400">OTX_API_KEY=your_key_here</code></div>
              </div>
            </div>

            {/* Abuse.ch */}
            <div className="p-4 rounded bg-surface-container-low border border-outline-variant/40 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-on-surface">Abuse.ch ThreatFox / URLhaus</span>
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-500/20 text-emerald-300">Free Key</span>
              </div>
              <p className="text-on-surface-variant text-[11px]">
                Community-driven repository of indicators of compromise (IOCs) associated with ransomware and botnets.
              </p>
              <div className="text-[11px] text-outline space-y-1">
                <div><strong>Steps to obtain:</strong></div>
                <div>1. Create a free account at <a href="https://threatfox.abuse.ch" target="_blank" rel="noreferrer" className="text-primary underline">https://threatfox.abuse.ch</a></div>
                <div>2. Go to your Account Dashboard &rarr; API Key.</div>
                <div>3. Add to <code className="text-primary">.env</code>: <code className="text-emerald-400">ABUSE_CH_API_KEY=your_key_here</code></div>
              </div>
            </div>

            {/* Ransomware.live */}
            <div className="p-4 rounded bg-surface-container-low border border-outline-variant/40 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-on-surface">Ransomware.live Feed</span>
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-amber-500/20 text-amber-300">No Key Needed</span>
              </div>
              <p className="text-on-surface-variant text-[11px]">
                Public feed cataloging active ransomware cartels, darknet captive portals, and declared victim organizations.
              </p>
              <div className="text-[11px] text-outline space-y-1">
                <div><strong>Configuration:</strong></div>
                <div>Public API base URL is pre-configured by default.</div>
                <div>Optional override in <code className="text-primary">.env</code>: <code className="text-emerald-400">RANSOMWARE_API_BASE_URL=https://api.ransomware.live/v2</code></div>
              </div>
            </div>

            {/* Python ML Service */}
            <div className="p-4 rounded bg-surface-container-low border border-outline-variant/40 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-on-surface">Python ML Microservice</span>
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-primary/20 text-primary">Local Service</span>
              </div>
              <p className="text-on-surface-variant text-[11px]">
                FastAPI microservice executing Scikit-learn clustering, PCA, t-SNE, and anomaly detection.
              </p>
              <div className="text-[11px] text-outline space-y-1">
                <div><strong>Execution command:</strong></div>
                <div><code className="text-primary">python ml-service/run.py</code> (runs on port 8000)</div>
                <div>Backend config in <code className="text-primary">.env</code>: <code className="text-emerald-400">ML_SERVICE_URL=http://localhost:8000</code></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Machine Learning & Dimensionality Reduction Concepts */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-primary font-mono text-sm font-bold uppercase">
          <span className="material-symbols-outlined text-[18px]">analytics</span>
          <span>2. Unsupervised Learning Algorithms & Mathematical Foundations</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs font-mono">
          <div className="card-panel p-4 space-y-2">
            <span className="text-primary font-bold text-sm block">K-Means & K-Means++</span>
            <p className="text-on-surface-variant text-[11px] leading-relaxed">
              Partitions $n$ personas into $k$ Voronoi cells by minimizing within-cluster variance (WCSS). K-Means++ initializes cluster seeds proportionally to squared distance, preventing sub-optimal local minima.
            </p>
          </div>

          <div className="card-panel p-4 space-y-2">
            <span className="text-emerald-400 font-bold text-sm block">K-Medoids (PAM)</span>
            <p className="text-on-surface-variant text-[11px] leading-relaxed">
              Partitioning Around Medoids chooses actual dataset points as cluster centers. Substantially more robust to darknet outliers and arbitrary non-Euclidean distance metrics (Manhattan, Cosine).
            </p>
          </div>

          <div className="card-panel p-4 space-y-2">
            <span className="text-amber-400 font-bold text-sm block">Hierarchical & DBSCAN</span>
            <p className="text-on-surface-variant text-[11px] leading-relaxed">
              Agglomerative Hierarchical builds nested linkage trees (Complete, Average, Single). DBSCAN discovers arbitrary non-spherical density shapes and isolates rogue personas as noise points ($C = -1$).
            </p>
          </div>

          <div className="card-panel p-4 space-y-2">
            <span className="text-rose-400 font-bold text-sm block">Isolation Forest & LOF</span>
            <p className="text-on-surface-variant text-[11px] leading-relaxed">
              iForest isolates anomalous profiles via random recursive partitioning trees. Local Outlier Factor (LOF) compares local density relative to k-nearest neighbors, highlighting sockpuppets and abnormal accounts.
            </p>
          </div>
        </div>

        {/* PCA vs t-SNE Comparison Guide */}
        <div className="card-panel p-5 space-y-3 font-mono text-xs">
          <span className="text-sm font-bold text-on-surface block">
            PCA vs t-SNE: How to Interpret Comparative Scatter Projections
          </span>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[11px] text-on-surface-variant">
            <div className="p-3 rounded bg-surface-container-low border border-outline-variant/30 space-y-1.5">
              <span className="text-primary font-bold block">Principal Component Analysis (PCA)</span>
              <p>
                Linear transformation that projects high-dimensional features onto orthogonal axes that maximize variance.
              </p>
              <ul className="list-disc list-inside space-y-0.5 text-outline">
                <li>Preserves global distances between threat actor families.</li>
                <li>Distance between points is directly proportional to vector variance.</li>
                <li>Scree plot indicates the percentage of information retained in 2D space.</li>
              </ul>
            </div>

            <div className="p-3 rounded bg-surface-container-low border border-outline-variant/30 space-y-1.5">
              <span className="text-emerald-400 font-bold block">t-Distributed Stochastic Neighbor Embedding (t-SNE)</span>
              <p>
                Non-linear manifold learning technique that models pairwise similarities via Student-t distributions.
              </p>
              <ul className="list-disc list-inside space-y-0.5 text-outline">
                <li>Excels at preserving local neighborhood clusters and subtle stylistic groups.</li>
                <li>Reveals tightly coupled persona clusters (e.g. LockBit affiliates or ShinyHunters brokers).</li>
                <li>Perplexity parameter controls the balance between local and global structure.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Deterministic Attribution Formula */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-primary font-mono text-sm font-bold uppercase">
          <span className="material-symbols-outlined text-[18px]">balance</span>
          <span>3. Deterministic 4-Factor Attribution Scoring Architecture</span>
        </div>

        <div className="card-panel p-5 space-y-4 text-xs font-mono">
          <p className="text-on-surface-variant leading-relaxed">
            The platform calculates persona attribution confidence scores using a deterministic four-factor formula rather than a black-box model. Each evidence category carries an approved weight:
          </p>

          <div className="p-3 rounded bg-surface-container-low border border-outline-variant/40 text-center text-sm font-bold text-primary">
            Attribution Score = (0.35 &times; Identifiers) + (0.25 &times; Stylometry) + (0.20 &times; Behavior) + (0.20 &times; Infrastructure)
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center">
            <div className="p-3 rounded bg-surface-container-high border border-outline-variant/30">
              <span className="text-primary font-bold text-lg block">35%</span>
              <span className="text-[11px] text-on-surface block font-semibold">Identifiers</span>
              <span className="text-[10px] text-outline">PGP Keys, Crypto Wallets, Tox, Emails</span>
            </div>
            <div className="p-3 rounded bg-surface-container-high border border-outline-variant/30">
              <span className="text-emerald-400 font-bold text-lg block">25%</span>
              <span className="text-[11px] text-on-surface block font-semibold">Stylometry</span>
              <span className="text-[10px] text-outline">TTR, Yule's K, Punctuation, Slavic Smileys</span>
            </div>
            <div className="p-3 rounded bg-surface-container-high border border-outline-variant/30">
              <span className="text-amber-400 font-bold text-lg block">20%</span>
              <span className="text-[11px] text-on-surface block font-semibold">Behavior</span>
              <span className="text-[10px] text-outline">Active UTC Windows, Posting Rhythm, Platforms</span>
            </div>
            <div className="p-3 rounded bg-surface-container-high border border-outline-variant/30">
              <span className="text-rose-400 font-bold text-lg block">20%</span>
              <span className="text-[11px] text-on-surface block font-semibold">Infrastructure</span>
              <span className="text-[10px] text-outline">Tor Hidden Services, Mirrors, ASNs, SSL Certs</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
