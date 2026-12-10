
package com.banking.banking_transaction_system.model.reports;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Daily aggregated transaction volume broken down into deposits, withdrawals, and transfers.
 */
public record DailyTransactionReport(
        LocalDate transactionDate,
        BigDecimal depositAmount,
        BigDecimal withdrawalAmount,
        BigDecimal transferAmount
) {
}
