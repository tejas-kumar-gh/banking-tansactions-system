
package com.banking.banking_transaction_system.exception;

/**
 * Thrown when an operation targets an account whose status is {@code INACTIVE} or {@code BLOCKED}.
 */
public class InactiveAccountException extends RuntimeException {

    public InactiveAccountException(String message) {
        super(message);
    }
}
