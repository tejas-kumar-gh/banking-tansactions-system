
package com.banking.banking_transaction_system.model.reports;

/**
 * Aggregated failure report grouping failed transactions by failure reason and error category.
 */
public record FailedTransactionReport(
        String failureReason,
        String errorCategory,
        Long failedCount
) {
}
