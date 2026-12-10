package com.banking.banking_transaction_system.dto;

/**
 * Authentication response returning the signed JWT, token scheme, and linked customer ID.
 */
public class LoginResponse {

    private String token;
    private String tokenType;
    private Long customerId;

    public LoginResponse(String token, String tokenType, Long customerId) {
        this.token = token;
        this.tokenType = tokenType;
        this.customerId = customerId;
    }

    public String getToken() {
        return token;
    }

    public String getTokenType() {
        return tokenType;
    }

    public Long getCustomerId() {
        return customerId;
    }
}