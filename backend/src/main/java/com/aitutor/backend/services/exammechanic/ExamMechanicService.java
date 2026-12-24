package com.aitutor.backend.services.exammechanic;

import com.aitutor.backend.dto.exammechanic.ExamMechanicDropdownItem;
import com.aitutor.backend.dto.exammechanic.ExamMechanicRequest;
import com.aitutor.backend.dto.exammechanic.ExamMechanicResponse;
import com.aitutor.backend.dto.exammechanic.ExamMechanicSummaryResponse;
import com.aitutor.backend.entities.ExamMechanic;
import com.aitutor.backend.enums.ExamMechanicStatus;
import com.aitutor.backend.enums.ExamType;
import com.aitutor.backend.exceptions.ConflictException;
import com.aitutor.backend.exceptions.InvalidRequestException;
import com.aitutor.backend.exceptions.ResourceNotFoundException;
import com.aitutor.backend.mappers.ExamMechanicMapper;
import com.aitutor.backend.repositories.ExamMechanicRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.time.Instant;
import java.util.List;

/**
 * Каталог экзамен-механик (только ADMIN). Управление версиями: создание, список с фильтрами,
 * архивирование (status=ARCHIVED), soft-delete (deleted_at). Версии связываются mechanic_key.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ExamMechanicService {

    private final ExamMechanicRepository examMechanicRepository;
    private final ExamMechanicMapper examMechanicMapper;
    private final ObjectMapper objectMapper;

    /** Создать новую версию механики. Статус по умолчанию — ACTIVE. */
    @Transactional
    public ExamMechanicResponse create(ExamMechanicRequest request) {
        validateForCreate(request);

        ExamMechanic entity = ExamMechanic.builder()
                .mechanicKey(request.getMechanicKey().trim())
                .examType(request.getExamType())
                .examYear(request.getExamYear())
                .examTaskNumber(request.getExamTaskNumber().trim())
                .name(request.getName().trim())
                .mechanic(request.getMechanic())
                .formatVersion(request.getFormatVersion())
                .scoringModel(request.getScoringModel().trim())
                .formatRules(writeJson(request.getFormatRules(), "formatRules"))
                .scoring(writeJson(request.getScoring(), "scoring"))
                .criteria(request.getCriteria())
                .validFromYear(request.getValidFromYear())
                .validToYear(request.getValidToYear())
                .status(request.getStatus() != null ? request.getStatus() : ExamMechanicStatus.ACTIVE)
                .build();

        ExamMechanic saved = examMechanicRepository.save(entity);
        log.info("Created exam mechanic id={} key={} year={}", saved.getId(), saved.getMechanicKey(), saved.getExamYear());
        return examMechanicMapper.toResponse(saved);
    }

    /** Список версий с фильтрами (examType/examYear/status); удалённые не показываем. */
    @Transactional(readOnly = true)
    public List<ExamMechanicSummaryResponse> list(ExamType examType, Integer examYear, ExamMechanicStatus status) {
        Specification<ExamMechanic> spec = (root, query, cb) -> cb.isNull(root.get("deletedAt"));
        if (examType != null) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("examType"), examType));
        }
        if (examYear != null) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("examYear"), examYear));
        }
        if (status != null) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("status"), status));
        }
        Sort sort = Sort.by(Sort.Direction.ASC, "examType")
                .and(Sort.by(Sort.Direction.DESC, "examYear"))
                .and(Sort.by(Sort.Direction.ASC, "examTaskNumber"));
        return examMechanicMapper.toSummaryList(examMechanicRepository.findAll(spec, sort));
    }

    @Transactional(readOnly = true)
    public ExamMechanicResponse getById(Long id) {
        return examMechanicMapper.toResponse(findOrThrow(id));
    }

    /** Архивировать версию: скрыть из выдачи для новых назначений (grandfather для выданных). */
    @Transactional
    public ExamMechanicResponse archive(Long id) {
        ExamMechanic mechanic = findOrThrow(id);
        mechanic.setStatus(ExamMechanicStatus.ARCHIVED);
        ExamMechanic saved = examMechanicRepository.saveAndFlush(mechanic);
        log.info("Archived exam mechanic id={}", id);
        return examMechanicMapper.toResponse(saved);
    }

    /** Мягкое удаление версии (deleted_at); из выдачи пропадает. */
    @Transactional
    public void softDelete(Long id) {
        ExamMechanic mechanic = findOrThrow(id);
        mechanic.setDeletedAt(Instant.now());
        log.info("Soft-deleted exam mechanic id={}", id);
    }

    /**
     * Drop-down: только ACTIVE-механики выбранного examType. Год опционален — если не задан,
     * берём последний ACTIVE-год. Для examType=NONE механики не используются — пустой список.
     */
    @Transactional(readOnly = true)
    public List<ExamMechanicDropdownItem> activeForDropdown(ExamType examType, Integer year) {
        if (examType == null) {
            throw new InvalidRequestException("Параметр examType обязателен");
        }
        if (examType == ExamType.NONE) {
            return List.of();
        }
        Integer targetYear = year != null
                ? year
                : examMechanicRepository.findLatestActiveYear(examType).orElse(null);
        if (targetYear == null) {
            return List.of();
        }
        List<ExamMechanic> mechanics = examMechanicRepository
                .findByExamTypeAndExamYearAndStatusAndDeletedAtIsNullOrderByExamTaskNumberAsc(
                        examType, targetYear, ExamMechanicStatus.ACTIVE);
        return examMechanicMapper.toDropdownList(mechanics);
    }

    private ExamMechanic findOrThrow(Long id) {
        return examMechanicRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Экзамен-механика не найдена: id=" + id));
    }

    private void validateForCreate(ExamMechanicRequest request) {
        // Механика имеет смысл только для EGE/OGE; NONE — «обычное задание» без механики.
        if (request.getExamType() == ExamType.NONE) {
            throw new InvalidRequestException("examType механики должен быть EGE или OGE");
        }
        if (request.getValidToYear() != null && request.getValidToYear() < request.getValidFromYear()) {
            throw new InvalidRequestException("validToYear не может быть меньше validFromYear");
        }
        if (examMechanicRepository.existsByMechanicKeyAndExamYearAndDeletedAtIsNull(
                request.getMechanicKey().trim(), request.getExamYear())) {
            throw new ConflictException("Версия механики уже существует: key=" + request.getMechanicKey().trim()
                    + ", year=" + request.getExamYear());
        }
    }

    private String writeJson(JsonNode node, String field) {
        try {
            return objectMapper.writeValueAsString(node);
        } catch (Exception e) {
            throw new InvalidRequestException(field + ": некорректный JSON");
        }
    }
}
