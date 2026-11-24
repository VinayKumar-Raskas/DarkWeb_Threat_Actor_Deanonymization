package com.sih.deanonymizer.controller;

import com.sih.deanonymizer.dto.*;
import com.sih.deanonymizer.model.entity.MlAnomalyResult;
import com.sih.deanonymizer.model.entity.MlClusterResult;
import com.sih.deanonymizer.service.dataset.DatasetImportService;
import com.sih.deanonymizer.service.ml.MlAnalyticsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/ml")
@Tag(name = "Machine Learning", description = "Unsupervised clustering, dimensionality reduction, validation, and anomaly detection")
public class MlController {

    private final MlAnalyticsService mlService;
    private final DatasetImportService datasetImportService;

    public MlController(MlAnalyticsService mlService, DatasetImportService datasetImportService) {
        this.mlService = mlService;
        this.datasetImportService = datasetImportService;
    }

    @GetMapping("/features")
    @Operation(summary = "Get persona feature vectors", description = "Extracts multidimensional stylometric, behavioral, and technical feature vectors from all database personas.")
    public ResponseEntity<List<PersonaFeatureRecordDto>> getPersonaFeatures() {
        return ResponseEntity.ok(mlService.extractPersonaFeaturesFromDatabase());
    }

    @PostMapping("/import-dataset")
    @Operation(summary = "Import research dataset (JSON)", description = "Imports handle-level activity traces in JSON format, validates records, extracts real stylometric & temporal features, and stores them.")
    public ResponseEntity<DatasetImportResultDto> importDatasetJson(
            @RequestBody List<DatasetRecordDto> records,
            @RequestParam(defaultValue = "false") boolean isDemonstration
    ) {
        return ResponseEntity.ok(datasetImportService.importRecords(records, isDemonstration));
    }

    @PostMapping(value = "/import-dataset-csv", consumes = {"text/csv", "text/plain", "application/octet-stream", "*/*"})
    @Operation(summary = "Import research dataset (CSV)", description = "Imports handle-level activity traces in CSV format, validates records, extracts real stylometric & temporal features, and stores them.")
    public ResponseEntity<DatasetImportResultDto> importDatasetCsv(
            @RequestBody String csvContent,
            @RequestParam(defaultValue = "false") boolean isDemonstration
    ) {
        return ResponseEntity.ok(datasetImportService.parseAndImportCsv(csvContent, isDemonstration));
    }

    @PostMapping("/cluster")
    @Operation(summary = "Execute clustering", description = "Executes K-Means, K-Medoids, Hierarchical, or DBSCAN clustering, calculates cluster assignments, metrics, and saves results to H2.")
    public ResponseEntity<Map<String, Object>> cluster(@RequestBody(required = false) MlClusteringRequestDto request) {
        if (request == null) request = new MlClusteringRequestDto();
        return ResponseEntity.ok(mlService.runClustering(request));
    }

    @GetMapping({"/cluster", "/clustering"})
    @Operation(summary = "Get clustering results (GET)", description = "Executes K-Means, K-Medoids, Hierarchical, or DBSCAN clustering via GET query parameters.")
    public ResponseEntity<Map<String, Object>> getClustering(
            @RequestParam(defaultValue = "kmeans") String algorithm,
            @RequestParam(name = "n_clusters", defaultValue = "4") int nClusters,
            @RequestParam(name = "distance_metric", defaultValue = "euclidean") String distanceMetric,
            @RequestParam(name = "scaling_method", defaultValue = "standard") String scalingMethod
    ) {
        MlClusteringRequestDto req = new MlClusteringRequestDto();
        req.setAlgorithm(algorithm);
        req.setNClusters(nClusters);
        req.setDistanceMetric(distanceMetric);
        req.setScalingMethod(scalingMethod);
        return ResponseEntity.ok(mlService.runClustering(req));
    }

    @GetMapping("/pca")
    @Operation(summary = "Get PCA projection (GET)", description = "Computes 2D Principal Component Analysis dimensionality reduction.")
    public ResponseEntity<Map<String, Object>> getPca(
            @RequestParam(defaultValue = "standard") String scalingMethod,
            @RequestParam(name = "n_clusters", defaultValue = "4") int nClusters
    ) {
        MlDimensionalityRequestDto req = new MlDimensionalityRequestDto();
        req.setAlgorithm("pca");
        req.setScalingMethod(scalingMethod);
        req.setNClusters(nClusters);
        return ResponseEntity.ok(mlService.runDimensionalityReduction(req));
    }

