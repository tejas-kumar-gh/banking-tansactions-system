package com.banking.banking_transaction_system.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.banking.banking_transaction_system.dto.RegistrationStatusRequest;
import com.banking.banking_transaction_system.dto.RegistrationStatusResponse;
import com.banking.banking_transaction_system.service.RegistrationStatusService;

import jakarta.validation.Valid;

/**
 * Public REST controller allowing applicants to poll their registration decision
 * using the one-time status token issued during registration.
 */
@RestController
@RequestMapping("/api/auth/registration")
public class RegistrationStatusController {

    private final RegistrationStatusService registrationStatusService;

    public RegistrationStatusController(
            RegistrationStatusService registrationStatusService) {
        this.registrationStatusService = registrationStatusService;
    }

    /**
     * Looks up registration approval status using the token in the request body
     * (uses POST so the sensitive token does not appear in URL query logs).
     */
    @PostMapping("/status")
    public ResponseEntity<RegistrationStatusResponse> checkStatus(
            @Valid @RequestBody RegistrationStatusRequest request) {

        RegistrationStatusResponse response =
                registrationStatusService.checkStatus(request.getStatusToken());

        return ResponseEntity.ok(response);
    }
}