package com.sih.deanonymizer.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

public class DatasetRecordDto {

    @JsonProperty("handle")
    private String handle;

    @JsonProperty("platform")
    private String platform;

    @JsonProperty("post_text")
    private String postText;

    @JsonProperty("post_timestamp")
    private String postTimestamp;

    @JsonProperty("technical_indicators")
    @com.fasterxml.jackson.annotation.JsonFormat(with = com.fasterxml.jackson.annotation.JsonFormat.Feature.ACCEPT_SINGLE_VALUE_AS_ARRAY)
    private List<String> technicalIndicators;

    @com.fasterxml.jackson.annotation.JsonSetter("technical_indicators")
    public void setTechnicalIndicatorsFromJson(com.fasterxml.jackson.databind.JsonNode node) {
        if (node == null || node.isNull()) {
            this.technicalIndicators = new java.util.ArrayList<>();
        } else if (node.isArray()) {
            this.technicalIndicators = new java.util.ArrayList<>();
            for (com.fasterxml.jackson.databind.JsonNode item : node) {
                this.technicalIndicators.add(item.asText());
            }
        } else if (node.isTextual()) {
            String text = node.asText().trim();
            this.technicalIndicators = new java.util.ArrayList<>();
            if (!text.isEmpty()) {
                String[] parts = text.split("[,;]");
                for (String p : parts) {
                    if (!p.trim().isEmpty()) {
                        this.technicalIndicators.add(p.trim());
                    }
                }
            }
        }
    }

    @JsonProperty("external_reference")
    private String externalReference;

    @JsonProperty("is_demonstration")
    private Boolean isDemonstration = false;

    public DatasetRecordDto() {}

    public String getHandle() { return handle; }
    public void setHandle(String handle) { this.handle = handle; }

    public String getPlatform() { return platform; }
    public void setPlatform(String platform) { this.platform = platform; }

    public String getPostText() { return postText; }
    public void setPostText(String postText) { this.postText = postText; }

    public String getPostTimestamp() { return postTimestamp; }
    public void setPostTimestamp(String postTimestamp) { this.postTimestamp = postTimestamp; }

    public List<String> getTechnicalIndicators() { return technicalIndicators; }
    public void setTechnicalIndicators(List<String> technicalIndicators) { this.technicalIndicators = technicalIndicators; }

    public String getExternalReference() { return externalReference; }
    public void setExternalReference(String externalReference) { this.externalReference = externalReference; }

    public Boolean getIsDemonstration() { return isDemonstration; }
    public void setIsDemonstration(Boolean isDemonstration) { this.isDemonstration = isDemonstration; }
}
