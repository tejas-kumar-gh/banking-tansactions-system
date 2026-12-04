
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

@Configuration
public class SecurityConfig {

        private final JwtAuthenticationFilter jwtAuthenticationFilter;

        public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter) {
                this.jwtAuthenticationFilter = jwtAuthenticationFilter;
        }

        @Bean
        public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {

                http
                                .csrf(csrf -> csrf.disable())
                                .sessionManagement(session -> session
                                                .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                                .exceptionHandling(exception -> exception.authenticationEntryPoint(
                                                new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
                                
.authorizeHttpRequests(auth -> auth
        .requestMatchers(HttpMethod.POST,
                "/api/auth/register",
                "/api/auth/login")
        .permitAll()
        .requestMatchers("/api/health/**").permitAll()
        .requestMatchers(HttpMethod.PATCH, "/api/accounts/*/status")
        .hasRole("ADMIN")
        .requestMatchers("/api/admin/dashboard/**")
.hasRole("ADMIN")
        .requestMatchers("/api/admin/reports/**")
        .hasRole("ADMIN")
        .requestMatchers("/api/admin/customers/**")
.hasRole("ADMIN")
        .anyRequest().authenticated())

                                .addFilterBefore(
                                                jwtAuthenticationFilter,
                                                UsernamePasswordAuthenticationFilter.class);

                return http.build();
        }
}
