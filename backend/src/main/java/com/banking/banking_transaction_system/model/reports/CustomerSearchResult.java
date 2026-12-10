
package com.banking.banking_transaction_system.model.reports;

/**
 * Report projection representing a customer match returned by admin report search.
 */
public record CustomerSearchResult(
        Long customerId,
        String fullName,
        String email,
        String phone
) {
}
