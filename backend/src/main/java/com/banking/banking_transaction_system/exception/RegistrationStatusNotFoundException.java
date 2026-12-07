package com.banking.banking_transaction_system.exception;

public class RegistrationStatusNotFoundException extends RuntimeException {

    public RegistrationStatusNotFoundException() {
        super("Invalid registration status token.");
    }
}