    @GetMapping("/tsne")
    @Operation(summary = "Get t-SNE projection (GET)", description = "Computes 2D t-Distributed Stochastic Neighbor Embedding dimensionality reduction.")
    public ResponseEntity<Map<String, Object>> getTsne(
            @RequestParam(defaultValue = "12.0") double perplexity,
            @RequestParam(defaultValue = "standard") String scalingMethod,
            @RequestParam(name = "n_clusters", defaultValue = "4") int nClusters
    ) {
        MlDimensionalityRequestDto req = new MlDimensionalityRequestDto();
        req.setAlgorithm("tsne");
        req.setPerplexity(perplexity);
        req.setScalingMethod(scalingMethod);
        req.setNClusters(nClusters);
        return ResponseEntity.ok(mlService.runDimensionalityReduction(req));
    }

    @GetMapping("/dimensionality")
    @Operation(summary = "Get comparative PCA and t-SNE projection (GET)", description = "Computes unified comparative PCA and t-SNE projections.")
    public ResponseEntity<Map<String, Object>> getDimensionality(
            @RequestParam(defaultValue = "both") String algorithm,
            @RequestParam(defaultValue = "12.0") double perplexity,
            @RequestParam(defaultValue = "standard") String scalingMethod,
            @RequestParam(name = "n_clusters", defaultValue = "4") int nClusters
    ) {
        MlDimensionalityRequestDto req = new MlDimensionalityRequestDto();
        req.setAlgorithm(algorithm);
        req.setPerplexity(perplexity);
        req.setScalingMethod(scalingMethod);
        req.setNClusters(nClusters);
        return ResponseEntity.ok(mlService.runDimensionalityReduction(req));
    }

    @PostMapping("/dimensionality")
    @Operation(summary = "Execute dimensionality reduction", description = "Computes side-by-side PCA and t-SNE coordinates for the exact same dataset, with K-Means cluster color assignments and explained variance.")
    public ResponseEntity<Map<String, Object>> reduceDimensionality(@RequestBody(required = false) MlDimensionalityRequestDto request) {
        if (request == null) request = new MlDimensionalityRequestDto();
        return ResponseEntity.ok(mlService.runDimensionalityReduction(request));
    }

    @GetMapping("/validation")
    @Operation(summary = "Evaluate cluster validation metrics (GET)", description = "Calculates Elbow curve (WCSS/inertia), Silhouette scores, and Davies-Bouldin index.")
    public ResponseEntity<Map<String, Object>> getValidation(
            @RequestParam(name = "min_k", defaultValue = "2") int minK,
            @RequestParam(name = "max_k", defaultValue = "8") int maxK,
            @RequestParam(name = "distance_metric", defaultValue = "euclidean") String distanceMetric,
            @RequestParam(name = "scaling_method", defaultValue = "standard") String scalingMethod
    ) {
        MlValidationRequestDto req = new MlValidationRequestDto();
        req.setMinK(minK);
        req.setMaxK(maxK);
        req.setDistanceMetric(distanceMetric);
        req.setScalingMethod(scalingMethod);
        return ResponseEntity.ok(mlService.runValidation(req));
    }

    @PostMapping("/validation")
    @Operation(summary = "Evaluate cluster validation metrics", description = "Calculates Elbow curve (WCSS/inertia), Silhouette scores, and Davies-Bouldin index across k range.")
    public ResponseEntity<Map<String, Object>> validate(@RequestBody(required = false) MlValidationRequestDto request) {
        if (request == null) request = new MlValidationRequestDto();
        return ResponseEntity.ok(mlService.runValidation(request));
    }

    @PostMapping("/anomaly")
    @Operation(summary = "Detect anomalous personas", description = "Executes Isolation Forest, Local Outlier Factor (LOF), or both to identify rogue personas, sockpuppets, or atypical operators.")
    public ResponseEntity<Map<String, Object>> detectAnomalies(@RequestBody(required = false) MlAnomalyRequestDto request) {
        if (request == null) request = new MlAnomalyRequestDto();
        return ResponseEntity.ok(mlService.runAnomalyDetection(request));
    }

