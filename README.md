<div align="center">

# 🛡️ Dark Web Threat Actor Grouping & Deanonymization Platform
### Multi-Modal Stylometry, Behavioral Profiling & Unsupervised Machine Learning (SIH26151)

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-black?style=for-the-badge&logo=vercel)](https://dark-web-threat-actor-deanonymizati.vercel.app)
[![Backend Status](https://img.shields.io/badge/Backend-Render-46E3B7?style=for-the-badge&logo=render)](https://darkweb-threat-actor-deanonymization-zi8d.onrender.com)
[![Next.js](https://img.shields.io/badge/Frontend-Next.js%2014-000000?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![Spring Boot](https://img.shields.io/badge/Backend-Spring%20Boot%203.3-6DB33F?style=for-the-badge&logo=springboot)](https://spring.io/projects/spring-boot)
[![FastAPI](https://img.shields.io/badge/ML%20Engine-FastAPI%20%26%20Scikit--Learn-009688?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com/)
[![Database](https://img.shields.io/badge/Database-PostgreSQL%20(Neon)-4169E1?style=for-the-badge&logo=postgresql)](https://neon.tech/)

<p align="center">
  <b>An enterprise-grade cyber intelligence platform designed to attribute, correlate, and deanonymize multi-persona threat actors operating across darknet forums and encrypted channels.</b>
</p>

[🌐 **Explore Live Demo**](https://dark-web-threat-actor-deanonymizati.vercel.app) • [📖 **Architecture**](#-system-architecture) • [🧠 **ML Engine**](#-machine-learning--clustering-engine) • [🚀 **Local Setup**](#-local-development-setup)

</div>

---

## 📌 Executive Summary

Modern cybercrime syndicates and advanced persistent threat (APT) groups maintain disparate aliases across underground platforms (e.g., Dread, XSS.is, Exploit.in, Telegram, RaidForums) to evade law enforcement attribution. 

This platform tackles **Problem Statement SIH26151** by combining **50-dimensional feature extraction** across three distinct investigative pillars:
1. **Stylometric Syntax Analysis**: Vocabulary richness (Type-Token Ratio, Yule's Characteristic K), syntactic phrasing patterns, Slavonic punctuation markers, and function word distributions.
2. **Behavioral Temporal Profiling**: Diurnal posting histograms, UTC active-window shifts, inter-post time intervals, and night-owl activity ratios.
3. **Cryptographic & Technical Artifacts**: Bitcoin/Monero addresses, PGP subkeys, C2 infrastructure, and Jabber/Session identifiers.

Unsupervised machine learning algorithms (K-Means++ Init, Density-based DBSCAN, and Agglomerative Hierarchical Clustering) automatically discover and group related personas into candidate syndicates with high mathematical cohesion.

---

## 🌐 Public Cloud Architecture & Live Links

| Component | Technology | Hosting Provider | Deployment Status |
| :--- | :--- | :--- | :--- |
| **Frontend Web App** | Next.js 14 (App Router, Tailwind CSS, Lucide) | **Vercel** | [Live Website](https://dark-web-threat-actor-deanonymizati.vercel.app) |
| **Core API Gateway** | Java 17/21, Spring Boot 3.3.3, Hibernate JPA | **Render Web Service** | Operational |
| **ML Microservice** | Python 3.11, FastAPI, Scikit-learn, SciPy, NumPy | **Render Web Service** | [Live Docs / Swagger](https://darkweb-threat-actor-deanonymization-zi8d.onrender.com/docs) |
| **Cloud Database** | PostgreSQL 16 (Serverless with Auto-pooling) | **Neon.tech Cloud** | Persistent |

```
                                  +------------------------------------+
                                  |         Next.js Frontend           |
                                  |     (Vercel Global Edge CDN)       |
                                  +-----------------+------------------+
                                                    |
                                                    | HTTPS REST API Calls
                                                    v
                                  +------------------------------------+
                                  |      Spring Boot REST API          |
                                  |         (Render Engine)            |
                                  +--------+------------------+--------+
                                           |                  |
                       Internal REST Calls |                  | JDBC Connection (HikariCP)
                       (Port 8000 / HTTPS) |                  | (SSL Enabled)
                                           v                  v
                 +--------------------------------+   +--------------------------------+
                 |    FastAPI ML Microservice     |   |    Serverless PostgreSQL       |
                 | (K-Means, DBSCAN, PCA, t-SNE)  |   |       (Neon.tech Cloud)        |
                 +--------------------------------+   +--------------------------------+
```

---

## 🧠 Machine Learning & Clustering Engine

The machine learning subsystem features unsupervised algorithms designed specifically for high-dimensional cyber threat attribution:

- **K-Means (with K-Means++ Centroid Seeding)**: Groups personas into $k$ spherical clusters with optimized convergence.
- **DBSCAN (Density-Based Spatial Clustering of Applications with Noise)**: Discovers non-linear, irregularly shaped syndicates while filtering isolated outlier handles as noise.
- **Agglomerative Hierarchical Clustering**: Generates full hierarchical dendrogram linkages (Ward, Complete, Average).
- **Dimensionality Reduction**:
  - **PCA (Principal Component Analysis)**: Projects 50-D vectors into 2D/3D space while retaining maximal linear variance and computing feature loadings.
  - **t-SNE (t-Distributed Stochastic Neighbor Embedding)**: Preserves local multi-persona neighborhood manifolds with tunable perplexity.
- **Mathematical Validation & Benchmark Suite**:
  - **Silhouette Coefficient**: Measures intra-cluster cohesion versus nearest-neighbor separation.
  - **Davies-Bouldin Index**: Evaluates cluster separation compactness (lower is better).
  - **Calinski-Harabasz Index**: Ratio of between-cluster variance to within-cluster variance.
  - **Elbow Curve (WCSS)**: Automatically recommends the mathematically optimal $k$.

---

## ⚖️ Composite 4-Factor Deanonymization Score

When comparing two candidate darknet handles, the engine computes a transparent, explainable forensic attribution confidence score:

$$\text{Attribution Score} = 0.35 \times S_{\text{Crypto}} + 0.25 \times S_{\text{Stylo}} + 0.20 \times S_{\text{Temporal}} + 0.20 \times S_{\text{Infra}}$$

1. **35% Cryptographic & Identifier Overlap ($S_{\text{Crypto}}$)**: Exact matches on PGP key fingerprints, Bitcoin/Monero addresses, and contact handles.
2. **25% Stylometric Similarity ($S_{\text{Stylo}}$)**: Cosine similarity across vocabulary richness, syntax structure, and special character usage.
3. **20% Temporal Profile Overlap ($S_{\text{Temporal}}$)**: Earth Mover's Distance / Histogram intersection over active 24-hour UTC posting windows.
4. **20% Infrastructure Correlation ($S_{\text{Infra}}$)**: Shared Tor hidden service subnets, C2 IP ranges, and captive portals.

---

## 🔍 External Cyber Threat Intelligence (CTI) Feeds

The platform actively ingests and correlates threat data from live global threat feeds:
- 🔴 **Ransomware.live**: Active ransomware extortion group trackers, victim announcements, and onion mirrors.
- 🟡 **AlienVault OTX (Open Threat Exchange)**: Adversary threat pulses and community-contributed indicators of compromise (IoCs).
- 🟢 **Abuse.ch ThreatFox**: Malware hashes, botnet C2 domains, and malicious IP infrastructure.
- 🔵 **MITRE ATT&CK Matrix**: Automated mapping of discovered threat syndicates to enterprise tactics, techniques, and procedures (TTPs).

---

## 💻 Local Development Setup

### Prerequisites
- **Java 17+** and **Maven 3.9+**
- **Node.js 18+** and **npm**
- **Python 3.10+**

### 1. Clone the Repository
```bash
git clone https://github.com/VinayKumar-Raskas/DarkWeb_Threat_Actor_Deanonymization.git
cd DarkWeb_Threat_Actor_Deanonymization
```

### 2. Start the Python ML Service
```bash
cd ml-service
python -m venv venv
# Windows:
.\venv\Scripts\activate
# Linux/macOS:
# source venv/bin/activate

pip install -r requirements.txt
python run.py
# Running on http://127.0.0.1:8000
```

### 3. Start the Spring Boot Backend
```bash
cd ../backend
mvn spring-boot:run
# Running on http://127.0.0.1:8080 (Embedded H2 / PostgreSQL compatible)
```

### 4. Start the Next.js Frontend
```bash
cd ../frontend
npm install
npm run dev
# Accessible at http://localhost:3000
```

---

## 📊 Dataset Ingestion & Research Formats

The platform supports ingesting custom forensic datasets in both JSON and CSV formats via `POST /api/v1/ml/import-dataset`:

```json
[
  {
    "handle": "shadow_broker_77",
    "platform": "XSS.is",
    "post_text": "Offering verified corporate access to EU energy supplier. Persistent foothold via VPN gateway. Contact via session or PGP key 0x9923BF41.",
    "post_timestamp": "2023-09-15T02:30:00Z",
    "technical_indicators": [
      "pgp:0x9923BF41",
      "btc:bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh"
    ]
  }
]
```

---

## 📄 License & Attribution
Developed for academic research and competitive evaluation under **Smart India Hackathon (SIH26151)**.  
Designed for law enforcement analysts, threat intelligence researchers, and cybersecurity SOC teams.
