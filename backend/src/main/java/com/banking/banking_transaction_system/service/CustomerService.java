package com.banking.banking_transaction_system.service;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;

import com.banking.banking_transaction_system.exception.DuplicateCustomerException;
import com.banking.banking_transaction_system.model.Customer;
import com.banking.banking_transaction_system.repository.CustomerRepository;

/**
 * Service for creating customer profiles and translating duplicate-email constraint
 * violations into {@link DuplicateCustomerException}.
 */
@Service
public class CustomerService {

    private final CustomerRepository customerRepository;

    public CustomerService(CustomerRepository customerRepository) {
        this.customerRepository = customerRepository;
    }

    /**
     * Persists a new customer record and throws {@link DuplicateCustomerException} on email collision.
     */
    public Customer createCustomer(Customer customer) {
        try {
            return customerRepository.save(customer);
        } catch (DuplicateKeyException ex) {
            throw new DuplicateCustomerException(
                "Customer with this email already exists"
            );
        }
    }
}