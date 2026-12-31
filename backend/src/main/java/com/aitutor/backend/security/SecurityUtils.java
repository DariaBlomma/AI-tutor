package com.aitutor.backend.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

/**
 * Утилиты доступа к текущему аутентифицированному пользователю.
 * Прецедент чтения SecurityContext напрямую — AudioFileService/ImageFileService.
 */
public final class SecurityUtils {

    private SecurityUtils() {
    }

    /** Есть ли у текущего пользователя роль ADMIN (CustomUserDetails выдаёт её только админу). */
    public static boolean isAdmin() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null) {
            return false;
        }
        return auth.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch("ROLE_ADMIN"::equals);
    }
}
