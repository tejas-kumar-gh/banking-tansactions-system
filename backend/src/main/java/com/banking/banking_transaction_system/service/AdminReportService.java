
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

@Service
public class AdminReportService {

    private final AdminReportRepository adminReportRepository;

    public AdminReportService(
            AdminReportRepository adminReportRepository) {
        this.adminReportRepository = adminReportRepository;
    }

    public List<TopAccountReport> getTopAccounts() {
        return adminReportRepository.findTopAccounts();
    }

public List<FailedTransactionReport> getFailedTransactionsByReason() {
    return adminReportRepository.findFailedTransactionsByReason();
}

public List<DailyTransactionReport> getDailyTransactionAmounts() {
    return adminReportRepository.findDailyTransactionAmounts();
}


public List<HighActivityAccountReport> getHighActivityAccounts(
        long threshold) {

    if (threshold < 0) {
        throw new IllegalArgumentException(
                "Transaction threshold cannot be negative");
    }

    return adminReportRepository.findHighActivityAccounts(threshold);
}


public List<CustomerSearchResult> searchCustomers(String keyword) {

    if (keyword == null || keyword.isBlank()) {
        throw new IllegalArgumentException(
                "Customer name or email is required");
    }

    return adminReportRepository.searchCustomers(keyword);
}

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
