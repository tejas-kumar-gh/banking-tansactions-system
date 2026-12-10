
package com.banking.banking_transaction_system.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.banking.banking_transaction_system.dto.LoginRequest;
import com.banking.banking_transaction_system.dto.LoginResponse;
import com.banking.banking_transaction_system.dto.RegisterRequest;
import com.banking.banking_transaction_system.dto.RegisterResponse;
import com.banking.banking_transaction_system.service.AuthService;

/**
 * Public authentication REST controller for customer registration and JWT login
 * under {@code /api/auth}.
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    /**
     * Submits a new customer registration request (created in {@code PENDING} approval state).
     */
    @PostMapping("/register")
    public ResponseEntity<RegisterResponse> register(
            @RequestBody RegisterRequest request) {

        RegisterResponse response = authService.register(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    /**
     * Authenticates user credentials and returns a signed Bearer JWT on success.
     */
    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @RequestBody LoginRequest request) {

        LoginResponse response = authService.login(request);

        return ResponseEntity.ok(response);
    }
}
