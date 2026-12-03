
package com.banking.banking_transaction_system.model.reports;

public record CustomerSearchResult(
        Long customerId,
        String fullName,
        String email,
        String phone
) {
}
