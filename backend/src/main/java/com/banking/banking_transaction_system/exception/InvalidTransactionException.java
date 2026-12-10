
package com.banking.banking_transaction_system.exception;

/**
 * Thrown when a transaction violates business rules (such as non-positive amounts
 * or transferring to the same account).
 */
public class InvalidTransactionException extends RuntimeException {

    public InvalidTransactionException(String message) {
        super(message);
    }
}
