
package com.banking.banking_transaction_system.model.reports;

import java.math.BigDecimal;

public record HighActivityAccountReport(
        Long accountId,
        String accountNumber,
        String customerName,
        Long transactionCount,
        BigDecimal totalAmount
) {
}
