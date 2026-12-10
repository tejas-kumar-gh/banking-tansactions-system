
package com.banking.banking_transaction_system.security;

/**
 * Immutable security principal stored in Spring Security's {@code Authentication}
 * after JWT validation, identifying the logged-in user and linked customer.
 */
public class AuthenticatedUser {

    private final Long userId;
    private final Long customerId;
    private final String email;

    /**
     * Creates an authenticated principal with user ID, customer ID, and email.
     */
    public AuthenticatedUser(Long userId, Long customerId, String email) {
        this.userId = userId;
        this.customerId = customerId;
        this.email = email;
    }

    /**
     * Convenience constructor omitting {@code userId} for backward compatibility in tests.
     */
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
