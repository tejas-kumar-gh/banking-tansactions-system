
package com.banking.banking_transaction_system.dto;

public class AddBeneficiaryRequest {

    private String accountNumber;
    private String nickname;

    public String getAccountNumber() {
        return accountNumber;
    }

    public void setAccountNumber(String accountNumber) {
        this.accountNumber = accountNumber;
    }

    public String getNickname() {
        return nickname;
    }

    public void setNickname(String nickname) {
        this.nickname = nickname;
    }
}
