package com.banking.banking_transaction_system.dto;

import java.util.List;

import com.banking.banking_transaction_system.model.Transaction;

/**
 * Paginated wrapper containing a slice of {@link Transaction} records and pagination metadata.
 */
public record TransactionPageResponse(
        List<Transaction> content,
        int page,
        int size,
        long totalElements,
        long totalPages) {
}