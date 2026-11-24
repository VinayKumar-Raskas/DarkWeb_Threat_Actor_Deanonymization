package com.sih.deanonymizer.repository;

import com.sih.deanonymizer.model.entity.ExternalThreatIndicator;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ExternalThreatIndicatorRepository extends JpaRepository<ExternalThreatIndicator, UUID> {
    List<ExternalThreatIndicator> findTop50ByOrderByLastUpdatedAtDesc();
    List<ExternalThreatIndicator> findTop200ByOrderByLastUpdatedAtDesc();
    List<ExternalThreatIndicator> findBySourceName(String sourceName);
    Page<ExternalThreatIndicator> findBySourceName(String sourceName, Pageable pageable);
    long countBySourceName(String sourceName);
    boolean existsBySourceNameAndIndicatorValue(String sourceName, String indicatorValue);
    Optional<ExternalThreatIndicator> findBySourceNameAndIndicatorValue(String sourceName, String indicatorValue);
}
