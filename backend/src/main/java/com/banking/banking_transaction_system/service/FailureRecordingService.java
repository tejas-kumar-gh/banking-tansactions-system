
package com.banking.banking_transaction_system.service;

import java.math.BigDecimal;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.banking.banking_transaction_system.repository.TransactionRepository;
import com.banking.banking_transaction_system.repository.FailedTransactionRepository;
import com.banking.banking_transaction_system.repository.TransactionAuditRepository;

/**
 * Persists failed transaction records, failure diagnostics, and audit entries in an
 * independent database transaction so failure history survives outer rollbacks.
 */
@Service
public class FailureRecordingService {

    private final TransactionRepository transactionRepository;
    private final FailedTransactionRepository failedTransactionRepository;
    private final TransactionAuditRepository transactionAuditRepository;

    public FailureRecordingService(
            TransactionRepository transactionRepository,
            FailedTransactionRepository failedTransactionRepository,
            TransactionAuditRepository transactionAuditRepository) {

        this.transactionRepository = transactionRepository;
        this.failedTransactionRepository = failedTransactionRepository;
        this.transactionAuditRepository = transactionAuditRepository;
    }

    /**
     * Saves the {@code FAILED} transaction, its failure reason, and audit trail in a
     * brand-new transaction ({@code REQUIRES_NEW}) unaffected by the caller's rollback.
     */
    // REQUIRES_NEW opens an isolated transaction so failed-attempt logs commit even when the business transaction rolls back.
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void recordFailure(
            String transactionId,
            String idempotencyKey,
            Long sourceAccountId,
            Long destinationAccountId,
            BigDecimal amount,
            String transactionType,
            String failureReason,
            String errorCategory) {

        transactionRepository.save(
                transactionId,
                idempotencyKey,
                sourceAccountId,
                destinationAccountId,
                amount,
                transactionType,
                "FAILED"
        );

        failedTransactionRepository.save(
                transactionId,
                failureReason,
                errorCategory
        );

        transactionAuditRepository.save(
                transactionId,
                "FAILED",
                failureReason
        );
    }
}