    @PostMapping("/sih-benchmark")
    @Operation(summary = "Execute SIH 2026 Evaluation Benchmark (SIH26151)", description = "Evaluates handle clustering against known linked-account ground truth. Computes Pairwise Precision, Recall, F1, Cluster Purity, and Linked-Account Recall. Compares Exact Username Matching Baseline vs Writing-Style vs Behaviour vs Combined.")
    public ResponseEntity<Map<String, Object>> runSihBenchmark(@RequestBody(required = false) Map<String, Object> request) {
        if (request == null) request = new java.util.HashMap<>();
        return ResponseEntity.ok(mlService.runSihBenchmark(request));
    }

    @GetMapping("/sih-benchmark")
    @Operation(summary = "Execute SIH 2026 Evaluation Benchmark (GET)", description = "Evaluates handle clustering against known linked-account ground truth via GET.")
    public ResponseEntity<Map<String, Object>> getSihBenchmark(
            @RequestParam(defaultValue = "kmeans") String algorithm,
            @RequestParam(name = "n_clusters", defaultValue = "10") int nClusters,
            @RequestParam(name = "distance_metric", defaultValue = "euclidean") String distanceMetric,
            @RequestParam(name = "scaling_method", defaultValue = "standard") String scalingMethod
    ) {
        Map<String, Object> req = new java.util.HashMap<>();
        req.put("algorithm", algorithm);
        req.put("n_clusters", nClusters);
        req.put("distance_metric", distanceMetric);
        req.put("scaling_method", scalingMethod);
        return ResponseEntity.ok(mlService.runSihBenchmark(req));
    }

    @PostMapping("/proposed-groups")
    @Operation(summary = "Generate proposed threat actor groups (SIH26151)", description = "Groups handles by writing style and behavioral signature without identity labels, returning proposed actor groups with forensic evidence and confidence.")
    public ResponseEntity<Map<String, Object>> getProposedGroups(@RequestBody(required = false) Map<String, Object> request) {
        if (request == null) request = new java.util.HashMap<>();
        return ResponseEntity.ok(mlService.getProposedActorGroups(request));
    }

    @GetMapping("/proposed-groups")
    @Operation(summary = "Generate proposed threat actor groups (GET)", description = "Generates proposed threat actor groups via GET.")
    public ResponseEntity<Map<String, Object>> getProposedGroupsGet(
            @RequestParam(defaultValue = "kmeans") String algorithm,
            @RequestParam(name = "n_clusters", defaultValue = "10") int nClusters,
            @RequestParam(name = "feature_subset", defaultValue = "all") String featureSubset,
            @RequestParam(name = "distance_metric", defaultValue = "euclidean") String distanceMetric,
            @RequestParam(name = "scaling_method", defaultValue = "standard") String scalingMethod
    ) {
        Map<String, Object> req = new java.util.HashMap<>();
        req.put("algorithm", algorithm);
        req.put("n_clusters", nClusters);
        req.put("feature_subset", featureSubset);
        req.put("distance_metric", distanceMetric);
        req.put("scaling_method", scalingMethod);
        return ResponseEntity.ok(mlService.getProposedActorGroups(req));
    }

    @GetMapping("/latest-run")
    @Operation(summary = "Get latest clustering run", description = "Retrieves the latest completed clustering run from H2, with assignments, summaries, proposed groups, and metrics.")
    public ResponseEntity<Map<String, Object>> getLatestRun() {
        return ResponseEntity.ok(mlService.getLatestClusterRun());
    }

    @GetMapping("/runs/{id}")
    @Operation(summary = "Get clustering run by ID", description = "Retrieves a specific clustering run by UUID.")
    public ResponseEntity<Map<String, Object>> getRunById(@PathVariable java.util.UUID id) {
        return ResponseEntity.ok(mlService.getClusterRunById(id));
    }

    @GetMapping("/history/clusters")
    @Operation(summary = "Get clustering run history", description = "Retrieves recent clustering run records and parameters persisted in H2 database.")
    public ResponseEntity<List<MlClusterResult>> getClusterHistory() {
        return ResponseEntity.ok(mlService.getRecentClusterRuns());
    }

    @GetMapping("/history/anomalies")
    @Operation(summary = "Get anomaly run history", description = "Retrieves recent anomaly detection records persisted in H2 database.")
    public ResponseEntity<List<MlAnomalyResult>> getAnomalyHistory() {
        return ResponseEntity.ok(mlService.getRecentAnomalyRuns());
    }
}
