package com.sih.deanonymizer.model.entity;

import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "external_sync_history")
public class ExternalSyncHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;

    @Column(name = "source_name", nullable = false, length = 50)
    private String sourceName; // RANSOMWARE_LIVE, ALIENVAULT_OTX, ABUSE_CH, MITRE_ATTACK

    @Column(name = "sync_status", nullable = false, length = 30)
    private String syncStatus; // SUCCESS, FAILED, DEGRADED, CACHED

    @Column(name = "records_synced")
    private Integer recordsSynced = 0;

    @Column(name = "new_records")
    private Integer newRecords = 0;

    @Column(name = "duplicates_skipped")
    private Integer duplicatesSkipped = 0;

    @Column(name = "duration_ms")
    private Long durationMs = 0L;

    @Column(name = "error_message", columnDefinition = "TEXT")
    private String errorMessage;

    @Column(name = "last_sync_at", updatable = false)
    private OffsetDateTime lastSyncAt = OffsetDateTime.now();

    public ExternalSyncHistory() {}

    public ExternalSyncHistory(String sourceName, String syncStatus, Integer recordsSynced, Long durationMs, String errorMessage) {
        this.sourceName = sourceName;
        this.syncStatus = syncStatus;
        this.recordsSynced = recordsSynced;
        this.newRecords = recordsSynced;
        this.duplicatesSkipped = 0;
        this.durationMs = durationMs;
        this.errorMessage = errorMessage;
        this.lastSyncAt = OffsetDateTime.now();
    }

    public ExternalSyncHistory(String sourceName, String syncStatus, Integer recordsSynced, Integer newRecords, Integer duplicatesSkipped, Long durationMs, String errorMessage) {
        this.sourceName = sourceName;
        this.syncStatus = syncStatus;
        this.recordsSynced = recordsSynced;
        this.newRecords = newRecords;
        this.duplicatesSkipped = duplicatesSkipped;
        this.durationMs = durationMs;
        this.errorMessage = errorMessage;
        this.lastSyncAt = OffsetDateTime.now();
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public String getSourceName() { return sourceName; }
    public void setSourceName(String sourceName) { this.sourceName = sourceName; }

    public String getSyncStatus() { return syncStatus; }
    public void setSyncStatus(String syncStatus) { this.syncStatus = syncStatus; }

    public Integer getRecordsSynced() { return recordsSynced; }
    public void setRecordsSynced(Integer recordsSynced) { this.recordsSynced = recordsSynced; }

    public Integer getNewRecords() { return newRecords; }
    public void setNewRecords(Integer newRecords) { this.newRecords = newRecords; }

    public Integer getDuplicatesSkipped() { return duplicatesSkipped; }
    public void setDuplicatesSkipped(Integer duplicatesSkipped) { this.duplicatesSkipped = duplicatesSkipped; }

    public Long getDurationMs() { return durationMs; }
    public void setDurationMs(Long durationMs) { this.durationMs = durationMs; }

    public String getErrorMessage() { return errorMessage; }
    public void setErrorMessage(String errorMessage) { this.errorMessage = errorMessage; }

    public OffsetDateTime getLastSyncAt() { return lastSyncAt; }
    public void setLastSyncAt(OffsetDateTime lastSyncAt) { this.lastSyncAt = lastSyncAt; }
}
