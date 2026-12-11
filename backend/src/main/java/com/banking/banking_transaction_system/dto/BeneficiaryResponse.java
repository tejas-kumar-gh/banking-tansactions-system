
package com.banking.banking_transaction_system.dto;

import java.time.LocalDateTime;

public class BeneficiaryResponse {

    private final Long beneficiaryId;
    private final String accountNumber;
    private final String nickname;
    private final String status;
    private final LocalDateTime createdAt;

    public BeneficiaryResponse(
            Long beneficiaryId,
            String accountNumber,
            String nickname,
            String status,
            LocalDateTime createdAt) {

        this.beneficiaryId = beneficiaryId;
        this.accountNumber = accountNumber;
        this.nickname = nickname;
        this.status = status;
        this.createdAt = createdAt;
    }

    public Long getBeneficiaryId() {
        return beneficiaryId;
    }

    public String getAccountNumber() {
        return accountNumber;
    }

    public String getNickname() {
        return nickname;
    }

    public String getStatus() {
        return status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
