
package com.banking.banking_transaction_system.service;

import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

import javax.sql.DataSource;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;

import com.banking.banking_transaction_system.model.PerformanceMetrics;
import com.zaxxer.hikari.HikariDataSource;
import com.zaxxer.hikari.HikariPoolMXBean;

/**
 * Collects live transaction execution metrics and samples executor thread-pool
 * and HikariCP connection-pool utilization during normal operation and benchmarks.
 */
@Service
public class PerformanceMetricsCollector {

    private final ExecutorService transactionExecutor;
    // Volatile because startRun/finishRun may swap the monitored executor during benchmark runs.
    private volatile ExecutorService monitoredExecutor;

    private final HikariDataSource dataSource;

    // Daemon sampler polls active threads and DB connections every 10ms without blocking shutdown.
    private final ScheduledExecutorService monitoringExecutor =
            Executors.newSingleThreadScheduledExecutor(task -> {
                Thread thread = new Thread(task, "bank-metrics-monitor");
                thread.setDaemon(true);
                return thread;
            });

    private ScheduledFuture<?> monitoringTask;

    private volatile PerformanceMetrics currentMetrics;

    public PerformanceMetricsCollector(
            @Qualifier("transactionExecutor") ExecutorService transactionExecutor,
            DataSource dataSource) {

        this.transactionExecutor = transactionExecutor;
        this.monitoredExecutor = transactionExecutor;

        try {
            this.dataSource = dataSource.unwrap(HikariDataSource.class);
        } catch (java.sql.SQLException e) {
            throw new IllegalStateException(
                    "Unable to access HikariCP DataSource", e);
        }
    }

    /**
     * Starts a metrics collection window monitoring the default transaction executor.
     */
    public synchronized void startRun() {
        startRun(transactionExecutor);
    }

    /**
     * Resets metrics and starts periodic 10ms sampling against the given {@link ExecutorService}.
     */
    public synchronized void startRun(ExecutorService executor) {

        if (monitoringTask != null) {
            monitoringTask.cancel(false);
        }

        monitoredExecutor = executor;

        currentMetrics = new PerformanceMetrics();
        currentMetrics.start();

        monitoringTask = monitoringExecutor.scheduleAtFixedRate(
                this::recordResourceUsage,
                0,
                10,
                TimeUnit.MILLISECONDS
        );
    }

    // Lazily initializes a metrics window for ad-hoc transactions outside an explicit benchmark run.
    private PerformanceMetrics getMetrics() {

        if (currentMetrics == null) {
            synchronized (this) {
                if (currentMetrics == null) {
                    startRun();
                }
            }
        }

        return currentMetrics;
    }

    /**
     * Increments the submitted transaction counter.
     */
    public void recordSubmitted() {
        getMetrics().recordSubmitted();
    }

    /**
     * Records a successful transaction and its execution latency in nanoseconds.
     */
    public void recordSuccess(long duration) {
        getMetrics().recordSuccess(duration);
    }

    /**
     * Records a business-rule failure (e.g. insufficient balance) and its latency.
     */
    public void recordBusinessFailure(long duration) {
        getMetrics().recordBusinessFailure(duration);
    }

    /**
     * Records a validation or authorization rejection and its latency.
     */
    public void recordRejected(long duration) {
        getMetrics().recordRejected(duration);
    }

    /**
     * Records an unexpected technical or database error and its latency.
     */
    public void recordTechnicalFailure(long duration) {
        getMetrics().recordTechnicalFailure(duration);
    }

    /**
     * Records time spent waiting for a JDBC connection from HikariCP.
     */
    public void recordConnectionWaitTime(long waitTime) {
        getMetrics().recordConnectionWaitTime(waitTime);
    }

    /**
     * Samples current active worker threads, queue depth, and HikariCP pool counts
     * to update peak usage gauges.
     */
    public void recordResourceUsage() {

        PerformanceMetrics metrics = getMetrics();

        ExecutorService executor = monitoredExecutor;

        if (executor instanceof ThreadPoolExecutor pool) {
            metrics.recordThreadUsage(
                    pool.getActiveCount(),
                    pool.getQueue().size()
            );
        }

        HikariPoolMXBean poolBean = dataSource.getHikariPoolMXBean();

        if (poolBean != null) {
            metrics.recordDatabaseUsage(
                    poolBean.getActiveConnections(),
                    poolBean.getIdleConnections(),
                    poolBean.getThreadsAwaitingConnection()
            );
        }
    }

    /**
     * Stops periodic sampling, captures a final resource snapshot, and returns the
     * completed {@link PerformanceMetrics}.
     */
    public synchronized PerformanceMetrics finishRun() {

        if (monitoringTask != null) {
            monitoringTask.cancel(false);
            monitoringTask = null;
        }

        recordResourceUsage();

        currentMetrics.finish();

        // Restore monitoring back to the shared application transaction executor.
        monitoredExecutor = transactionExecutor;

        return currentMetrics;
    }

    /**
     * Returns the active {@link PerformanceMetrics} snapshot.
     */
    public PerformanceMetrics getCurrentMetrics() {
        return getMetrics();
    }
}
