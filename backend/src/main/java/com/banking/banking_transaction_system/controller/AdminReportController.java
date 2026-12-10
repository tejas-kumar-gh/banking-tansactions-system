
package com.banking.banking_transaction_system.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.banking.banking_transaction_system.model.reports.CustomerSearchResult;
import com.banking.banking_transaction_system.model.reports.CustomerTransactionReport;
import com.banking.banking_transaction_system.model.reports.DailyTransactionReport;
import com.banking.banking_transaction_system.model.reports.FailedTransactionReport;
import com.banking.banking_transaction_system.model.reports.HighActivityAccountReport;
import com.banking.banking_transaction_system.model.reports.TopAccountReport;
import com.banking.banking_transaction_system.service.AdminReportService;

/**
 * Admin-only REST controller exposing operational and analytical banking reports
 * under {@code /api/admin/reports}.
 */
@RestController
@RequestMapping("/api/admin/reports")
public class AdminReportController {

    private final AdminReportService adminReportService;

    public AdminReportController(AdminReportService adminReportService) {
        this.adminReportService = adminReportService;
    }

    /**
     * Returns the top 10 accounts ranked by transaction activity and volume.
     */
    @GetMapping("/top-accounts")
    public List<TopAccountReport> getTopAccounts() {
        return adminReportService.getTopAccounts();
    }

/**
 * Returns failed transaction counts grouped by failure reason and error category.
 */
@GetMapping("/failed-transactions")
public List<FailedTransactionReport> getFailedTransactionsByReason() {
    return adminReportService.getFailedTransactionsByReason();
}


/**
 * Returns daily deposit, withdrawal, and transfer volume totals.
 */
@GetMapping("/daily-transactions")
public List<DailyTransactionReport> getDailyTransactionAmounts() {
    return adminReportService.getDailyTransactionAmounts();
}

/**
 * Returns accounts whose successful transaction count exceeds {@code threshold}.
 */
@GetMapping("/high-activity")
public List<HighActivityAccountReport> getHighActivityAccounts(
        @RequestParam long threshold) {

    return adminReportService.getHighActivityAccounts(threshold);
}


/**
 * Searches customers by name or email keyword for report filtering.
 */
@GetMapping("/customers/search")
public List<CustomerSearchResult> searchCustomers(
        @RequestParam String keyword) {

    return adminReportService.searchCustomers(keyword);
}

/**
 * Returns paginated transaction history (including failure metadata) for a customer.
 */
@GetMapping("/customer/{customerId}/transactions")
public List<CustomerTransactionReport> getCustomerTransactionHistory(
        @PathVariable Long customerId,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size) {

    return adminReportService.getCustomerTransactionHistory(
            customerId, page, size);
}


}
