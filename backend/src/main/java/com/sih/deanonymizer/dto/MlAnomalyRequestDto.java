package com.sih.deanonymizer.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

public class MlAnomalyRequestDto {

    @JsonProperty("algorithm")
    private String algorithm = "both";

    @JsonProperty("contamination")
    private Double contamination = 0.1;

    @JsonProperty("n_estimators")
    private Integer nEstimators = 100;

    @JsonProperty("n_neighbors")
    private Integer nNeighbors = 10;

    @JsonProperty("distance_metric")
    private String distanceMetric = "euclidean";

    @JsonProperty("scaling_method")
    private String scalingMethod = "standard";

    @JsonProperty("dataset")
    private List<PersonaFeatureRecordDto> dataset;

    public MlAnomalyRequestDto() {}

    public String getAlgorithm() { return algorithm; }
    public void setAlgorithm(String algorithm) { this.algorithm = algorithm; }

    public Double getContamination() { return contamination; }
    public void setContamination(Double contamination) { this.contamination = contamination; }

    public Integer getNEstimators() { return nEstimators; }
    public void setNEstimators(Integer nEstimators) { this.nEstimators = nEstimators; }

    public Integer getNNeighbors() { return nNeighbors; }
    public void setNNeighbors(Integer nNeighbors) { this.nNeighbors = nNeighbors; }

    public String getDistanceMetric() { return distanceMetric; }
    public void setDistanceMetric(String distanceMetric) { this.distanceMetric = distanceMetric; }

    public String getScalingMethod() { return scalingMethod; }
    public void setScalingMethod(String scalingMethod) { this.scalingMethod = scalingMethod; }

    public List<PersonaFeatureRecordDto> getDataset() { return dataset; }
    public void setDataset(List<PersonaFeatureRecordDto> dataset) { this.dataset = dataset; }
}
