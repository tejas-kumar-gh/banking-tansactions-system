
package com.banking.banking_transaction_system.dto;

import java.time.LocalDateTime;

/**
 * Response returned after an administrator approves or rejects a registration request.
 */
public class RegistrationReviewResponse {

    private final Long requestId;
    private final String status;
    private final String message;
    private final LocalDateTime reviewedAt;

    public RegistrationReviewResponse(
            Long requestId,
            String status,
            String message,
            LocalDateTime reviewedAt) {

        this.requestId = requestId;
        this.status = status;
        this.message = message;
        this.reviewedAt = reviewedAt;
    }

    public Long getRequestId() {
        return requestId;
    }

    public String getStatus() {
        return status;
    }

    public String getMessage() {
        return message;
    }

    public LocalDateTime getReviewedAt() {
        return reviewedAt;
    }
}
