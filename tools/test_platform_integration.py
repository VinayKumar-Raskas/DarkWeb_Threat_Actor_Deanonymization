"""
Dark Web Threat Actor Deanonymization Platform
Comprehensive End-to-End Integration & Edge Case Test Suite
"""

import sys
import os
import unittest
import numpy as np

# Ensure ml-service is importable
repo_root = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
ml_service_dir = os.path.join(repo_root, "ml-service")
sys.path.insert(0, ml_service_dir)

from models.schemas import (
    PersonaFeatureRecord,
    ClusteringRequest,
    DimensionalityRequest,
    ValidationRequest,
    AnomalyRequest,
    SIHBenchmarkRequest,
    ProposedActorGroupsRequest,
)
from algorithms import (
    extract_feature_matrix,
    scale_features,
    compute_distance_matrix,
    perform_clustering,
    perform_dimensionality_reduction,
    evaluate_clustering_metrics,
    detect_anomalies,
    evaluate_sih_benchmark,
    generate_proposed_actor_groups,
)

class TestPlatformIntegration(unittest.TestCase):

    @classmethod
    def setUpClass(cls):
        # Generate 50 mock persona records matching the expanded dataset
        cls.dataset_50 = []
        actors = ["LockBit", "ShinyHunters", "ALPHV", "Black Basta", "Royal", "FIN7", "CL0P", "DarkSide", "NoName057", "Lazarus"]
        np.random.seed(42)

        for i in range(50):
            actor = actors[i // 5]
            group = i % 5
            cls.dataset_50.append(PersonaFeatureRecord(
                persona_id=f"persona-test-{i:03d}",
                handle=f"operator_{i}",
                actor_name=actor,
                platform="XSS.is" if group == 0 else ("Exploit.in" if group == 1 else "Breached"),
                reputation_score=float(np.random.uniform(60, 99)),
                features={
                    "ttr": float(np.random.uniform(0.65, 0.90)),
                    "yules_k": float(np.random.uniform(20.0, 55.0)),
                    "avg_sentence_len": float(np.random.uniform(9.0, 18.0)),
                    "avg_word_len": float(np.random.uniform(4.2, 6.2)),
                    "punctuation_rate": float(np.random.uniform(0.04, 0.10)),
                    "slavic_smiley_rate": float(0.08 if "LockBit" in actor or "NoName" in actor else 0.0),
                    "active_timezone_offset": float(3.0 if "LockBit" in actor else (-5.0 if "Shiny" in actor else 9.0)),
                    "identifier_count": float(np.random.randint(1, 6)),
                    "infrastructure_count": float(np.random.randint(1, 4))
                }
            ))

    def test_clustering_all_algorithms(self):
        for algo in ["kmeans", "kmedoids", "hierarchical", "dbscan"]:
            for metric in ["euclidean", "manhattan", "cosine"]:
                if algo == "hierarchical" and metric != "euclidean":
                    linkage = "complete"
                else:
                    linkage = "ward" if metric == "euclidean" else "complete"

                req = ClusteringRequest(
                    algorithm=algo,
                    n_clusters=4,
                    distance_metric=metric,
                    scaling_method="standard",
                    linkage=linkage,
                    dataset=self.dataset_50
                )
                res = perform_clustering(req)
                self.assertEqual(res.algorithm, algo)
                self.assertEqual(len(res.assignments), 50)
                self.assertIsNotNone(res.cluster_summaries)
                self.assertGreater(len(res.cluster_summaries), 0)

    def test_dimensionality_reduction_pca_vs_tsne(self):
        req = DimensionalityRequest(
            algorithm="both",
            n_components=2,
            perplexity=12.0,
            learning_rate=200.0,
            distance_metric="euclidean",
            scaling_method="standard",
            cluster_algorithm="kmeans",
            n_clusters=4,
            dataset=self.dataset_50
        )
        res = perform_dimensionality_reduction(req)
        self.assertEqual(len(res.points), 50)
        self.assertIsNotNone(res.explained_variance)
        self.assertEqual(len(res.explained_variance), 2)
        self.assertGreater(res.total_explained_variance, 0.0)

        # Confirm all points have both PCA and t-SNE coordinates
        for p in res.points:
            self.assertIsNotNone(p.pca_x)
            self.assertIsNotNone(p.pca_y)
            self.assertIsNotNone(p.tsne_x)
            self.assertIsNotNone(p.tsne_y)
            self.assertIn("<b>Handle:</b>", p.hover_summary)

    def test_cluster_validation_metrics(self):
        req = ValidationRequest(
            algorithm="kmeans",
            min_k=2,
            max_k=6,
            distance_metric="euclidean",
            scaling_method="standard",
            dataset=self.dataset_50
        )
        res = evaluate_clustering_metrics(req)
        self.assertEqual(len(res.elbow_curve), 5) # k=2,3,4,5,6
        self.assertTrue(2 <= res.recommended_k <= 6)
        self.assertEqual(len(res.sample_silhouettes), 50)
        self.assertIn("Validation analysis", res.explanation)

    def test_anomaly_detection_isolation_forest_and_lof(self):
        for algo in ["isolation_forest", "lof", "both"]:
            req = AnomalyRequest(
                algorithm=algo,
                contamination=0.10,
                dataset=self.dataset_50
            )
            res = detect_anomalies(req)
            self.assertEqual(res.total_samples, 50)
            self.assertGreaterEqual(res.anomaly_count, 1)
            self.assertGreaterEqual(len(res.normal_records), 40)
            self.assertTrue(0.0 <= res.threshold_score <= 1.0)

    def test_edge_case_small_dataset(self):
        small_set = self.dataset_50[:4]
        # Clustering on small dataset
        req = ClusteringRequest(
            algorithm="kmeans",
            n_clusters=2,
            dataset=small_set
        )
        res = perform_clustering(req)
        self.assertEqual(len(res.assignments), 4)

        # Dimensionality on small dataset
        dim_req = DimensionalityRequest(
            algorithm="both",
            perplexity=2.0,
            n_clusters=2,
            dataset=small_set
        )
        dim_res = perform_dimensionality_reduction(dim_req)
        self.assertEqual(len(dim_res.points), 4)

    def test_edge_case_empty_dataset_handling(self):
        with self.assertRaises(ValueError):
            perform_clustering(ClusteringRequest(dataset=[]))

        with self.assertRaises(ValueError):
            perform_dimensionality_reduction(DimensionalityRequest(dataset=[]))

    def test_sih26151_mandatory_benchmark_and_baseline(self):
        req = SIHBenchmarkRequest(
            algorithm="kmeans",
            n_clusters=10,
            distance_metric="euclidean",
            scaling_method="standard",
            dataset=self.dataset_50
        )
        res = evaluate_sih_benchmark(req)
        self.assertEqual(res.total_handles, 50)
        self.assertGreater(res.known_linked_pairs, 0)
        self.assertEqual(len(res.evaluations), 4)

        eval_map = {e.model_id: e for e in res.evaluations}
        self.assertIn("exact_match", eval_map)
        self.assertIn("style_only", eval_map)
        self.assertIn("behavior_only", eval_map)
        self.assertIn("combined", eval_map)

        # Baseline exact match: precision should be high or 0, recall low
        bm = eval_map["exact_match"]
        self.assertGreaterEqual(bm.pairwise_precision, 0.0)
        self.assertGreaterEqual(bm.pairwise_f1, 0.0)

        # Combined model: should achieve positive F1 and purity
        cm = eval_map["combined"]
        self.assertGreater(cm.pairwise_f1, 0.0)
        self.assertGreater(cm.cluster_purity, 0.0)
        self.assertGreater(cm.linked_account_recall, 0.0)

    def test_sih26151_proposed_actor_groups_generation(self):
        req = ProposedActorGroupsRequest(
            algorithm="kmeans",
            n_clusters=10,
            distance_metric="euclidean",
            scaling_method="standard",
            feature_subset="all",
            dataset=self.dataset_50
        )
        res = generate_proposed_actor_groups(req)
        self.assertEqual(res.n_groups, 10)
        self.assertEqual(len(res.groups), 10)

        total_members = sum(g.member_count for g in res.groups)
        self.assertEqual(total_members, 50)

        for grp in res.groups:
            self.assertTrue(grp.group_id.startswith("ACTOR-GRP-"))
            self.assertGreaterEqual(grp.intra_group_similarity, 0.0)
            self.assertIn(grp.confidence_level, ["HIGH", "MEDIUM", "LOW"])
            self.assertGreater(len(grp.writing_style_evidence), 0)
            self.assertGreater(len(grp.behavioral_evidence), 0)
            self.assertIn("investigator", grp.review_status.lower())

    def test_database_seed_sql_integrity(self):
        data_sql_path = os.path.join(repo_root, "backend", "src", "main", "resources", "data.sql")
        self.assertTrue(os.path.exists(data_sql_path))

        with open(data_sql_path, "r", encoding="utf-8") as f:
            content = f.read()

        # Verify key tables are populated
        self.assertIn("INSERT INTO threat_actors", content)
        self.assertIn("INSERT INTO personas", content)
        self.assertIn("INSERT INTO identifiers", content)
        self.assertIn("INSERT INTO infrastructure", content)
        self.assertIn("INSERT INTO stylometric_samples", content)
        self.assertIn("INSERT INTO linkage_analysis", content)
        self.assertIn("INSERT INTO evidence_items", content)
        self.assertIn("INSERT INTO timeline_events", content)
        self.assertIn("INSERT INTO external_threat_indicators", content)
        self.assertIn("INSERT INTO external_sync_history", content)

        # Verify no illegal PostgreSQL JSONB casts in H2 mode
        self.assertNotIn("::jsonb", content)

if __name__ == "__main__":
    suite = unittest.TestLoader().loadTestsFromTestCase(TestPlatformIntegration)
    runner = unittest.TextTestRunner(verbosity=2)
    res = runner.run(suite)
    sys.exit(0 if res.wasSuccessful() else 1)
