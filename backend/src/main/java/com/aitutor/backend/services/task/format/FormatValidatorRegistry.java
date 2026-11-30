package com.aitutor.backend.services.task.format;

import com.aitutor.backend.exceptions.InvalidRequestException;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Реестр формат-валидаторов по layout из format_rules. */
@Component
public class FormatValidatorRegistry {

    private final Map<String, ExamFormatValidator> byLayout;

    public FormatValidatorRegistry(List<ExamFormatValidator> validators) {
        this.byLayout = validators.stream()
                .collect(Collectors.toMap(ExamFormatValidator::layout, Function.identity()));
    }

    public ExamFormatValidator byLayout(String layout) {
        ExamFormatValidator validator = byLayout.get(layout);
        if (validator == null) {
            throw new InvalidRequestException("Неподдерживаемый layout формата: " + layout);
        }
        return validator;
    }
}
