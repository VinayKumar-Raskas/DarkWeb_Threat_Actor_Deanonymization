package com.sih.deanonymizer.model.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "ml_cluster_results")
public class MlClusterResult {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;

    @Column(name = "algorithm", nullable = false, length = 50)
    private String algorithm;

    @Column(name = "distance_metric", length = 50)
    private String distanceMetric;

    @Column(name = "scaling_method", length = 50)
    private String scalingMethod;

    @Column(name = "n_clusters", nullable = false)
    private Integer nClusters;

    @Column(name = "silhouette_score", precision = 6, scale = 4)
    private BigDecimal silhouetteScore;

    @Column(name = "davies_bouldin_index", precision = 6, scale = 4)
    private BigDecimal daviesBouldinIndex;

    @Column(name = "calinski_harabasz_index", precision = 12, scale = 2)
    private BigDecimal calinskiHarabaszIndex;

    @Column(name = "inertia", precision = 12, scale = 2)
    private BigDecimal inertia;

    @Column(name = "parameters_json", columnDefinition = "TEXT")
    private String parametersJson;

    @Column(name = "cluster_assignments_json", columnDefinition = "TEXT")
    private String clusterAssignmentsJson;

    @Column(name = "cluster_summaries_json", columnDefinition = "TEXT")
    private String clusterSummariesJson;

    @Column(name = "proposed_groups_json", columnDefinition = "TEXT")
    private String proposedGroupsJson;

    @Column(name = "executed_at", updatable = false)
    private OffsetDateTime executedAt = OffsetDateTime.now();

    public MlClusterResult() {}

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public String getAlgorithm() { return algorithm; }
    public void setAlgorithm(String algorithm) { this.algorithm = algorithm; }

    public String getDistanceMetric() { return distanceMetric; }
    public void setDistanceMetric(String distanceMetric) { this.distanceMetric = distanceMetric; }

    public String getScalingMethod() { return scalingMethod; }
    public void setScalingMethod(String scalingMethod) { this.scalingMethod = scalingMethod; }

    public Integer getNClusters() { return nClusters; }
    public void setNClusters(Integer nClusters) { this.nClusters = nClusters; }

    public BigDecimal getSilhouetteScore() { return silhouetteScore; }
    public void setSilhouetteScore(BigDecimal silhouetteScore) { this.silhouetteScore = silhouetteScore; }

    public BigDecimal getDaviesBouldinIndex() { return daviesBouldinIndex; }
    public void setDaviesBouldinIndex(BigDecimal daviesBouldinIndex) { this.daviesBouldinIndex = daviesBouldinIndex; }

    public BigDecimal getCalinskiHarabaszIndex() { return calinskiHarabaszIndex; }
    public void setCalinskiHarabaszIndex(BigDecimal calinskiHarabaszIndex) { this.calinskiHarabaszIndex = calinskiHarabaszIndex; }

    public BigDecimal getInertia() { return inertia; }
    public void setInertia(BigDecimal inertia) { this.inertia = inertia; }

    public String getParametersJson() { return parametersJson; }
    public void setParametersJson(String parametersJson) { this.parametersJson = parametersJson; }

    public String getClusterAssignmentsJson() { return clusterAssignmentsJson; }
    public void setClusterAssignmentsJson(String clusterAssignmentsJson) { this.clusterAssignmentsJson = clusterAssignmentsJson; }

    public String getClusterSummariesJson() { return clusterSummariesJson; }
    public void setClusterSummariesJson(String clusterSummariesJson) { this.clusterSummariesJson = clusterSummariesJson; }

    public String getProposedGroupsJson() { return proposedGroupsJson; }
    public void setProposedGroupsJson(String proposedGroupsJson) { this.proposedGroupsJson = proposedGroupsJson; }

    public OffsetDateTime getExecutedAt() { return executedAt; }
    public void setExecutedAt(OffsetDateTime executedAt) { this.executedAt = executedAt; }
}
