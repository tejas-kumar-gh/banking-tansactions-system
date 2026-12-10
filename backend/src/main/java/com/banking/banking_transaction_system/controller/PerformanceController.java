
package com.banking.banking_transaction_system.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.banking.banking_transaction_system.model.PerformanceMetrics;
import com.banking.banking_transaction_system.model.PerformanceTestRequest;
import com.banking.banking_transaction_system.service.PerformanceTestRunner;

/**
 * REST controller for triggering multi-threaded deposit load benchmarks under {@code /api/performance}.
 */
@RestController
@RequestMapping("/api/performance")
public class PerformanceController {

    private final PerformanceTestRunner performanceTestRunner;

    public PerformanceController(PerformanceTestRunner performanceTestRunner) {
        this.performanceTestRunner = performanceTestRunner;
    }

    /**
     * Validates transaction volume and worker thread tier (1, 5, 10, or 20) and runs
     * a synchronous benchmark returning live {@link PerformanceMetrics}.
     */
    @PostMapping("/run")
    public ResponseEntity<PerformanceMetrics> runPerformanceTest(
            @RequestBody PerformanceTestRequest request) {

        if (request.getTransactionCount() <= 0) {
            throw new IllegalArgumentException(
                    "Transaction count must be greater than zero"
            );
        }

        int workerThreads = request.getWorkerThreads();

        if (workerThreads != 1
                && workerThreads != 5
                && workerThreads != 10
                && workerThreads != 20) {
            throw new IllegalArgumentException(
                    "Worker threads must be 1, 5, 10, or 20"
            );
        }

        PerformanceMetrics result =
                performanceTestRunner.runDepositBenchmark(
                        request.getTransactionCount(),
                        workerThreads
                );

        return ResponseEntity.ok(result);
    }
}
