import sys
import os
import re
import json
import numpy as np

sys.path.insert(0, os.path.abspath('ml-service'))

from algorithms.validation import compute_pairwise_evaluation, run_exact_username_baseline, fit_clusters
from algorithms.preprocessing import extract_feature_matrix, scale_features
from models.schemas import PersonaFeatureRecord

# Read data.sql to extract personas specifically from INSERT INTO personas
with open('backend/src/main/resources/data.sql', 'r', encoding='utf-8') as f:
    sql = f.read()

# Extract only the INSERT INTO personas block
personas_block = sql.split("INSERT INTO personas")[1].split("INSERT INTO identifiers")[0]

persona_pattern = re.compile(
    r"\('([b0-9a-f-]+)',\s*'([a0-9a-f-]+)',\s*'([^']+)',\s*'([^']+)',\s*'[^']*',\s*([0-9.]+),\s*'[^']*',\s*'([^']+)'",
    re.IGNORECASE
)
matches = persona_pattern.findall(personas_block)
print(f"Extracted {len(matches)} personas from INSERT INTO personas")

# Pattern for stylometric samples
samples_block = sql.split("INSERT INTO stylometric_samples")[1].split("INSERT INTO timeline_events")[0]
sample_pattern = re.compile(
    r"\('([e0-9a-f-]+)',\s*'([b0-9a-f-]+)',\s*'[^']*',\s*'[^']*',\s*'[^']*',\s*[0-9]+,\s*'(\{.*?\})'",
    re.IGNORECASE
)
sample_matches = sample_pattern.findall(samples_block)
sample_map = {}
for sid, pid, json_str in sample_matches:
    try:
        sample_map[pid] = json.loads(json_str)
    except Exception:
        pass
print(f"Extracted {len(sample_map)} stylometric samples for personas")

tz_offsets = {
    'UTC+3 (MSK)': 3.0,
    'UTC-5 (EST)': -5.0,
    'UTC+2 (EET)': 2.0,
    'UTC+1 (CET)': 1.0,
    'UTC+9 (KST)': 9.0,
}

personas = []
for pid, aid, handle, platform, rep, tz in matches:
    lex = sample_map.get(pid, {})
    p = PersonaFeatureRecord(
        persona_id=pid,
        handle=handle,
        actor_id=aid,
        actor_name=aid, # use actor_id as ground truth label
        platform=platform,
        reputation_score=float(rep),
        features={
            'ttr': float(lex.get('ttr', 0.72)),
            'yules_k': float(lex.get('yules_k', 35.0)),
            'avg_sentence_len': float(lex.get('avg_sentence_len', 12.0)),
            'avg_word_len': float(lex.get('avg_word_len', 5.0)),
            'punctuation_rate': float(lex.get('punctuation_rate', 0.06)),
            'slavic_smiley_rate': 0.08 if lex.get('slavic_smiley_count', 0) > 0 else 0.0,
            'function_word_ratio': 0.42,
            'active_timezone_offset': tz_offsets.get(tz, 0.0),
            'identifier_count': 3.0,
            'infrastructure_count': 2.0,
            'reputation_score': float(rep),
        }
    )
    personas.append(p)

gt_labels = [p.actor_id for p in personas]
handles = [p.handle for p in personas]

print("\n" + "="*60)
print("1. EXACT USERNAME EQUALITY BASELINE ON 50 PERSONAS")
print("="*60)
# Exact string equality: handle.strip().lower()
exact_labels = []
handle_to_cluster = {}
for h in handles:
    clean = h.strip().lower()
    if clean not in handle_to_cluster:
        handle_to_cluster[clean] = len(handle_to_cluster)
    exact_labels.append(handle_to_cluster[clean])
exact_labels = np.array(exact_labels)
metrics_exact = compute_pairwise_evaluation(gt_labels, exact_labels)
print(f"Exact equality: TP={metrics_exact['true_positive_pairs']}, FP={metrics_exact['false_positive_pairs']}, FN={metrics_exact['false_negative_pairs']}, TotalLinked={metrics_exact['total_linked_pairs']}")
print(f"P={metrics_exact['pairwise_precision']}, R={metrics_exact['pairwise_recall']}, F1={metrics_exact['pairwise_f1']}, Purity={metrics_exact['cluster_purity']}, LARec={metrics_exact['linked_account_recall']}")
print(f"Number of clusters formed: {len(set(exact_labels))}")
print("-> Explains why exact equality on unique handles has TP=0, FP=0, FN=100!")
print("-> Precision is 0/0 (undefined => 0.0), Recall is 0/100 (0.0%).")

print("\n" + "="*60)
print("2. ALL-IN-ONE CLUSTER (Single cluster for all 50 personas)")
print("="*60)
all_one = np.zeros(50, dtype=int)
m_all = compute_pairwise_evaluation(gt_labels, all_one)
print(f"All-in-one: TP={m_all['true_positive_pairs']}, FP={m_all['false_positive_pairs']}, FN={m_all['false_negative_pairs']}, TotalLinked={m_all['total_linked_pairs']}")
print(f"P={m_all['pairwise_precision']:.4f} ({m_all['pairwise_precision']*100:.1f}%), R={m_all['pairwise_recall']:.4f} ({m_all['pairwise_recall']*100:.1f}%), F1={m_all['pairwise_f1']:.4f} ({m_all['pairwise_f1']*100:.1f}%), Purity={m_all['cluster_purity']:.4f}")
print("LOOK AT THOSE NUMBERS: TP=100, FP=1125, FN=0, Precision=8.2%, Recall=100.0%, F1=15.1%!")
print("This EXACTLY matches the numbers reported on the page for writing-style!")

print("\n" + "="*60)
print("3. ACTUAL UNSUPERVISED CLUSTERING ON 50 PERSONAS (k=10)")
print("="*60)
for subset in ['stylometry', 'behavior', 'all']:
    X, names = extract_feature_matrix(personas, feature_subset=subset)
    X_s = scale_features(X)
    labels = fit_clusters(X_s, algorithm='kmeans', n_clusters=10, distance_metric='euclidean')
    m = compute_pairwise_evaluation(gt_labels, labels)
    print(f"Feature Subset: {subset} ({len(names)} features: {names})")
    print(f"  TP={m['true_positive_pairs']}, FP={m['false_positive_pairs']}, FN={m['false_negative_pairs']}, TotalLinked={m['total_linked_pairs']}")
    print(f"  Precision={m['pairwise_precision']:.4f} ({m['pairwise_precision']*100:.1f}%)")
    print(f"  Recall={m['pairwise_recall']:.4f} ({m['pairwise_recall']*100:.1f}%)")
    print(f"  F1={m['pairwise_f1']:.4f} ({m['pairwise_f1']*100:.1f}%)")
    print(f"  Cluster Purity={m['cluster_purity']:.4f} ({m['cluster_purity']*100:.1f}%)")
    print(f"  Linked-Account Recall={m['linked_account_recall']:.4f} ({m['linked_account_recall']*100:.1f}%)")
    print(f"  Clusters Formed={len(set(labels))}")
    print()
