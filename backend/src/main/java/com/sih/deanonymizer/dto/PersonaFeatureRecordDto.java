package com.sih.deanonymizer.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.HashMap;
import java.util.Map;

public class PersonaFeatureRecordDto {

    @JsonProperty("persona_id")
    private String personaId;

    @JsonProperty("handle")
    private String handle;

    @JsonProperty("actor_id")
    private String actorId;

    @JsonProperty("actor_name")
    private String actorName;

    @JsonProperty("platform")
    private String platform;

    @JsonProperty("reputation_score")
    private Double reputationScore = 0.0;

    @JsonProperty("features")
    private Map<String, Double> features = new HashMap<>();

    @JsonProperty("metadata")
    private Map<String, Object> metadata = new HashMap<>();

    public PersonaFeatureRecordDto() {}

    public String getPersonaId() { return personaId; }
    public void setPersonaId(String personaId) { this.personaId = personaId; }

    public String getHandle() { return handle; }
    public void setHandle(String handle) { this.handle = handle; }

    public String getActorId() { return actorId; }
    public void setActorId(String actorId) { this.actorId = actorId; }

    public String getActorName() { return actorName; }
    public void setActorName(String actorName) { this.actorName = actorName; }

    public String getPlatform() { return platform; }
    public void setPlatform(String platform) { this.platform = platform; }

    public Double getReputationScore() { return reputationScore; }
    public void setReputationScore(Double reputationScore) { this.reputationScore = reputationScore; }

    public Map<String, Double> getFeatures() { return features; }
    public void setFeatures(Map<String, Double> features) { this.features = features; }

    public Map<String, Object> getMetadata() { return metadata; }
    public void setMetadata(Map<String, Object> metadata) { this.metadata = metadata; }
}
