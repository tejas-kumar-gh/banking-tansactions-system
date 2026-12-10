
package com.banking.banking_transaction_system.dto;

import java.time.LocalDateTime;

/**
 * Pending registration summary displayed in the admin approval queue.
 */
public class RegistrationApprovalResponse {

    private final Long requestId;
    private final Long customerId;
    private final String fullName;
    private final String email;
    private final String phone;
    private final String status;
    private final LocalDateTime requestedAt;

    public RegistrationApprovalResponse(
            Long requestId,
            Long customerId,
            String fullName,
            String email,
            String phone,
            String status,
            LocalDateTime requestedAt) {

        this.requestId = requestId;
        this.customerId = customerId;
        this.fullName = fullName;
        this.email = email;
        this.phone = phone;
        this.status = status;
        this.requestedAt = requestedAt;
    }

    public Long getRequestId() {
        return requestId;
    }

    public Long getCustomerId() {
        return customerId;
    }

    public String getFullName() {
        return fullName;
    }

    public String getEmail() {
        return email;
    }

    public String getPhone() {
        return phone;
    }

    public String getStatus() {
        return status;
    }

    public LocalDateTime getRequestedAt() {
        return requestedAt;
    }
}
