package com.banking.banking_transaction_system.dto;

import java.time.LocalDateTime;

/**
 * Public registration status details returned to an applicant checking their review outcome.
 */
public class RegistrationStatusResponse {

    private final String status;
    private final LocalDateTime requestedAt;
    private final LocalDateTime reviewedAt;
    private final String rejectionReason;
    private final String message;

    public RegistrationStatusResponse(
            String status,
            LocalDateTime requestedAt,
            LocalDateTime reviewedAt,
            String rejectionReason,
            String message) {

        this.status = status;
        this.requestedAt = requestedAt;
        this.reviewedAt = reviewedAt;
        this.rejectionReason = rejectionReason;
        this.message = message;
    }

    public String getStatus() {
        return status;
    }

    public LocalDateTime getRequestedAt() {
        return requestedAt;
    }

    public LocalDateTime getReviewedAt() {
        return reviewedAt;
    }

    public String getRejectionReason() {
        return rejectionReason;
    }

    public String getMessage() {
        return message;
    }
}