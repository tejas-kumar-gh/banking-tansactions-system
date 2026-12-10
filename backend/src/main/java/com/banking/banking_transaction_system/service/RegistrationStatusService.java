package com.banking.banking_transaction_system.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;

import org.springframework.stereotype.Service;

import com.banking.banking_transaction_system.dto.RegistrationStatusResponse;
import com.banking.banking_transaction_system.exception.RegistrationStatusNotFoundException;
import com.banking.banking_transaction_system.repository.RegistrationRequestRepository;

/**
 * Service allowing unauthenticated applicants to check their registration approval
 * status by hashing and matching their one-time status token.
 */
@Service
public class RegistrationStatusService {

    private final RegistrationRequestRepository registrationRequestRepository;

    public RegistrationStatusService(
            RegistrationRequestRepository registrationRequestRepository) {
        this.registrationRequestRepository = registrationRequestRepository;
    }

    /**
     * Hashes the raw {@code statusToken} with SHA-256 and looks up the corresponding
     * registration decision.
     */
    public RegistrationStatusResponse checkStatus(String statusToken) {

        if (statusToken == null || statusToken.isBlank()) {
            throw new IllegalArgumentException("Status token is required.");
        }

        String tokenHash = hashToken(statusToken.trim());

        return registrationRequestRepository
                .findStatusByTokenHash(tokenHash)
                .orElseThrow(RegistrationStatusNotFoundException::new);
    }

    private String hashToken(String token) {

        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");

            byte[] hash = digest.digest(
                    token.getBytes(StandardCharsets.UTF_8)
            );

            return HexFormat.of().formatHex(hash);

        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("Unable to process registration token.", ex);
        }
    }
}