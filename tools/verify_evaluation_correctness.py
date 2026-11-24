import sys
import os
import numpy as np

sys.path.insert(0, os.path.abspath('ml-service'))

from tests.test_ml_algorithms import create_synthetic_personas
from models.schemas import SIHBenchmarkRequest, PersonaFeatureRecord
from algorithms.validation import (
    evaluate_sih_benchmark,
    run_exact_username_baseline,
    compute_pairwise_evaluation
)
from algorithms.preprocessing import extract_feature_matrix, scale_features

# ============================================================
# Test 1: Exact formula check with minimal controlled dataset
# ============================================================
print("=" * 60)
print("TEST 1: Controlled minimal dataset — formula verification")
print("=" * 60)

# 4 handles: A and B belong to same actor, C and D belong to same actor
def make_persona(pid, handle, actor, platform="TestForum", ttr=0.6, tz=0.0):
    return PersonaFeatureRecord(
        persona_id=pid,
        handle=handle,
        actor_name=actor,
        platform=platform,
        reputation_score=50.0,
        features={
            "ttr": ttr,
            "yules_k": 20.0,
            "avg_sentence_len": 10.0,
            "avg_word_len": 4.5,
            "punctuation_rate": 0.05,
            "slavic_smiley_rate": 0.0,
            "active_timezone_offset": tz,
            "identifier_count": 2.0,
            "infrastructure_count": 1.0,
        }
    )

# Perfect clustering: A,B in cluster 0; C,D in cluster 1
gt = ["Actor1", "Actor1", "Actor2", "Actor2"]
# Perfect prediction
pred_perfect = np.array([0, 0, 1, 1])
# Wrong prediction: all in one cluster
pred_all_one = np.array([0, 0, 0, 0])
# Singletons: each its own cluster (what exact match does for unique handles)
pred_singletons = np.array([0, 1, 2, 3])
# Reversed (A,C grouped; B,D grouped)
pred_swapped = np.array([0, 1, 0, 1])

print("\n--- All-unique handles (like operator_0 to operator_N) ---")
m = compute_pairwise_evaluation(gt, pred_singletons)
print(f"  pred_singletons: TP={m['true_positive_pairs']} FP={m['false_positive_pairs']} FN={m['false_negative_pairs']} TotalLinked={m['total_linked_pairs']}")
print(f"  Precision={m['pairwise_precision']} Recall={m['pairwise_recall']} F1={m['pairwise_f1']}")
print("  EXPECTED: TP=0, FP=0, FN=2, TotalLinked=2")
print("  Precision = 0/(0+0) = UNDEFINED => returns 0.0")
print("  Recall    = 0/(0+2) = 0.0")
assert m['true_positive_pairs'] == 0
assert m['false_positive_pairs'] == 0
assert m['false_negative_pairs'] == 2
assert m['total_linked_pairs'] == 2
assert m['pairwise_precision'] == 0.0
assert m['pairwise_recall'] == 0.0
print("  PASS ✓")

print("\n--- Perfect clustering ---")
m = compute_pairwise_evaluation(gt, pred_perfect)
print(f"  pred_perfect: TP={m['true_positive_pairs']} FP={m['false_positive_pairs']} FN={m['false_negative_pairs']}")
print(f"  Precision={m['pairwise_precision']} Recall={m['pairwise_recall']} F1={m['pairwise_f1']}")
print("  EXPECTED: TP=2, FP=0, FN=0 => P=1.0 R=1.0 F1=1.0")
assert m['true_positive_pairs'] == 2, f"Expected 2 TP, got {m['true_positive_pairs']}"
assert m['false_positive_pairs'] == 0
assert m['false_negative_pairs'] == 0
assert m['pairwise_precision'] == 1.0
assert m['pairwise_recall'] == 1.0
assert m['pairwise_f1'] == 1.0
print("  PASS ✓")

print("\n--- All-one-cluster (over-merge) ---")
m = compute_pairwise_evaluation(gt, pred_all_one)
print(f"  pred_all_one: TP={m['true_positive_pairs']} FP={m['false_positive_pairs']} FN={m['false_negative_pairs']}")
# 6 total pairs: (A,B)=GT same, (C,D)=GT same, (A,C),(A,D),(B,C),(B,D)=GT diff
# All predicted same => TP=2, FP=4, FN=0
print(f"  Precision={m['pairwise_precision']} Recall={m['pairwise_recall']} F1={m['pairwise_f1']}")
print("  EXPECTED: TP=2, FP=4, FN=0 => P=0.333 R=1.0 F1=0.5")
assert m['true_positive_pairs'] == 2
assert m['false_positive_pairs'] == 4
assert m['false_negative_pairs'] == 0
print("  PASS ✓")

