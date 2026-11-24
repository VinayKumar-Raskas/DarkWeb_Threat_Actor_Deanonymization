package com.sih.deanonymizer.controller;

import com.sih.deanonymizer.service.external.ExternalThreatIntelligenceService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/external-intel")
@Tag(name = "External Threat Intelligence", description = "Live CTI integrations for Ransomware.live, AlienVault OTX, Abuse.ch, and MITRE ATT&CK")
public class ExternalIntelController {

    private final ExternalThreatIntelligenceService ctiService;

    public ExternalIntelController(ExternalThreatIntelligenceService ctiService) {
        this.ctiService = ctiService;
    }

    @GetMapping("/status")
    @Operation(summary = "Get CTI connection status", description = "Returns operational status, sync timestamps, and audit log for Ransomware.live, OTX, Abuse.ch, and MITRE feeds.")
    public ResponseEntity<Map<String, Object>> getStatus() {
        return ResponseEntity.ok(ctiService.getOverallStatus());
    }

    @PostMapping("/sync")
    @Operation(summary = "Trigger manual synchronization", description = "Triggers an on-demand external feed pull across all configured threat intelligence providers.")
    public ResponseEntity<Map<String, Object>> triggerSync() {
        return ResponseEntity.ok(ctiService.syncAllSources());
    }

    @GetMapping("/ransomware-groups")
    @Operation(summary = "Get Ransomware.live groups", description = "Retrieves active ransomware syndicates, captive portal mirrors, and victim counts.")
    public ResponseEntity<Map<String, Object>> getRansomwareGroups() {
        return ResponseEntity.ok(ctiService.getRansomwareGroups());
    }

    @GetMapping("/mitre-ttp")
    @Operation(summary = "Get MITRE ATT&CK techniques", description = "Retrieves ATT&CK techniques, tactics, and correlated threat actor mappings.")
    public ResponseEntity<Map<String, Object>> getMitreTactics() {
        return ResponseEntity.ok(ctiService.getMitreTactics());
    }

    @GetMapping("/otx-pulses")
    @Operation(summary = "Get AlienVault OTX pulses", description = "Retrieves threat pulses and indicator collections from AlienVault Open Threat Exchange.")
    public ResponseEntity<Map<String, Object>> getOtxPulses() {
        return ResponseEntity.ok(ctiService.getOtxPulses());
    }

    @GetMapping("/abuse-indicators")
    @Operation(summary = "Get Abuse.ch threat indicators", description = "Retrieves malware hashes and C2 infrastructure indicators from Abuse.ch ThreatFox.")
    public ResponseEntity<Map<String, Object>> getAbuseIndicators() {
        return ResponseEntity.ok(ctiService.getAbuseIndicators());
    }

    @GetMapping("/indicators")
    @Operation(summary = "Get stored threat indicators", description = "Retrieves real CTI indicators stored in the database from all or specific external sources.")
    public ResponseEntity<java.util.List<com.sih.deanonymizer.model.entity.ExternalThreatIndicator>> getIndicators(
            @RequestParam(required = false) String source) {
        return ResponseEntity.ok(ctiService.getStoredIndicators(source));
    }
}
