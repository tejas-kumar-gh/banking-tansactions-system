
package com.banking.banking_transaction_system.dto;

import java.math.BigDecimal;

public record AdminCustomerAccountDTO(
        Long customerId,
        String fullName,
        String email,
        String phone,
        String accountNumber,
        BigDecimal balance,
        String accountStatus
) {
}
