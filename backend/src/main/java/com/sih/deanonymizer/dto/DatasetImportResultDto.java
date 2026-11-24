package com.sih.deanonymizer.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

public class DatasetImportResultDto {

    @JsonProperty("status")
    private String status;

    @JsonProperty("total_received")
    private int totalReceived;

    @JsonProperty("imported_count")
    private int importedCount;

    @JsonProperty("duplicates_skipped")
    private int duplicatesSkipped;

    @JsonProperty("errors_count")
    private int errorsCount;

    @JsonProperty("message")
    private String message;

    @JsonProperty("is_demonstration_data")
    private Boolean isDemonstrationData = false;

    @JsonProperty("sample_previews")
    private List<PersonaFeatureRecordDto> samplePreviews;

    public DatasetImportResultDto() {}

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public int getTotalReceived() { return totalReceived; }
    public void setTotalReceived(int totalReceived) { this.totalReceived = totalReceived; }

    public int getImportedCount() { return importedCount; }
    public void setImportedCount(int importedCount) { this.importedCount = importedCount; }

    public int getDuplicatesSkipped() { return duplicatesSkipped; }
    public void setDuplicatesSkipped(int duplicatesSkipped) { this.duplicatesSkipped = duplicatesSkipped; }

    public int getErrorsCount() { return errorsCount; }
    public void setErrorsCount(int errorsCount) { this.errorsCount = errorsCount; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public Boolean getIsDemonstrationData() { return isDemonstrationData; }
    public void setIsDemonstrationData(Boolean isDemonstrationData) { this.isDemonstrationData = isDemonstrationData; }

    public List<PersonaFeatureRecordDto> getSamplePreviews() { return samplePreviews; }
    public void setSamplePreviews(List<PersonaFeatureRecordDto> samplePreviews) { this.samplePreviews = samplePreviews; }
}
