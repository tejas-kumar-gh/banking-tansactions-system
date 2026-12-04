package com.banking.banking_transaction_system.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.banking.banking_transaction_system.dto.AdminCustomerAccountDTO;
import com.banking.banking_transaction_system.service.AdminCustomerService;

@RestController
@RequestMapping("/api/admin/customers")
public class AdminCustomerController {

    private final AdminCustomerService adminCustomerService;

    public AdminCustomerController(
            AdminCustomerService adminCustomerService) {
        this.adminCustomerService = adminCustomerService;
    }

    @GetMapping
    public List<AdminCustomerAccountDTO> getAllCustomers() {
        return adminCustomerService.getAllCustomers();
    }

    @GetMapping("/{customerId}")
    public List<AdminCustomerAccountDTO> getCustomerDetails(
            @PathVariable Long customerId) {
        return adminCustomerService.getCustomerDetails(customerId);
    }
}