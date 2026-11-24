package com.sih.deanonymizer.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

public class MlDimensionalityRequestDto {

    @JsonProperty("algorithm")
    private String algorithm = "both";

    @JsonProperty("n_components")
    private Integer nComponents = 2;

    @JsonProperty("perplexity")
    private Double perplexity = 15.0;

    @JsonProperty("learning_rate")
    private Double learningRate = 200.0;

    @JsonProperty("n_iter")
    private Integer nIter = 1000;

    @JsonProperty("distance_metric")
    private String distanceMetric = "euclidean";

    @JsonProperty("scaling_method")
    private String scalingMethod = "standard";

    @JsonProperty("cluster_algorithm")
    private String clusterAlgorithm = "kmeans";

    @JsonProperty("n_clusters")
    private Integer nClusters = 4;

    @JsonProperty("dataset")
    private List<PersonaFeatureRecordDto> dataset;

    public MlDimensionalityRequestDto() {}

    public String getAlgorithm() { return algorithm; }
    public void setAlgorithm(String algorithm) { this.algorithm = algorithm; }

    public Integer getNComponents() { return nComponents; }
    public void setNComponents(Integer nComponents) { this.nComponents = nComponents; }

    public Double getPerplexity() { return perplexity; }
    public void setPerplexity(Double perplexity) { this.perplexity = perplexity; }

    public Double getLearningRate() { return learningRate; }
    public void setLearningRate(Double learningRate) { this.learningRate = learningRate; }

    public Integer getNIter() { return nIter; }
    public void setNIter(Integer nIter) { this.nIter = nIter; }

    public String getDistanceMetric() { return distanceMetric; }
    public void setDistanceMetric(String distanceMetric) { this.distanceMetric = distanceMetric; }

    public String getScalingMethod() { return scalingMethod; }
    public void setScalingMethod(String scalingMethod) { this.scalingMethod = scalingMethod; }

    public String getClusterAlgorithm() { return clusterAlgorithm; }
    public void setClusterAlgorithm(String clusterAlgorithm) { this.clusterAlgorithm = clusterAlgorithm; }

    public Integer getNClusters() { return nClusters; }
    public void setNClusters(Integer nClusters) { this.nClusters = nClusters; }

    public List<PersonaFeatureRecordDto> getDataset() { return dataset; }
    public void setDataset(List<PersonaFeatureRecordDto> dataset) { this.dataset = dataset; }
}
