
package com.banking.banking_transaction_system.exception;

/**
 * Thrown at login when a registered user's request is still {@code PENDING} or
 * has been {@code REJECTED}, carrying the current approval status for the client UI.
 */
public class RegistrationNotApprovedException extends RuntimeException {

    private final String approvalStatus;

    public RegistrationNotApprovedException(
            String approvalStatus,
            String message) {

        super(message);
        this.approvalStatus = approvalStatus;
    }

    public String getApprovalStatus() {
        return approvalStatus;
    }
}
