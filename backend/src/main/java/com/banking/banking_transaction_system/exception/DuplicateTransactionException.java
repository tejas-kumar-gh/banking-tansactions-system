
package com.banking.banking_transaction_system.exception;

/**
 * Thrown when a transaction is submitted with an idempotency reference number
 * that has already been processed.
 */
public class DuplicateTransactionException extends RuntimeException {

    public DuplicateTransactionException(String message) {
        super(message);
    }
}
