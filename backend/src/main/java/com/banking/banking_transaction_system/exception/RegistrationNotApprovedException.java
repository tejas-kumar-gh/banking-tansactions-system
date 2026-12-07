
package com.banking.banking_transaction_system.exception;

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