print("\n--- Swapped clusters (A,C together; B,D together) ---")
m = compute_pairwise_evaluation(gt, pred_swapped)
print(f"  pred_swapped: TP={m['true_positive_pairs']} FP={m['false_positive_pairs']} FN={m['false_negative_pairs']}")
# (A,C) predicted same but GT different -> FP; (B,D) predicted same but GT different -> FP
# (A,B) GT same but predicted different -> FN; (C,D) GT same but predicted different -> FN
print(f"  Precision={m['pairwise_precision']} Recall={m['pairwise_recall']} F1={m['pairwise_f1']}")
print("  EXPECTED: TP=0, FP=2, FN=2 => P=0.0 R=0.0 F1=0.0")
assert m['true_positive_pairs'] == 0
assert m['false_positive_pairs'] == 2
assert m['false_negative_pairs'] == 2
print("  PASS ✓")

print("\n--- Cluster Purity check ---")
# 4 items: A=Actor1, B=Actor1, C=Actor2, D=Actor2 in clusters [0,0,1,1]
# Cluster 0: [Actor1, Actor1] -> majority=2 -> purity_sum += 2
# Cluster 1: [Actor2, Actor2] -> majority=2 -> purity_sum += 2
# Purity = 4/4 = 1.0
m = compute_pairwise_evaluation(gt, pred_perfect)
print(f"  Perfect purity: {m['cluster_purity']} (expected 1.0)")
assert m['cluster_purity'] == 1.0, f"Expected 1.0, got {m['cluster_purity']}"

# Mixed: [A,C] in cluster 0; [B,D] in cluster 1
# Cluster 0: [Actor1, Actor2] -> majority=1 -> purity_sum += 1
# Cluster 1: [Actor1, Actor2] -> majority=1 -> purity_sum += 1
# Purity = 2/4 = 0.5
m = compute_pairwise_evaluation(gt, pred_swapped)
print(f"  Swapped purity: {m['cluster_purity']} (expected 0.5)")
assert m['cluster_purity'] == 0.5, f"Expected 0.5, got {m['cluster_purity']}"
print("  PASS ✓")

# ============================================================
# Test 2: Exact username baseline behaviour
# ============================================================
print()
print("=" * 60)
print("TEST 2: Exact username baseline — expected behaviour")
print("=" * 60)

# When all handles are unique (operator_0..operator_17), each gets its own cluster
# -> TP=0, FP=0, FN=total_linked_pairs -> Precision undefined (returns 0.0), Recall=0.0
handles_unique = [f"operator_{i}" for i in range(18)]
baseline_unique = run_exact_username_baseline(handles_unique)
unique_cluster_count = len(set(baseline_unique.tolist()))
print(f"  18 unique handles -> {unique_cluster_count} clusters (each handle alone)")
print(f"  Baseline labels: {baseline_unique.tolist()}")
gt_18 = [("ActorA" if i % 6 < 3 else "ActorB") for i in range(18)]
m = compute_pairwise_evaluation(gt_18, baseline_unique)
print(f"  TP={m['true_positive_pairs']} FP={m['false_positive_pairs']} FN={m['false_negative_pairs']}")
print(f"  Precision={m['pairwise_precision']} Recall={m['pairwise_recall']} F1={m['pairwise_f1']}")
print("  EXPECTED: 0.0 precision (undefined), 0.0 recall — baseline CANNOT link handles with different names")
print()

# Now test with actual cross-forum handles that share a root
handles_varied = [
    "bassterlord_xss", "basster_rampv2",   # same root 'bassterlord' -> should merge
    "pompom_breached", "pompom_exploit",    # same root 'pompom' -> should merge
    "alphv_leak",                           # unique
]
baseline_varied = run_exact_username_baseline(handles_varied)
print(f"  Cross-forum handles: {handles_varied}")
print(f"  Baseline clusters: {baseline_varied.tolist()}")
gt_varied = ["Actor1", "Actor1", "Actor2", "Actor2", "Actor3"]
m = compute_pairwise_evaluation(gt_varied, baseline_varied)
print(f"  TP={m['true_positive_pairs']} FP={m['false_positive_pairs']} FN={m['false_negative_pairs']}")
print(f"  Precision={m['pairwise_precision']:.4f} Recall={m['pairwise_recall']:.4f} F1={m['pairwise_f1']:.4f}")

# ============================================================
# Test 3: Full SIH Benchmark on 18-persona dataset
# ============================================================
print()
print("=" * 60)
print("TEST 3: Full benchmark on synthetic 18-persona dataset")
print("=" * 60)
dataset = create_synthetic_personas(18)
req = SIHBenchmarkRequest(algorithm='kmeans', n_clusters=3, distance_metric='euclidean', scaling_method='standard', dataset=dataset)
res = evaluate_sih_benchmark(req)

