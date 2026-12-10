
package com.banking.banking_transaction_system.exception;

/**
 * Thrown when an admin attempts to approve or reject a registration request
 * that is no longer in {@code PENDING} state.
 */
public class RegistrationAlreadyReviewedException extends RuntimeException {

    public RegistrationAlreadyReviewedException(String message) {
        super(message);
    }
}
