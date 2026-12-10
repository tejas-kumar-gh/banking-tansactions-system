
package com.banking.banking_transaction_system.exception;

/**
 * Thrown when a customer record cannot be found by ID or email.
 */
public class CustomerNotFoundException extends RuntimeException {

    public CustomerNotFoundException(String message) {
        super(message);
    }
}
