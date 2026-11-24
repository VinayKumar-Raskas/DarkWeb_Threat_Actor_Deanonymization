package com.sih.deanonymizer.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

public class MlClusteringRequestDto {

    @JsonProperty("algorithm")
    private String algorithm = "kmeans";

    @JsonProperty("n_clusters")
    private Integer nClusters = 4;

    @JsonProperty("distance_metric")
    private String distanceMetric = "euclidean";

    @JsonProperty("scaling_method")
    private String scalingMethod = "standard";

    @JsonProperty("init")
    private String init = "k-means++";

    @JsonProperty("linkage")
    private String linkage = "complete";

    @JsonProperty("eps")
    private Double eps = 0.8;

    @JsonProperty("min_samples")
    private Integer minSamples = 3;

    @JsonProperty("max_iter")
    private Integer maxIter = 300;

    @JsonProperty("dataset")
    private List<PersonaFeatureRecordDto> dataset;

    public MlClusteringRequestDto() {}

    public String getAlgorithm() { return algorithm; }
    public void setAlgorithm(String algorithm) { this.algorithm = algorithm; }

    public Integer getNClusters() { return nClusters; }
    public void setNClusters(Integer nClusters) { this.nClusters = nClusters; }

    public String getDistanceMetric() { return distanceMetric; }
    public void setDistanceMetric(String distanceMetric) { this.distanceMetric = distanceMetric; }

    public String getScalingMethod() { return scalingMethod; }
    public void setScalingMethod(String scalingMethod) { this.scalingMethod = scalingMethod; }

    public String getInit() { return init; }
    public void setInit(String init) { this.init = init; }

    public String getLinkage() { return linkage; }
    public void setLinkage(String linkage) { this.linkage = linkage; }

    public Double getEps() { return eps; }
    public void setEps(Double eps) { this.eps = eps; }

    public Integer getMinSamples() { return minSamples; }
    public void setMinSamples(Integer minSamples) { this.minSamples = minSamples; }

    public Integer getMaxIter() { return maxIter; }
    public void setMaxIter(Integer maxIter) { this.maxIter = maxIter; }

    public List<PersonaFeatureRecordDto> getDataset() { return dataset; }
    public void setDataset(List<PersonaFeatureRecordDto> dataset) { this.dataset = dataset; }
}
