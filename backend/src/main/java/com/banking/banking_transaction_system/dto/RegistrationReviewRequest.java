
package com.banking.banking_transaction_system.dto;

/**
 * Request payload carrying an optional rejection reason when an admin reviews a registration.
 */
public class RegistrationReviewRequest {

    private String rejectionReason;

    public String getRejectionReason() {
        return rejectionReason;
    }

    public void setRejectionReason(String rejectionReason) {
        this.rejectionReason = rejectionReason;
    }
}
