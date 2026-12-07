package com.banking.banking_transaction_system.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.banking.banking_transaction_system.dto.RegistrationStatusRequest;
import com.banking.banking_transaction_system.dto.RegistrationStatusResponse;
import com.banking.banking_transaction_system.service.RegistrationStatusService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth/registration")
public class RegistrationStatusController {

    private final RegistrationStatusService registrationStatusService;

    public RegistrationStatusController(
            RegistrationStatusService registrationStatusService) {
        this.registrationStatusService = registrationStatusService;
    }

    @PostMapping("/status")
    public ResponseEntity<RegistrationStatusResponse> checkStatus(
            @Valid @RequestBody RegistrationStatusRequest request) {

        RegistrationStatusResponse response =
                registrationStatusService.checkStatus(request.getStatusToken());

        return ResponseEntity.ok(response);
    }
}