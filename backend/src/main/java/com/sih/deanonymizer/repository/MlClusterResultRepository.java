package com.sih.deanonymizer.repository;

import com.sih.deanonymizer.model.entity.MlClusterResult;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface MlClusterResultRepository extends JpaRepository<MlClusterResult, UUID> {
    List<MlClusterResult> findTop10ByOrderByExecutedAtDesc();
    java.util.Optional<MlClusterResult> findFirstByOrderByExecutedAtDesc();
}
