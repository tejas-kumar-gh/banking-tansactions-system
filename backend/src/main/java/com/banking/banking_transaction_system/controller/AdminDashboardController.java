package com.banking.banking_transaction_system.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.banking.banking_transaction_system.dto.AdminDashboardSummaryDTO;
import com.banking.banking_transaction_system.service.AdminReportService;

@RestController
@RequestMapping("/api/admin/dashboard")
public class AdminDashboardController {

    private final AdminReportService adminReportService;

    public AdminDashboardController(
            AdminReportService adminReportService) {
        this.adminReportService = adminReportService;
    }

    @GetMapping("/summary")
    public AdminDashboardSummaryDTO getDashboardSummary() {
        return adminReportService.getDashboardSummary();
    }
}