
package com.banking.banking_transaction_system.model.reports;

import java.math.BigDecimal;

/**
 * Report entry ranking top accounts by total transaction volume.
 */
public record TopAccountReport(
        Long accountId,
        String accountNumber,
        String customerName,
        Long transactionCount,
        BigDecimal totalAmount
) {
}
