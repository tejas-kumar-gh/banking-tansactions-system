
package com.banking.banking_transaction_system.model.reports;

public record FailedTransactionReport(
        String failureReason,
        String errorCategory,
        Long failedCount
) {
}
