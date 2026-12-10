
package com.banking.banking_transaction_system.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.banking.banking_transaction_system.model.PerformanceTestResult;
import com.banking.banking_transaction_system.repository.PerformanceTestRepository;

/**
 * REST controller serving historical benchmark results and worker-count scaling comparisons.
 */
@RestController
@RequestMapping("/api/performance")
public class PerformanceResultController {

    private final PerformanceTestRepository repository;

    public PerformanceResultController(
            PerformanceTestRepository repository) {
        this.repository = repository;
    }

    /**
     * Returns all stored benchmark runs ordered newest first.
     */
    @GetMapping("/results")
    public List<PerformanceTestResult> getAllResults() {
        return repository.findAllResults();
    }

    /**
     * Returns the latest completed run for each worker-count and transaction-volume tier.
     */
    @GetMapping("/compare")
    public List<PerformanceTestResult> compareWorkerPerformance() {
        return repository.compareWorkerPerformance();
    }
}
