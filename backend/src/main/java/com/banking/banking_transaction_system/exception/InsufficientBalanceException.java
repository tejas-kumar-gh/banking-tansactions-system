
package com.banking.banking_transaction_system.
exception;

/**
 * Thrown when a withdrawal or transfer exceeds the source account's available balance.
 */
public class InsufficientBalanceException extends RuntimeException {

    public InsufficientBalanceException(String message) {
        super(message);
    }
}
