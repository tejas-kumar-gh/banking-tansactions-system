
package com.banking.banking_transaction_system.model;

/**
 * Request parameters specifying the transaction volume and worker thread count
 * for a concurrency benchmark run.
 */
public class PerformanceTestRequest {

    private int transactionCount;
    private int workerThreads;

    public int getTransactionCount() {
        return transactionCount;
    }

    public void setTransactionCount(int transactionCount) {
        this.transactionCount = transactionCount;
    }

    public int getWorkerThreads() {
        return workerThreads;
    }

    public void setWorkerThreads(int workerThreads) {
        this.workerThreads = workerThreads;
    }
}
