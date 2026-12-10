
package com.banking.banking_transaction_system.model.reports;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Detailed customer transaction report row joining account numbers and failure metadata.
 */
public record CustomerTransactionReport(
        String transactionId,
        LocalDateTime transactionDate,
        String transactionType,
        BigDecimal amount,
        String transactionStatus,
        String sourceAccountNumber,
        String destinationAccountNumber,
        String failureReason,
        String errorCategory
) {
}
