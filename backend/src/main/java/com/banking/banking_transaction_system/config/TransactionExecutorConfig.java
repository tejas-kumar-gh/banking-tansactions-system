
package com.banking.banking_transaction_system.config;

import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.ThreadFactory;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Configures the bounded {@link ExecutorService} thread pool used to process
 * banking transactions concurrently without exhausting system resources.
 */
@Configuration
public class TransactionExecutorConfig {

    @Value("${banking.executor.threads:5}")
    private int workerCount;

    @Value("${banking.executor.queue-capacity:1000}")
    private int queueCapacity;

    /**
     * Creates a fixed-size thread pool backed by a bounded queue and {@code CallerRunsPolicy}
     * backpressure, gracefully shut down when the Spring context closes.
     */
    @Bean(name = "transactionExecutor", destroyMethod = "shutdown")
    public ExecutorService transactionExecutor() {

        AtomicInteger threadNumber = new AtomicInteger(1);

        // Assign descriptive thread names to aid log tracing and concurrency diagnostics.
        ThreadFactory threadFactory = task ->
                new Thread(
                        task,
                        "bank-transaction-" + threadNumber.getAndIncrement()
                );

        // Use CallerRunsPolicy so queue saturation applies backpressure to the caller instead of dropping tasks.
        return new ThreadPoolExecutor(
                workerCount,
                workerCount,
                60,
                TimeUnit.SECONDS,
                new ArrayBlockingQueue<>(queueCapacity),
                threadFactory,
                new ThreadPoolExecutor.CallerRunsPolicy()
        );
    }
}
