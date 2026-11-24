package com.sih.deanonymizer.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

public class LinkageAnalysisDto {
    private UUID id;
    private PersonaSummaryDto sourcePersona;
    private PersonaSummaryDto targetPersona;
    private BigDecimal attributionScore;
    private String confidenceLevel;
    private BigDecimal identifierScore;
    private BigDecimal stylometricScore;
    private BigDecimal behavioralScore;
    private BigDecimal infrastructureScore;
    private String aiExplanationSummary;
    private String analystReviewStatus;
    private OffsetDateTime computedAt;

    private Integer sourceSampleCount = 0;
    private Integer targetSampleCount = 0;
    private Integer sourceTimelineEventCount = 0;
    private Integer targetTimelineEventCount = 0;
    private List<String> missingEvidenceLayers = new ArrayList<>();
    private String dataSourceSummary;
    private OffsetDateTime lastDataCollectionTime;

    private List<EvidenceItemDto> evidenceItems = new ArrayList<>();

    public LinkageAnalysisDto() {}

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public PersonaSummaryDto getSourcePersona() { return sourcePersona; }
    public void setSourcePersona(PersonaSummaryDto sourcePersona) { this.sourcePersona = sourcePersona; }

    public PersonaSummaryDto getTargetPersona() { return targetPersona; }
    public void setTargetPersona(PersonaSummaryDto targetPersona) { this.targetPersona = targetPersona; }

    public BigDecimal getAttributionScore() { return attributionScore; }
    public void setAttributionScore(BigDecimal attributionScore) { this.attributionScore = attributionScore; }

    public String getConfidenceLevel() { return confidenceLevel; }
    public void setConfidenceLevel(String confidenceLevel) { this.confidenceLevel = confidenceLevel; }

    public BigDecimal getIdentifierScore() { return identifierScore; }
    public void setIdentifierScore(BigDecimal identifierScore) { this.identifierScore = identifierScore; }

    public BigDecimal getStylometricScore() { return stylometricScore; }
    public void setStylometricScore(BigDecimal stylometricScore) { this.stylometricScore = stylometricScore; }

    public BigDecimal getBehavioralScore() { return behavioralScore; }
    public void setBehavioralScore(BigDecimal behavioralScore) { this.behavioralScore = behavioralScore; }

    public BigDecimal getInfrastructureScore() { return infrastructureScore; }
    public void setInfrastructureScore(BigDecimal infrastructureScore) { this.infrastructureScore = infrastructureScore; }

    public String getAiExplanationSummary() { return aiExplanationSummary; }
    public void setAiExplanationSummary(String aiExplanationSummary) { this.aiExplanationSummary = aiExplanationSummary; }

    public String getAnalystReviewStatus() { return analystReviewStatus; }
    public void setAnalystReviewStatus(String analystReviewStatus) { this.analystReviewStatus = analystReviewStatus; }

    public OffsetDateTime getComputedAt() { return computedAt; }
    public void setComputedAt(OffsetDateTime computedAt) { this.computedAt = computedAt; }

    public Integer getSourceSampleCount() { return sourceSampleCount; }
    public void setSourceSampleCount(Integer sourceSampleCount) { this.sourceSampleCount = sourceSampleCount; }

    public Integer getTargetSampleCount() { return targetSampleCount; }
    public void setTargetSampleCount(Integer targetSampleCount) { this.targetSampleCount = targetSampleCount; }

    public Integer getSourceTimelineEventCount() { return sourceTimelineEventCount; }
    public void setSourceTimelineEventCount(Integer sourceTimelineEventCount) { this.sourceTimelineEventCount = sourceTimelineEventCount; }

    public Integer getTargetTimelineEventCount() { return targetTimelineEventCount; }
    public void setTargetTimelineEventCount(Integer targetTimelineEventCount) { this.targetTimelineEventCount = targetTimelineEventCount; }

    public List<String> getMissingEvidenceLayers() { return missingEvidenceLayers; }
    public void setMissingEvidenceLayers(List<String> missingEvidenceLayers) { this.missingEvidenceLayers = missingEvidenceLayers; }

    public String getDataSourceSummary() { return dataSourceSummary; }
    public void setDataSourceSummary(String dataSourceSummary) { this.dataSourceSummary = dataSourceSummary; }

    public OffsetDateTime getLastDataCollectionTime() { return lastDataCollectionTime; }
    public void setLastDataCollectionTime(OffsetDateTime lastDataCollectionTime) { this.lastDataCollectionTime = lastDataCollectionTime; }

    public List<EvidenceItemDto> getEvidenceItems() { return evidenceItems; }
    public void setEvidenceItems(List<EvidenceItemDto> evidenceItems) { this.evidenceItems = evidenceItems; }
}
