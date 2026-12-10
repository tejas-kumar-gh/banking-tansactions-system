
package com.banking.banking_transaction_system.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;

import com.banking.banking_transaction_system.security.JwtAuthenticationFilter;

/**
 * Configures stateless JWT-based HTTP security, role-based access rules,
 * and the {@link JwtAuthenticationFilter} in the Spring Security filter chain.
 */
@Configuration
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
    }

    /**
     * Builds the HTTP security filter chain with stateless sessions, public auth/health
     * routes, admin-restricted endpoints, and JWT bearer authentication.
     */
    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {

        http
            // Disable CSRF and server sessions because authentication relies on stateless JWT headers.
            .csrf(csrf -> csrf.disable())
            .sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            // Return 401 Unauthorized directly for REST clients instead of redirecting to a login form.
            .exceptionHandling(exception -> exception.authenticationEntryPoint(
                new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
            .authorizeHttpRequests(auth -> auth
                // Allow unauthenticated access to registration, login, status checks, and health probes.
                .requestMatchers(HttpMethod.POST,
                    "/api/auth/register",
                    "/api/auth/login",
                    "/api/auth/registration/status")
                .permitAll()
                .requestMatchers("/api/health/**").permitAll()
                // Restrict administrative account status changes, dashboards, reports, and approvals to ADMIN.
                .requestMatchers(HttpMethod.PATCH, "/api/accounts/*/status")
                .hasRole("ADMIN")
                .requestMatchers("/api/admin/dashboard/**")
                .hasRole("ADMIN")
                .requestMatchers("/api/admin/reports/**")
                .hasRole("ADMIN")
                .requestMatchers("/api/admin/customers/**")
                .hasRole("ADMIN")
                .requestMatchers("/api/admin/registrations/**")
                .hasRole("ADMIN")
                .anyRequest().authenticated())
            // Validate JWT tokens before Spring's standard UsernamePasswordAuthenticationFilter runs.
            .addFilterBefore(
                jwtAuthenticationFilter,
                UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}
