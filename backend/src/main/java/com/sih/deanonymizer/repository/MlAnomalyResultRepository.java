package com.sih.deanonymizer.repository;

import com.sih.deanonymizer.model.entity.MlAnomalyResult;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface MlAnomalyResultRepository extends JpaRepository<MlAnomalyResult, UUID> {
    List<MlAnomalyResult> findTop10ByOrderByExecutedAtDesc();
}
