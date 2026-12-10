package com.banking.banking_transaction_system.dto;

/**
 * Aggregated system metrics returned to the admin dashboard, including customer,
 * transaction, and per-status account counts.
 */
public class AdminDashboardSummaryDTO {

    private long totalCustomers;
    private long totalAccounts;
    private long totalTransactions;
    private long activeAccounts;
    private long inactiveAccounts;
    private long blockedAccounts;

    public AdminDashboardSummaryDTO(
            long totalCustomers,
            long totalAccounts,
            long totalTransactions,
            long activeAccounts,
            long inactiveAccounts,
            long blockedAccounts) {
        this.totalCustomers = totalCustomers;
        this.totalAccounts = totalAccounts;
        this.totalTransactions = totalTransactions;
        this.activeAccounts = activeAccounts;
        this.inactiveAccounts = inactiveAccounts;
        this.blockedAccounts = blockedAccounts;
    }

    public long getTotalCustomers() {
        return totalCustomers;
    }

    public long getTotalAccounts() {
        return totalAccounts;
    }

    public long getTotalTransactions() {
        return totalTransactions;
    }

    public long getActiveAccounts() {
        return activeAccounts;
    }

    public long getInactiveAccounts() {
        return inactiveAccounts;
    }

    public long getBlockedAccounts() {
        return blockedAccounts;
    }
}