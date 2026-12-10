
package com.banking.banking_transaction_system.service;

import java.math.BigDecimal;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.function.Supplier;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;

import com.banking.banking_transaction_system.model.Account;

/**
 * Asynchronous orchestration layer that dispatches banking transactions onto a
 * bounded {@link ExecutorService}, tracks per-task duration, and classifies outcomes
 * for {@link PerformanceMetricsCollector}.
 */
@Service
public class TransactionProcessingService {

    private final ExecutorService transactionExecutor;
    private final TransactionService transactionService;
    private final PerformanceMetricsCollector metricsCollector;

    public TransactionProcessingService(
            @Qualifier("transactionExecutor") ExecutorService transactionExecutor,
            TransactionService transactionService,
            PerformanceMetricsCollector metricsCollector) {

        this.transactionExecutor = transactionExecutor;
        this.transactionService = transactionService;
        this.metricsCollector = metricsCollector;
    }

    // Executes a transactional task asynchronously on the supplied pool and records outcome metrics.
    private <T> CompletableFuture<T> submit(
            Supplier<T> task,
            ExecutorService executor) {

        metricsCollector.recordSubmitted();

        return CompletableFuture.supplyAsync(() -> {

            long startTime = System.nanoTime();

            metricsCollector.recordResourceUsage();

            try {
                T result = task.get();

                long duration = System.nanoTime() - startTime;
                metricsCollector.recordSuccess(duration);

                return result;

            } catch (RuntimeException ex) {

                long duration = System.nanoTime() - startTime;
                String exceptionName = ex.getClass().getSimpleName();

                // Separate business rejections (e.g., insufficient funds) from invalid inputs and system errors.
                if (exceptionName.equals("InsufficientBalanceException")) {
                    metricsCollector.recordBusinessFailure(duration);

                } else if (
                        exceptionName.equals("InvalidTransactionException")
                        || exceptionName.equals("AccountNotFoundException")
                        || exceptionName.equals("InactiveAccountException")
                        || exceptionName.equals("DuplicateTransactionException")
                        || exceptionName.equals("AccessDeniedException")) {

                    metricsCollector.recordRejected(duration);

                } else {
                    metricsCollector.recordTechnicalFailure(duration);
                }

                throw ex;

            } finally {
                metricsCollector.recordResourceUsage();
            }

        }, executor);
    }

    private <T> CompletableFuture<T> submit(Supplier<T> task) {
        return submit(task, transactionExecutor);
    }

    /**
     * Submits an asynchronous deposit on the shared {@code transactionExecutor} pool.
     */
    public CompletableFuture<Account> processDeposit(
            String accountNumber, BigDecimal amount, Long customerId) {

        // Generate a fresh idempotency key per async submission.
        String idempotencyKey = UUID.randomUUID().toString();

        return submit(() -> transactionService.deposit(
                accountNumber, amount, idempotencyKey, customerId));
    }

    /**
     * Submits an asynchronous deposit onto a custom {@link ExecutorService} (used by benchmarks).
     */
    public CompletableFuture<Account> processDeposit(
            String accountNumber,
            BigDecimal amount,
            Long customerId,
            ExecutorService executor) {

        String idempotencyKey = UUID.randomUUID().toString();

        return submit(() -> transactionService.deposit(
                accountNumber, amount, idempotencyKey, customerId), executor);
    }

    /**
     * Submits an asynchronous withdrawal onto the shared {@code transactionExecutor} pool.
     */
    public CompletableFuture<Account> processWithdrawal(
            String accountNumber, BigDecimal amount, Long customerId) {

        String idempotencyKey = UUID.randomUUID().toString();

        return submit(() -> transactionService.withdraw(
                accountNumber, amount, idempotencyKey, customerId));
    }

    /**
     * Submits an asynchronous fund transfer onto the shared {@code transactionExecutor} pool.
     */
    public CompletableFuture<Map<String, Account>> processTransfer(
            String fromAccountNumber,
            String toAccountNumber,
            BigDecimal amount,
            Long customerId) {

        String idempotencyKey = UUID.randomUUID().toString();

        return submit(() -> transactionService.transfer(
                fromAccountNumber, toAccountNumber, amount,
                idempotencyKey, customerId));
    }
}
