package com.banking.banking_transaction_system.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.banking.banking_transaction_system.dto.AdminCustomerAccountDTO;
import com.banking.banking_transaction_system.repository.AdminCustomerRepository;

/**
 * Service providing administrative lookup of customers and their linked accounts.
 */
@Service
public class AdminCustomerService {

    private final AdminCustomerRepository adminCustomerRepository;

    public AdminCustomerService(
            AdminCustomerRepository adminCustomerRepository) {
        this.adminCustomerRepository = adminCustomerRepository;
    }

    /**
     * Returns all customers along with their associated account summaries.
     */
    public List<AdminCustomerAccountDTO> getAllCustomers() {
        return adminCustomerRepository.findAllCustomersWithAccounts();
    }

    /**
     * Validates {@code customerId} and fetches profile and account rows for that customer.
     */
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