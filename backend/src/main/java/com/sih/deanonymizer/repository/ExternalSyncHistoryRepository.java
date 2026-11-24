package com.sih.deanonymizer.repository;

import com.sih.deanonymizer.model.entity.ExternalSyncHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ExternalSyncHistoryRepository extends JpaRepository<ExternalSyncHistory, UUID> {
    List<ExternalSyncHistory> findTop20ByOrderByLastSyncAtDesc();
    Optional<ExternalSyncHistory> findFirstBySourceNameOrderByLastSyncAtDesc(String sourceName);
    Optional<ExternalSyncHistory> findFirstByOrderByLastSyncAtDesc();
}
