
package com.banking.banking_transaction_system.exception;

/**
 * Thrown when an admin review operation targets a non-existent registration request ID.
 */
public class RegistrationRequestNotFoundException extends RuntimeException {

    public RegistrationRequestNotFoundException(String message) {
        super(message);
    }
}
