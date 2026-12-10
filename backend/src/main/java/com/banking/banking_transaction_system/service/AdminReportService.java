
package com.banking.banking_transaction_system.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.banking.banking_transaction_system.dto.AdminDashboardSummaryDTO;
import com.banking.banking_transaction_system.model.reports.CustomerSearchResult;
import com.banking.banking_transaction_system.model.reports.CustomerTransactionReport;
import com.banking.banking_transaction_system.model.reports.DailyTransactionReport;
import com.banking.banking_transaction_system.model.reports.FailedTransactionReport;
import com.banking.banking_transaction_system.model.reports.HighActivityAccountReport;
import com.banking.banking_transaction_system.model.reports.TopAccountReport;
import com.banking.banking_transaction_system.repository.AdminReportRepository;

/**
 * Service layer validating parameters and delegating analytical report queries
 * to {@link AdminReportRepository}.
 */
@Service
public class AdminReportService {

    private final AdminReportRepository adminReportRepository;

    public AdminReportService(
            AdminReportRepository adminReportRepository) {
        this.adminReportRepository = adminReportRepository;
    }

    /**
     * Retrieves the top 10 accounts by successful transaction count and volume.
     */
    public List<TopAccountReport> getTopAccounts() {
        return adminReportRepository.findTopAccounts();
    }

/**
 * Retrieves failure counts grouped by failure reason and error category.
 */
public List<FailedTransactionReport> getFailedTransactionsByReason() {
    return adminReportRepository.findFailedTransactionsByReason();
}

/**
 * Retrieves daily deposit, withdrawal, and transfer volume totals.
 */
public List<DailyTransactionReport> getDailyTransactionAmounts() {
    return adminReportRepository.findDailyTransactionAmounts();
}


/**
 * Returns accounts exceeding {@code threshold} successful transactions after validating non-negativity.
 */
public List<HighActivityAccountReport> getHighActivityAccounts(
        long threshold) {

    if (threshold < 0) {
        throw new IllegalArgumentException(
                "Transaction threshold cannot be negative");
    }

    return adminReportRepository.findHighActivityAccounts(threshold);
}


/**
 * Searches customers by partial name or email keyword.
 */
public List<CustomerSearchResult> searchCustomers(String keyword) {

    if (keyword == null || keyword.isBlank()) {
        throw new IllegalArgumentException(
                "Customer name or email is required");
    }

    return adminReportRepository.searchCustomers(keyword);
}

/**
 * Fetches paginated transaction reports for a specific customer after validating pagination bounds.
 */
public List<CustomerTransactionReport> getCustomerTransactionHistory(
        Long customerId, int page, int size) {

    if (customerId == null || customerId <= 0) {
        throw new IllegalArgumentException("Invalid customer ID");
    }

    if (page < 0 || size < 1 || size > 100) {
        throw new IllegalArgumentException(
                "Page must be non-negative and size must be between 1 and 100");
    }

    return adminReportRepository.findCustomerTransactionHistory(
            customerId, page, size);
}

/**
 * Aggregates high-level customer, account, and transaction counts for the admin dashboard.
 */
public AdminDashboardSummaryDTO getDashboardSummary() {

    return new AdminDashboardSummaryDTO(
            adminReportRepository.countTotalCustomers(),
            adminReportRepository.countTotalAccounts(),
            adminReportRepository.countTotalTransactions(),
            adminReportRepository.countAccountsByStatus("ACTIVE"),
            adminReportRepository.countAccountsByStatus("INACTIVE"),
            adminReportRepository.countAccountsByStatus("BLOCKED")
    );
}
}
