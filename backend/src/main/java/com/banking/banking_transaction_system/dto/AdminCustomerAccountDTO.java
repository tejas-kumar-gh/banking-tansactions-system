
package com.banking.banking_transaction_system.dto;

import java.math.BigDecimal;

/**
 * Read-only projection combining customer profile details with an associated
 * account summary for administrative customer listings.
 */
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
