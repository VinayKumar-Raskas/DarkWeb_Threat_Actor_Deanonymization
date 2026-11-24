package com.sih.deanonymizer.model.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "ml_anomaly_results")
public class MlAnomalyResult {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;

    @Column(name = "algorithm", nullable = false, length = 50)
    private String algorithm;

    @Column(name = "contamination", precision = 5, scale = 3)
    private BigDecimal contamination;

    @Column(name = "anomaly_count")
    private Integer anomalyCount;

    @Column(name = "total_samples")
    private Integer totalSamples;

    @Column(name = "threshold_score", precision = 6, scale = 4)
    private BigDecimal thresholdScore;

    @Column(name = "anomalies_json", columnDefinition = "TEXT")
    private String anomaliesJson;

    @Column(name = "executed_at", updatable = false)
    private OffsetDateTime executedAt = OffsetDateTime.now();

    public MlAnomalyResult() {}

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public String getAlgorithm() { return algorithm; }
    public void setAlgorithm(String algorithm) { this.algorithm = algorithm; }

    public BigDecimal getContamination() { return contamination; }
    public void setContamination(BigDecimal contamination) { this.contamination = contamination; }

    public Integer getAnomalyCount() { return anomalyCount; }
    public void setAnomalyCount(Integer anomalyCount) { this.anomalyCount = anomalyCount; }

    public Integer getTotalSamples() { return totalSamples; }
    public void setTotalSamples(Integer totalSamples) { this.totalSamples = totalSamples; }

    public BigDecimal getThresholdScore() { return thresholdScore; }
    public void setThresholdScore(BigDecimal thresholdScore) { this.thresholdScore = thresholdScore; }

    public String getAnomaliesJson() { return anomaliesJson; }
    public void setAnomaliesJson(String anomaliesJson) { this.anomaliesJson = anomaliesJson; }

    public OffsetDateTime getExecutedAt() { return executedAt; }
    public void setExecutedAt(OffsetDateTime executedAt) { this.executedAt = executedAt; }
}
