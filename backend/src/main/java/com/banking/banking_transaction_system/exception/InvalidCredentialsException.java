package com.banking.banking_transaction_system.exception;

/**
 * Thrown during login when the supplied email or password is incorrect.
 */
public class InvalidCredentialsException extends RuntimeException {

    public InvalidCredentialsException(String message) {
        super(message);
    }
}