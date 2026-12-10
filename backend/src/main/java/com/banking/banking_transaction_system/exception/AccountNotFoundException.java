
package com.banking.banking_transaction_system.exception;

/**
 * Thrown when a requested bank account number does not exist.
 */
public class AccountNotFoundException extends RuntimeException {

    public AccountNotFoundException(String message) {
        super(message);
    }
}
