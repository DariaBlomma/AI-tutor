package com.aitutor.backend.configs;

import com.aitutor.backend.security.JwtAuthenticationFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.ArrayList;
import java.util.List;

@Configuration
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthFilter;
    private final AppConfig appConfig;

    @Bean("passwordEncoder")
    @Profile("dev")
    public PasswordEncoder devPasswordEncoder() {
        return new PasswordEncoder() {
            @Override
            public String encode(CharSequence rawPassword) {
                return rawPassword.toString();
            }

            @Override
            public boolean matches(CharSequence rawPassword, String encodedPassword) {
                return rawPassword.toString().equals(encodedPassword);
            }
        };
    }
    @Bean("passwordEncoder")
    @Profile("prod")
    public PasswordEncoder prodPasswordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .csrf(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
                )
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/auth/**").permitAll()
                        .requestMatchers("/actuator/health").permitAll()
                        // Метрики для Prometheus: скрейп только из docker-сети,
                        // снаружи /api/actuator/** кроме health закрывает nginx.
                        .requestMatchers("/actuator/prometheus").permitAll()

                        // Админский раздел (каталог экзамен-механик и т.п.) — только ADMIN.
                        .requestMatchers("/admin/**").hasRole("ADMIN")

                        // Курсы — полностью закрытая зона учителя
                        .requestMatchers("/courses/**").hasRole("TEACHER")

                        // Библиотека блоков теории (переиспользуются в уроках) — тоже зона учителя
                        .requestMatchers("/theory/**").hasRole("TEACHER")

                        // Банк заданий и темы: читать может только учитель. Ученик получает
                        // контент назначенных работ через /student/work/** (без correctAnswer).
                        // Грам-типы: читать — учителю; создавать/менять справочник — только админ.
                        .requestMatchers("/tasks/**", "/topics/**").hasRole("TEACHER")
                        .requestMatchers(HttpMethod.GET, "/task-types/**").authenticated()
                        .requestMatchers("/task-types/**").hasRole("ADMIN")

                        // Зона учителя доступна и админу (ADMIN — надмножество TEACHER).
                        .requestMatchers("/teacher/**").hasAnyRole("TEACHER", "ADMIN")
                        .requestMatchers("/student/**").hasRole("STUDENT")

                        // Словари учителя: список и создание словариков на странице урока;
                        // админ видит все словари (надмножество учителя).
                        // Каталог учебного контента (/catalog/**) читается обеими ролями —
                        // попадает под anyRequest().authenticated().
                        .requestMatchers("/vocabularies/**").hasAnyRole("TEACHER", "ADMIN")

                        // Загруженные аудиофайлы: заливать, читать метаданные и удалять может только учитель;
                        // воспроизведение (/audio/files/{id}) — любой аутентифицированный, доступ к конкретному
                        // файлу проверяет AudioFileService (ученик — только аудио назначенного задания).
                        .requestMatchers("/audio/files/upload", "/audio/files/*/meta").hasRole("TEACHER")
                        .requestMatchers(HttpMethod.DELETE, "/audio/files/*").hasRole("TEACHER")
                        .requestMatchers("/audio/**").authenticated()

                        // Загруженные картинки: те же правила, что и у аудио (ImageFileService).
                        .requestMatchers("/image/files/upload", "/image/files/*/meta").hasRole("TEACHER")
                        .requestMatchers(HttpMethod.DELETE, "/image/files/*").hasRole("TEACHER")
                        .requestMatchers("/image/**").authenticated()
                        .anyRequest().authenticated()
                )
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED))
                )
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public UrlBasedCorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();

        List<String> allowedOrigins = new ArrayList<>();

        if (appConfig.getFrontendBaseUrl() != null && !appConfig.getFrontendBaseUrl().isEmpty()) {
            allowedOrigins.add(appConfig.getFrontendBaseUrl());
        }

        // Фронт на сервере (funnel-адрес ts.net): origins приходят через
        // env CORS_ALLOWED_ORIGINS через запятую — см. AppConfig.corsAllowedOrigins
        if (appConfig.getCorsAllowedOrigins() != null && !appConfig.getCorsAllowedOrigins().isEmpty()) {
            for (String origin : appConfig.getCorsAllowedOrigins().split(",")) {
                String trimmed = origin.trim();
                if (!trimmed.isEmpty()) {
                    allowedOrigins.add(trimmed);
                }
            }
        }

        allowedOrigins.add("http://localhost:5173");

        configuration.setAllowedOrigins(allowedOrigins);
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"));
        configuration.setAllowedHeaders(List.of("*"));

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}