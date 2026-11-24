package com.sih.deanonymizer.service;

import com.sih.deanonymizer.model.entity.ExternalThreatIndicator;
import com.sih.deanonymizer.repository.ExternalSyncHistoryRepository;
import com.sih.deanonymizer.repository.ExternalThreatIndicatorRepository;
import com.sih.deanonymizer.service.external.ExternalThreatIntelligenceService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
public class ExternalThreatIntelligenceServiceIntegrationTest {

    @Autowired
    private ExternalThreatIntelligenceService ctiService;

    @Autowired
    private ExternalThreatIndicatorRepository indicatorRepository;

    @Autowired
    private ExternalSyncHistoryRepository syncHistoryRepository;

    @Test
    public void testSyncMitreAttackAndStatus() {
        // Test MITRE sync
        Map<String, Object> mitreResult = ctiService.syncMitreAttack();
        assertNotNull(mitreResult);
        assertEquals("CONNECTED", mitreResult.get("status"));
        assertTrue(((Number) mitreResult.get("records_processed")).intValue() >= 8);

        // Run second time to verify duplicate detection
        Map<String, Object> mitreDupResult = ctiService.syncMitreAttack();
        assertNotNull(mitreDupResult);
        assertTrue(((Number) mitreDupResult.get("duplicates_skipped")).intValue() >= 8);
        assertEquals(0, ((Number) mitreDupResult.get("new_records")).intValue());

        // Test Unconfigured feeds
        Map<String, Object> otxResult = ctiService.syncAlienVaultOtx();
        assertEquals("NOT_CONFIGURED", otxResult.get("status"));

        Map<String, Object> abuseResult = ctiService.syncAbuseCh();
        assertEquals("NOT_CONFIGURED", abuseResult.get("status"));

        // Verify getOverallStatus()
        Map<String, Object> status = ctiService.getOverallStatus();
        assertNotNull(status);
        assertEquals("OPERATIONAL", status.get("system_status"));
        assertTrue(status.containsKey("total_indicators"));
        assertTrue(status.containsKey("active_sources"));
        assertTrue(status.containsKey("last_overall_sync"));

        Map<?, ?> sources = (Map<?, ?>) status.get("sources");
        assertNotNull(sources);
        Map<?, ?> mitreSource = (Map<?, ?>) sources.get("mitre_attack");
        assertNotNull(mitreSource);
        assertEquals(mitreSource.get("records"), mitreSource.get("total_records"));
        assertTrue(((Number) mitreSource.get("records")).longValue() >= 8);

        // Verify getStoredIndicators()
        List<ExternalThreatIndicator> indicators = ctiService.getStoredIndicators(null);
        assertNotNull(indicators);
        assertFalse(indicators.isEmpty());

        ExternalThreatIndicator first = indicators.get(0);
        assertNotNull(first.getSourceNameSnake());
        assertNotNull(first.getIndicatorTypeSnake());
        assertNotNull(first.getIndicatorValueSnake());
        assertNotNull(first.getConfidence());
        assertNotNull(first.getMalwareFamily());
        assertNotNull(first.getCollectedAt());

        System.out.println("=== INTEGRATION TEST VERIFIED ===");
        System.out.println("Total indicators in DB: " + status.get("total_indicators"));
        System.out.println("Active sources: " + status.get("active_sources"));
        System.out.println("Sample indicator: " + first.getSourceNameSnake() + " | " + first.getIndicatorValueSnake() + " | " + first.getConfidence() + "%");
    }
}
