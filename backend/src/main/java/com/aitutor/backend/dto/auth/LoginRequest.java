package com.aitutor.backend.dto.auth;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

@Data
@AllArgsConstructor
@Builder
public class LoginRequest {
    /** Идентификатор входа: логин или email (см. findActiveByUserNameOrEmail). */
    @NotBlank(message = "Логин или email обязательны")
    private String userName;

    @NotBlank(message = "Пароль обязателен")
    private String password;
}