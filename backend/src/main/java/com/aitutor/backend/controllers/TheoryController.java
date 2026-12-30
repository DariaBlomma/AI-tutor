package com.aitutor.backend.controllers;

import com.aitutor.backend.dto.theory.TheoryBlockRequest;
import com.aitutor.backend.dto.theory.TheoryBlockResponse;
import com.aitutor.backend.security.CustomUserDetails;
import com.aitutor.backend.services.theory.TheoryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Библиотека блоков теории учителя. Запись и чтение — только учитель:
 * путь закрывается матчером /theory/** → hasRole("TEACHER") в SecurityConfig.
 */
@RestController
@RequestMapping("/theory")
@RequiredArgsConstructor
public class TheoryController {

    private final TheoryService theoryService;

    @GetMapping
    public List<TheoryBlockResponse> list(@AuthenticationPrincipal CustomUserDetails userDetails) {
        return theoryService.list(userDetails.getId());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TheoryBlockResponse create(@Valid @RequestBody TheoryBlockRequest request,
                                      @AuthenticationPrincipal CustomUserDetails userDetails) {
        return theoryService.create(request, userDetails.getId());
    }

    @PutMapping("/{id}")
    public TheoryBlockResponse update(@PathVariable Long id,
                                      @Valid @RequestBody TheoryBlockRequest request,
                                      @AuthenticationPrincipal CustomUserDetails userDetails) {
        return theoryService.update(id, request, userDetails.getId());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, @AuthenticationPrincipal CustomUserDetails userDetails) {
        theoryService.delete(id, userDetails.getId());
    }
}