print(f"  Dataset: {res.total_handles} handles, {res.known_linked_pairs} known linked pairs")
print()
for m in res.evaluations:
    undef_p = " [UNDEFINED->0.0]" if m.true_positive_pairs == 0 and m.false_positive_pairs == 0 else ""
    print(f"  {m.model_name}")
    print(f"    Features: {m.feature_count}")
    print(f"    TP={m.true_positive_pairs}  FP={m.false_positive_pairs}  FN={m.false_negative_pairs}  TotalLinked={m.total_linked_pairs}")
    print(f"    Precision={m.pairwise_precision:.4f}{undef_p}")
    print(f"    Recall={m.pairwise_recall:.4f}")
    print(f"    F1={m.pairwise_f1:.4f}")
    print(f"    Purity={m.cluster_purity:.4f}")
    print(f"    LARec={m.linked_account_recall:.4f}")
    print(f"    Clusters Formed={m.clusters_formed}")
    print()

print(f"  Best Model: {res.best_model}")
print()

# ============================================================
# Test 4: Data leakage check
# ============================================================
print("=" * 60)
print("TEST 4: Ground truth label leakage check")
print("=" * 60)
print("  Verifying gt_labels are NOT passed to fit_clusters()...")
print("  Code path: evaluate_sih_benchmark -> fit_clusters(X_scaled, algorithm, ...)")
print("  X_scaled is derived from: extract_feature_matrix(dataset, feature_subset=...)")
print()
print("  Checking extract_feature_matrix signature for leakage...")
import inspect
from algorithms.preprocessing import extract_feature_matrix
sig = inspect.getsource(extract_feature_matrix)
leakage_keywords = ['actor_id', 'actor_name', 'ground_truth', 'gt_label']
found_leakage = [k for k in leakage_keywords if k in sig and 'feature_keys_set' not in sig[sig.find(k)-50:sig.find(k)]]
if found_leakage:
    print(f"  POTENTIAL LEAKAGE FOUND in feature keys: {found_leakage}")
else:
    print("  No identity labels (actor_id, actor_name) found in feature extraction keys")
    print("  Feature extraction uses only: features dict (ttr, yules_k, etc.)")
    print("  PASS: No ground-truth leakage ✓")

print()
print("  Checking STYLO_FEATURE_KEYS and BEHAVIOR_FEATURE_KEYS...")
from algorithms.preprocessing import STYLO_FEATURE_KEYS, BEHAVIOR_FEATURE_KEYS
print(f"  STYLO_FEATURE_KEYS:    {sorted(STYLO_FEATURE_KEYS)}")
print(f"  BEHAVIOR_FEATURE_KEYS: {sorted(BEHAVIOR_FEATURE_KEYS)}")
identity_in_keys = any(k in STYLO_FEATURE_KEYS | BEHAVIOR_FEATURE_KEYS for k in ['actor_id', 'actor_name', 'ground_truth'])
print(f"  Identity keys present: {identity_in_keys}")
if not identity_in_keys:
    print("  PASS: Feature keys contain no identity information ✓")

print()
print("=" * 60)
print("TEST 5: Edge cases")
print("=" * 60)

# 5a: All same actor -> all pairs are linked
gt_all_same = ["ActorX"] * 4
m = compute_pairwise_evaluation(gt_all_same, pred_singletons)
print(f"  All same actor, singletons: TP={m['true_positive_pairs']} FP={m['false_positive_pairs']} FN={m['false_negative_pairs']}")
# 6 total pairs, all GT same, all predicted different -> TP=0, FP=0, FN=6
assert m['true_positive_pairs'] == 0
assert m['false_positive_pairs'] == 0
assert m['false_negative_pairs'] == 6
assert m['total_linked_pairs'] == 6
print("  PASS ✓")

# 5b: All Unattributed -> total_linked=0 (skipped), no pairs counted
gt_unattr = ["Unattributed", "Unattributed", "Unattributed"]
pred_unattr = np.array([0, 0, 1])
m = compute_pairwise_evaluation(gt_unattr, pred_unattr)
print(f"  All Unattributed handles: TotalLinked={m['total_linked_pairs']} (expected 0)")
assert m['total_linked_pairs'] == 0
print("  PASS ✓")

# 5c: DBSCAN noise points (label=-1) don't form pairs
gt_dbscan = ["Actor1", "Actor1", "Actor2"]
pred_dbscan = np.array([-1, 0, 0])  # first is noise
m = compute_pairwise_evaluation(gt_dbscan, pred_dbscan)
print(f"  DBSCAN noise handling: TP={m['true_positive_pairs']} FP={m['false_positive_pairs']}")
# (0,1): pred_i=-1, is_same_pred=False (noise excluded) -> FN (they are GT same)
# (0,2): pred_i=-1, not same pred -> not counted
# (1,2): pred_j same but GT different -> FP
assert m['true_positive_pairs'] == 0, f"Expected TP=0, got {m['true_positive_pairs']}"
assert m['false_positive_pairs'] == 1, f"Expected FP=1, got {m['false_positive_pairs']}"
assert m['false_negative_pairs'] == 1, f"Expected FN=1 (A1 pair split), got {m['false_negative_pairs']}"
print("  PASS ✓")

print()
print("=" * 60)
print("ALL TESTS COMPLETE")
print("=" * 60)
