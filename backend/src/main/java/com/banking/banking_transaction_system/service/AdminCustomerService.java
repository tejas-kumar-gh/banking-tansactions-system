package com.banking.banking_transaction_system.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.banking.banking_transaction_system.dto.AdminCustomerAccountDTO;
import com.banking.banking_transaction_system.repository.AdminCustomerRepository;

@Service
public class AdminCustomerService {

    private final AdminCustomerRepository adminCustomerRepository;

    public AdminCustomerService(
            AdminCustomerRepository adminCustomerRepository) {
        this.adminCustomerRepository = adminCustomerRepository;
    }

    public List<AdminCustomerAccountDTO> getAllCustomers() {
        return adminCustomerRepository.findAllCustomersWithAccounts();
    }

    public List<AdminCustomerAccountDTO> getCustomerDetails(
            Long customerId) {

        if (customerId == null || customerId <= 0) {
            throw new IllegalArgumentException("Invalid customer ID");
        }

        List<AdminCustomerAccountDTO> customerDetails =
                adminCustomerRepository.findCustomerWithAccounts(customerId);

        if (customerDetails.isEmpty()) {
            throw new IllegalArgumentException("Customer not found");
        }

        return customerDetails;
    }
}