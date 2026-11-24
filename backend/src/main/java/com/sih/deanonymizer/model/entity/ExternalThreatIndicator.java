package com.sih.deanonymizer.model.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "external_threat_indicators")
public class ExternalThreatIndicator {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;

    @Column(name = "source_name", nullable = false, length = 50)
    private String sourceName; // RANSOMWARE_LIVE, ALIENVAULT_OTX, ABUSE_CH, MITRE_ATTACK

    @Column(name = "indicator_type", nullable = false, length = 50)
    private String indicatorType; // IP, DOMAIN, HASH, WALLET, CVE, TTP

    @Column(name = "indicator_value", nullable = false, columnDefinition = "TEXT")
    private String indicatorValue;

    @Column(name = "associated_actor", length = 100)
    private String associatedActor;

    @Column(name = "threat_category", length = 50)
    private String threatCategory;

    @Column(name = "confidence_score", precision = 5, scale = 2)
    private BigDecimal confidenceScore = BigDecimal.valueOf(80.0);

    @Column(name = "reference_url", length = 500)
    private String referenceUrl;

    @Column(name = "is_synthetic")
    private Boolean isSynthetic = false;

    @Column(name = "last_updated_at")
    private OffsetDateTime lastUpdatedAt = OffsetDateTime.now();

    public ExternalThreatIndicator() {}

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public String getSourceName() { return sourceName; }
    public void setSourceName(String sourceName) { this.sourceName = sourceName; }

    public String getIndicatorType() { return indicatorType; }
    public void setIndicatorType(String indicatorType) { this.indicatorType = indicatorType; }

    public String getIndicatorValue() { return indicatorValue; }
    public void setIndicatorValue(String indicatorValue) { this.indicatorValue = indicatorValue; }

    public String getAssociatedActor() { return associatedActor; }
    public void setAssociatedActor(String associatedActor) { this.associatedActor = associatedActor; }

    public String getThreatCategory() { return threatCategory; }
    public void setThreatCategory(String threatCategory) { this.threatCategory = threatCategory; }

    public BigDecimal getConfidenceScore() { return confidenceScore; }
    public void setConfidenceScore(BigDecimal confidenceScore) { this.confidenceScore = confidenceScore; }

    public String getReferenceUrl() { return referenceUrl; }
    public void setReferenceUrl(String referenceUrl) { this.referenceUrl = referenceUrl; }

    public Boolean getIsSynthetic() { return isSynthetic; }
    public void setIsSynthetic(Boolean isSynthetic) { this.isSynthetic = isSynthetic; }

    public OffsetDateTime getLastUpdatedAt() { return lastUpdatedAt; }
    public void setLastUpdatedAt(OffsetDateTime lastUpdatedAt) { this.lastUpdatedAt = lastUpdatedAt; }

    // Snake_case aliases for frontend serialization compatibility
    @com.fasterxml.jackson.annotation.JsonProperty("source_name")
    public String getSourceNameSnake() { return sourceName; }

    @com.fasterxml.jackson.annotation.JsonProperty("indicator_type")
    public String getIndicatorTypeSnake() { return indicatorType; }

    @com.fasterxml.jackson.annotation.JsonProperty("indicator_value")
    public String getIndicatorValueSnake() { return indicatorValue; }

    @com.fasterxml.jackson.annotation.JsonProperty("confidence")
    public Double getConfidence() { return confidenceScore != null ? confidenceScore.doubleValue() : 80.0; }

    @com.fasterxml.jackson.annotation.JsonProperty("malware_family")
    public String getMalwareFamily() { return associatedActor != null ? associatedActor : threatCategory; }

    @com.fasterxml.jackson.annotation.JsonProperty("collected_at")
    public String getCollectedAt() { return lastUpdatedAt != null ? lastUpdatedAt.toString() : null; }
}
