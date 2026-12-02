
package com.banking.banking_transaction_system.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.banking.banking_transaction_system.model.PerformanceMetrics;
import com.banking.banking_transaction_system.repository.PerformanceTestRepository;

@Service
public class PerformanceTestRunner {

    private final TransactionProcessingService processingService;
    private final PerformanceMetricsCollector metricsCollector;
    private final PerformanceTestRepository performanceTestRepository;

    @Value("${banking.performance.batch-size:500}")
    private int batchSize;

    private record TestAccount(String accountNumber, Long customerId) {}

    private final List<TestAccount> testAccounts = List.of(
            new TestAccount("ACC1001", 1L),
            new TestAccount("ACC1002", 1L),
            new TestAccount("ACC1003", 2L),
            new TestAccount("ACC1004", 2L),
            new TestAccount("ACC1005", 3L)
    );

    public PerformanceTestRunner(
            TransactionProcessingService processingService,
            PerformanceMetricsCollector metricsCollector,
            PerformanceTestRepository performanceTestRepository) {

        this.processingService = processingService;
        this.metricsCollector = metricsCollector;
        this.performanceTestRepository = performanceTestRepository;
    }

    public synchronized PerformanceMetrics runDepositBenchmark(
            int transactionCount,
            int workerThreads) {

        if (transactionCount <= 0) {
            throw new IllegalArgumentException(
                    "Transaction count must be greater than zero");
        }

        if (workerThreads != 1
                && workerThreads != 5
                && workerThreads != 10
                && workerThreads != 20) {
            throw new IllegalArgumentException(
                    "Worker threads must be 1, 5, 10, or 20");
        }

        if (batchSize <= 0) {
            throw new IllegalStateException(
                    "Performance batch size must be greater than zero");
        }

        ExecutorService benchmarkExecutor =
                Executors.newFixedThreadPool(workerThreads);

        LocalDateTime startedAt = LocalDateTime.now();

        try {
            metricsCollector.startRun(benchmarkExecutor);

            BigDecimal amount = new BigDecimal("1.00");

            List<CompletableFuture<Void>> tasks =
                    new ArrayList<>(batchSize);

            for (int i = 0; i < transactionCount; i++) {

                TestAccount testAccount =
                        testAccounts.get(i % testAccounts.size());

                CompletableFuture<Void> task =
                        processingService.processDeposit(
                                testAccount.accountNumber(),
                                amount,
                                testAccount.customerId(),
                                benchmarkExecutor
                        ).handle((result, error) -> null);

                tasks.add(task);

                if (tasks.size() == batchSize
                        || i == transactionCount - 1) {

                    CompletableFuture.allOf(
                            tasks.toArray(new CompletableFuture<?>[0])
                    ).join();

                    tasks.clear();
                }
            }

            PerformanceMetrics metrics = metricsCollector.finishRun();

            LocalDateTime completedAt = LocalDateTime.now();

            Long runId = performanceTestRepository.savePerformanceResult(
                    "Deposit benchmark - " + transactionCount
                            + " transactions - " + workerThreads
                            + " workers",
                    workerThreads,
                    transactionCount,
                    startedAt,
                    completedAt,
                    metrics
            );

            System.out.println("Performance test saved. Run ID: " + runId);

            return metrics;

        } finally {

            benchmarkExecutor.shutdown();

            try {
                if (!benchmarkExecutor.awaitTermination(60, TimeUnit.SECONDS)) {
                    benchmarkExecutor.shutdownNow();

                    if (!benchmarkExecutor.awaitTermination(
                            30, TimeUnit.SECONDS)) {
                        System.err.println(
                                "Benchmark executor did not terminate");
                    }
                }
            } catch (InterruptedException ex) {
                benchmarkExecutor.shutdownNow();
                Thread.currentThread().interrupt();
            }
        }
    }
}
