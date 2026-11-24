package com.sih.deanonymizer.service.dataset;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sih.deanonymizer.dto.DatasetImportResultDto;
import com.sih.deanonymizer.dto.DatasetRecordDto;
import com.sih.deanonymizer.dto.PersonaFeatureRecordDto;
import com.sih.deanonymizer.dto.StylometricFeaturesDto;
import com.sih.deanonymizer.model.entity.Identifier;
import com.sih.deanonymizer.model.entity.Persona;
import com.sih.deanonymizer.model.entity.StylometricSample;
import com.sih.deanonymizer.model.entity.TimelineEvent;
import com.sih.deanonymizer.repository.IdentifierRepository;
import com.sih.deanonymizer.repository.PersonaRepository;
import com.sih.deanonymizer.repository.StylometricSampleRepository;
import com.sih.deanonymizer.repository.TimelineEventRepository;
import com.sih.deanonymizer.service.stylometry.StylometryEngine;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class DatasetImportService {

    private static final Logger log = LoggerFactory.getLogger(DatasetImportService.class);

    private final PersonaRepository personaRepository;
    private final StylometricSampleRepository sampleRepository;
    private final TimelineEventRepository timelineRepository;
    private final IdentifierRepository identifierRepository;
    private final StylometryEngine stylometryEngine;
    private final ObjectMapper objectMapper;

    public DatasetImportService(
            PersonaRepository personaRepository,
            StylometricSampleRepository sampleRepository,
            TimelineEventRepository timelineRepository,
            IdentifierRepository identifierRepository,
            StylometryEngine stylometryEngine,
            ObjectMapper objectMapper) {
        this.personaRepository = personaRepository;
        this.sampleRepository = sampleRepository;
        this.timelineRepository = timelineRepository;
        this.identifierRepository = identifierRepository;
        this.stylometryEngine = stylometryEngine;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public DatasetImportResultDto importRecords(List<DatasetRecordDto> records, boolean isDemonstration) {
        DatasetImportResultDto result = new DatasetImportResultDto();
        result.setIsDemonstrationData(isDemonstration);

        if (records == null || records.isEmpty()) {
            result.setStatus("EMPTY_DATASET");
            result.setMessage("No records found in upload payload.");
            result.setSamplePreviews(Collections.emptyList());
            return result;
        }

        result.setTotalReceived(records.size());
        int imported = 0;
        int duplicates = 0;
        int errors = 0;
        List<PersonaFeatureRecordDto> previews = new ArrayList<>();
        Set<String> seenInBatch = new HashSet<>();

        for (DatasetRecordDto rec : records) {
            String handle = rec.getHandle() != null ? rec.getHandle().trim().replace("@", "") : "";
            String platform = rec.getPlatform() != null ? rec.getPlatform().trim() : "DarkNet";

            if (handle.isEmpty() || platform.isEmpty()) {
                errors++;
                continue;
            }

            String batchKey = handle.toLowerCase() + "@" + platform.toLowerCase();
            if (seenInBatch.contains(batchKey)) {
                duplicates++;
                continue;
            }
            seenInBatch.add(batchKey);

            try {
                // Check if already in database
                Optional<Persona> existingOpt = personaRepository.findByHandleIgnoreCaseAndPlatformIgnoreCase(handle, platform);
                Persona persona;
                if (existingOpt.isPresent()) {
                    persona = existingOpt.get();
                    duplicates++;
                } else {
                    persona = new Persona();
                    persona.setHandle(handle);
                    persona.setPlatform(platform);
                    persona.setReputationScore(BigDecimal.valueOf(75.0));
                    persona.setStatus("ACTIVE");
                    persona.setActivityTimezoneEstimated("UTC+0");
                    persona.setFirstSeenAt(OffsetDateTime.now());
                    persona.setLastSeenAt(OffsetDateTime.now());
                    persona = personaRepository.save(persona);
                    imported++;
                }

                // Stylometric sample & real feature extraction from post text
                String postText = rec.getPostText() != null ? rec.getPostText().trim() : "";
                StylometricFeaturesDto styloFeats;
                if (!postText.isEmpty()) {
                    styloFeats = stylometryEngine.extractFeatures(postText);
                    StylometricSample sample = new StylometricSample();
                    sample.setPersona(persona);
                    sample.setSampleTitle("Ingested Activity Trace from " + platform);
                    sample.setRawText(postText);
                    sample.setTokenCount(styloFeats.getTotalTokens() != null ? styloFeats.getTotalTokens() : 0);

                    try {
                        Map<String, Object> lexicalMap = new HashMap<>();
                        lexicalMap.put("ttr", styloFeats.getTtr());
                        lexicalMap.put("yules_k", styloFeats.getYulesK());
                        lexicalMap.put("avg_sentence_len", styloFeats.getAvgSentenceLength());
                        lexicalMap.put("avg_word_len", styloFeats.getAvgWordLength());
                        lexicalMap.put("punctuation_rate", styloFeats.getPunctuationFrequency());
                        lexicalMap.put("function_word_ratio", styloFeats.getFunctionWordRatio());
                        lexicalMap.put("slavic_smiley_count", styloFeats.getSmileyPatternFrequency());
                        sample.setLexicalMetrics(objectMapper.writeValueAsString(lexicalMap));
                    } catch (Exception ex) {
                        log.warn("Could not serialize lexical metrics: {}", ex.getMessage());
                    }
                    sampleRepository.save(sample);
                } else {
                    styloFeats = new StylometricFeaturesDto();
                    styloFeats.setTtr(0.0);
                    styloFeats.setYulesK(0.0);
                    styloFeats.setAvgSentenceLength(0.0);
                    styloFeats.setAvgWordLength(0.0);
                    styloFeats.setPunctuationFrequency(0.0);
                    styloFeats.setFunctionWordRatio(0.0);
                    styloFeats.setSmileyPatternFrequency(0.0);
                }

                // Timeline event from timestamp
                String tsStr = rec.getPostTimestamp();
                OffsetDateTime eventTs = OffsetDateTime.now();
                if (tsStr != null && !tsStr.isBlank()) {
                    try {
                        String cleanTs = tsStr.trim().replace(" ", "T");
                        if (!cleanTs.contains("+") && !cleanTs.endsWith("Z")) {
                            cleanTs += "Z";
                        }
                        eventTs = OffsetDateTime.parse(cleanTs, DateTimeFormatter.ISO_OFFSET_DATE_TIME);
                        TimelineEvent event = new TimelineEvent();
                        event.setPersona(persona);
                        event.setEventType("FORUM_POST");
                        event.setTitle("Observed Post on " + platform);
                        event.setDescription(postText.length() > 200 ? postText.substring(0, 200) + "..." : postText);
                        event.setEventTimestamp(eventTs);
                        event.setSeverity("LOW");
                        event.setSourceReference(rec.getExternalReference() != null ? rec.getExternalReference() : platform);
                        timelineRepository.save(event);
                    } catch (Exception te) {
                        log.debug("Timestamp parsing note for handle {}: {}", handle, te.getMessage());
                    }
                }

                // Technical indicators
                if (rec.getTechnicalIndicators() != null) {
                    for (String indVal : rec.getTechnicalIndicators()) {
                        if (indVal == null || indVal.isBlank()) continue;
                        String trimmed = indVal.trim();
                        String type = categorizeIndicator(trimmed);
                        Identifier idEntity = new Identifier();
                        idEntity.setPersona(persona);
                        idEntity.setType(type);
                        idEntity.setValue(trimmed);
                        idEntity.setIsVerified(true);
                        idEntity.setFirstSeenAt(eventTs);
                        identifierRepository.save(idEntity);
                    }
                }

                // Add to preview (up to 8 samples)
                if (previews.size() < 8) {
                    PersonaFeatureRecordDto dto = new PersonaFeatureRecordDto();
                    dto.setPersonaId(persona.getId().toString());
                    dto.setHandle(persona.getHandle());
                    dto.setPlatform(persona.getPlatform());
                    dto.setReputationScore(persona.getReputationScore().doubleValue());
                    dto.setActorName("Candidate Syndicate (" + (isDemonstration ? "DEMO" : "RESEARCH") + ")");

                    Map<String, Double> feats = new HashMap<>();
                    feats.put("ttr", styloFeats.getTtr());
                    feats.put("yules_k", styloFeats.getYulesK());
                    feats.put("avg_sentence_len", styloFeats.getAvgSentenceLength());
                    feats.put("avg_word_len", styloFeats.getAvgWordLength());
                    feats.put("punctuation_rate", styloFeats.getPunctuationFrequency());
                    feats.put("function_word_ratio", styloFeats.getFunctionWordRatio());
                    feats.put("slavic_smiley_rate", styloFeats.getSmileyPatternFrequency());
                    feats.put("active_timezone_offset", (double) eventTs.getOffset().getTotalSeconds() / 3600.0);
                    feats.put("identifier_count", (double) (rec.getTechnicalIndicators() != null ? rec.getTechnicalIndicators().size() : 0));
                    feats.put("infrastructure_count", 0.0);
                    feats.put("reputation_score", persona.getReputationScore().doubleValue());
                    dto.setFeatures(feats);

                    previews.add(dto);
                }

            } catch (Exception ex) {
                log.error("Failed to import record for handle {}: {}", handle, ex.getMessage());
                errors++;
            }
        }

        result.setImportedCount(imported);
        result.setDuplicatesSkipped(duplicates);
        result.setErrorsCount(errors);
        result.setSamplePreviews(previews);
        result.setStatus(errors == 0 ? "SUCCESS" : "COMPLETED_WITH_WARNINGS");
        result.setMessage(String.format("Ingestion complete: %d new handles imported, %d duplicate/existing skipped, %d errors. Real stylometric & temporal features extracted.",
                imported, duplicates, errors));

        return result;
    }

    public DatasetImportResultDto parseAndImportCsv(String csvContent, boolean isDemonstration) {
        List<DatasetRecordDto> records = new ArrayList<>();
        if (csvContent == null || csvContent.isBlank()) {
            DatasetImportResultDto emptyRes = new DatasetImportResultDto();
            emptyRes.setStatus("EMPTY_CSV");
            emptyRes.setMessage("CSV content is empty.");
            return emptyRes;
        }

        String[] lines = csvContent.split("\r?\n");
        if (lines.length < 2) {
            DatasetImportResultDto emptyRes = new DatasetImportResultDto();
            emptyRes.setStatus("INVALID_CSV");
            emptyRes.setMessage("CSV must contain at least a header row and one data row.");
            return emptyRes;
        }

        // Parse header
        String[] headers = parseCsvLine(lines[0]);
        Map<String, Integer> colMap = new HashMap<>();
        for (int i = 0; i < headers.length; i++) {
            colMap.put(headers[i].trim().toLowerCase(), i);
        }

        for (int i = 1; i < lines.length; i++) {
            String line = lines[i].trim();
            if (line.isEmpty()) continue;

            String[] cols = parseCsvLine(line);
            DatasetRecordDto rec = new DatasetRecordDto();

            rec.setHandle(getCol(cols, colMap, "handle", "username", "handle_id"));
            rec.setPlatform(getCol(cols, colMap, "platform", "forum", "source"));
            rec.setPostText(getCol(cols, colMap, "post_text", "text", "body", "sample_text"));
            rec.setPostTimestamp(getCol(cols, colMap, "post_timestamp", "timestamp", "created_at", "date"));
            rec.setExternalReference(getCol(cols, colMap, "external_reference", "url", "reference"));

            String inds = getCol(cols, colMap, "technical_indicators", "indicators", "pgp", "wallet");
            if (inds != null && !inds.isBlank()) {
                String[] split = inds.split("[;,|]");
                List<String> indList = new ArrayList<>();
                for (String s : split) {
                    if (!s.trim().isEmpty()) indList.add(s.trim());
                }
                rec.setTechnicalIndicators(indList);
            }

            rec.setIsDemonstration(isDemonstration);
            records.add(rec);
        }

        return importRecords(records, isDemonstration);
    }

    private String getCol(String[] cols, Map<String, Integer> colMap, String... names) {
        for (String name : names) {
            Integer idx = colMap.get(name);
            if (idx != null && idx < cols.length) {
                return cols[idx].trim();
            }
        }
        return null;
    }

    private String[] parseCsvLine(String line) {
        List<String> tokens = new ArrayList<>();
        StringBuilder sb = new StringBuilder();
        boolean inQuotes = false;

        for (int i = 0; i < line.length(); i++) {
            char c = line.charAt(i);
            if (c == '"') {
                inQuotes = !inQuotes;
            } else if (c == ',' && !inQuotes) {
                tokens.add(sb.toString().trim().replaceAll("^\"|\"$", ""));
                sb.setLength(0);
            } else {
                sb.append(c);
            }
        }
        tokens.add(sb.toString().trim().replaceAll("^\"|\"$", ""));
        return tokens.toArray(new String[0]);
    }

    private String categorizeIndicator(String val) {
        if (val.startsWith("0x") || val.contains("RSA") || val.length() >= 32 && val.matches("^[0-9A-Fa-f\\s]+$")) {
            return "PGP_FINGERPRINT";
        }
        if (val.startsWith("1") || val.startsWith("3") || val.startsWith("bc1") || val.length() >= 26 && val.length() <= 42) {
            return "BTC_WALLET";
        }
        if (val.contains("@")) {
            return "EMAIL";
        }
        return "TECHNICAL_INDICATOR";
    }
}
