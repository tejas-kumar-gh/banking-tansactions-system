package com.banking.banking_transaction_system.dto;

/**
 * Request payload containing the opaque status token used to check registration progress.
 */
public class RegistrationStatusRequest {

    private String statusToken;

    public String getStatusToken() {
        return statusToken;
    }

    public void setStatusToken(String statusToken) {
        this.statusToken = statusToken;
    }
}