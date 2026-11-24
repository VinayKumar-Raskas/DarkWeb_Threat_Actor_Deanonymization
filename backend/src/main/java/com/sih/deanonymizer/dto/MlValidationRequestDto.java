package com.sih.deanonymizer.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

public class MlValidationRequestDto {

    @JsonProperty("algorithm")
    private String algorithm = "kmeans";

    @JsonProperty("min_k")
    private Integer minK = 2;

    @JsonProperty("max_k")
    private Integer maxK = 8;

    @JsonProperty("distance_metric")
    private String distanceMetric = "euclidean";

    @JsonProperty("scaling_method")
    private String scalingMethod = "standard";

    @JsonProperty("linkage")
    private String linkage = "complete";

    @JsonProperty("dataset")
    private List<PersonaFeatureRecordDto> dataset;

    public MlValidationRequestDto() {}

    public String getAlgorithm() { return algorithm; }
    public void setAlgorithm(String algorithm) { this.algorithm = algorithm; }

    public Integer getMinK() { return minK; }
    public void setMinK(Integer minK) { this.minK = minK; }

    public Integer getMaxK() { return maxK; }
    public void setMaxK(Integer maxK) { this.maxK = maxK; }

    public String getDistanceMetric() { return distanceMetric; }
    public void setDistanceMetric(String distanceMetric) { this.distanceMetric = distanceMetric; }

    public String getScalingMethod() { return scalingMethod; }
    public void setScalingMethod(String scalingMethod) { this.scalingMethod = scalingMethod; }

    public String getLinkage() { return linkage; }
    public void setLinkage(String linkage) { this.linkage = linkage; }

    public List<PersonaFeatureRecordDto> getDataset() { return dataset; }
    public void setDataset(List<PersonaFeatureRecordDto> dataset) { this.dataset = dataset; }
}
