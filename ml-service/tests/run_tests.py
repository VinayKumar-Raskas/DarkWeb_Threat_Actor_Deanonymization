import unittest
import sys
import os

# Add ml-service to path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from tests.test_ml_algorithms import (
    test_feature_extraction_and_scaling,
    test_raw_feature_extraction,
    test_kmeans_clustering,
    test_kmedoids_clustering,
    test_hierarchical_clustering,
    test_dbscan_clustering,
    test_dimensionality_reduction_pca_and_tsne,
    test_cluster_validation_metrics,
    test_anomaly_detection,
    test_sih_benchmark_evaluation,
    test_proposed_actor_groups_generation,
)

class TestMLService(unittest.TestCase):
    def test_feature_extraction(self):
        test_feature_extraction_and_scaling()

    def test_raw_feature_extraction(self):
        test_raw_feature_extraction()

    def test_kmeans(self):
        test_kmeans_clustering()

    def test_kmedoids(self):
        test_kmedoids_clustering()

    def test_hierarchical(self):
        test_hierarchical_clustering()

    def test_dbscan(self):
        test_dbscan_clustering()

    def test_dimensionality(self):
        test_dimensionality_reduction_pca_and_tsne()

    def test_validation(self):
        test_cluster_validation_metrics()

    def test_anomaly(self):
        test_anomaly_detection()

    def test_sih_benchmark(self):
        test_sih_benchmark_evaluation()

    def test_proposed_actor_groups(self):
        test_proposed_actor_groups_generation()

if __name__ == "__main__":
    suite = unittest.TestLoader().loadTestsFromTestCase(TestMLService)
    runner = unittest.TextTestRunner(verbosity=2)
    result = runner.run(suite)
    sys.exit(0 if result.wasSuccessful() else 1)
