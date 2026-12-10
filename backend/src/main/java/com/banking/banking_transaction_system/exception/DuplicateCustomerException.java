package com.banking.banking_transaction_system.exception;

/**
 * Thrown when registering or creating a customer with an email that already exists.
 */
public class DuplicateCustomerException extends RuntimeException {

    public DuplicateCustomerException(String message) {
        super(message);
    }
}