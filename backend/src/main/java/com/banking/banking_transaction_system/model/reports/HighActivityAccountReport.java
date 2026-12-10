
package com.banking.banking_transaction_system.model.reports;

import java.math.BigDecimal;

/**
 * Report entry identifying accounts whose transaction count exceeds the activity threshold.
 */
public record HighActivityAccountReport(
        Long accountId,
        String accountNumber,
        String customerName,
        Long transactionCount,
        BigDecimal totalAmount
) {
}
