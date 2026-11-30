package com.aitutor.backend.security;

import com.aitutor.backend.entities.User;
import com.aitutor.backend.enums.UserRole;
import lombok.Getter;
import lombok.NonNull;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;

public class CustomUserDetails implements UserDetails {

    @Getter
    private final Long id;
    private final String username;
    private final String password;

    private final Collection<? extends GrantedAuthority> authorities;

    public CustomUserDetails(User user) {
        this(user.getId(), user.getUserName(), user.getPassword(), user.getRole());
    }

    /**
     * Лёгкий вариант без обращения к БД: id и роль берутся из claims "userId"/"role"
     * access-токена. password не заполняется (нужен только при проверке учёных данных,
     * которая идёт через AuthService напрямую по username).
     */
    public CustomUserDetails(Long id, String username, UserRole role) {
        this(id, username, null, role);
    }

    private CustomUserDetails(Long id, String username, String password, UserRole role) {
        this.id = id;
        this.username = username;
        this.password = password;
        this.authorities = buildAuthorities(role);
    }

    /**
     * ADMIN — надмножество TEACHER: помимо ROLE_ADMIN выдаём ROLE_TEACHER, чтобы все
     * существующие матчеры hasRole("TEACHER") (банк заданий, курсы, /teacher/**) пускали админа.
     * Это эквивалент RoleHierarchy ADMIN > TEACHER на уровне выдаваемых authorities
     * (hasRole() в authorizeHttpRequests не консультируется с RoleHierarchy).
     */
    private static Collection<? extends GrantedAuthority> buildAuthorities(UserRole role) {
        if (role == UserRole.ADMIN) {
            return List.of(
                    new SimpleGrantedAuthority("ROLE_ADMIN"),
                    new SimpleGrantedAuthority("ROLE_TEACHER")
            );
        }
        return List.of(new SimpleGrantedAuthority("ROLE_" + role.name()));
    }

    @Override
    public @NonNull Collection<? extends GrantedAuthority> getAuthorities() {
        return authorities;
    }

    @Override
    public String getPassword() {
        return password;
    }

    @Override
    public @NonNull String getUsername() {
        return username;
    }
}
