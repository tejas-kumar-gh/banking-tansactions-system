
package com.banking.banking_transaction_system.security;

public class AuthenticatedUser {

    private final Long customerId;
    private final String email;

    public AuthenticatedUser(Long customerId, String email) {
        this.customerId = customerId;
        this.email = email;
    }

    public Long getCustomerId() {
        return customerId;
    }

    public String getEmail() {
        return email;
    }
}
