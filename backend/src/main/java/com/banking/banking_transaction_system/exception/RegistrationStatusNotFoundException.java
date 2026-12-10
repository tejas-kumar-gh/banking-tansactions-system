package com.banking.banking_transaction_system.exception;

/**
 * Thrown when a registration status lookup token does not match any stored request.
 */
public class RegistrationStatusNotFoundException extends RuntimeException {

    public RegistrationStatusNotFoundException() {
        super("Invalid registration status token.");
    }
}