
package com.banking.banking_transaction_system.security;

public class AuthenticatedUser {

    private final Long userId;
    private final Long customerId;
    private final String email;

    public AuthenticatedUser(Long userId, Long customerId, String email) {
        this.userId = userId;
        this.customerId = customerId;
        this.email = email;
    }

    // Backward compatibility for existing tests and code
    public AuthenticatedUser(Long customerId, String email) {
        this.userId = null;
        this.customerId = customerId;
        this.email = email;
    }

    public Long getUserId() {
        return userId;
    }

    public Long getCustomerId() {
        return customerId;
    }

    public String getEmail() {
        return email;
    }
}
