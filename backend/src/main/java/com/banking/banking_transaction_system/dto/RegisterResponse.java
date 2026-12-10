
package com.banking.banking_transaction_system.dto;

/**
 * Registration submission response containing the initial approval status and a
 * lookup token for tracking review progress.
 */
public class RegisterResponse {

    private final String message;
    private final String status;
    private final String statusToken;

    public RegisterResponse(
            String message,
            String status,
            String statusToken) {

        this.message = message;
        this.status = status;
        this.statusToken = statusToken;
    }

    public String getMessage() {
        return message;
    }

    public String getStatus() {
        return status;
    }

    public String getStatusToken() {
        return statusToken;
    }
}
