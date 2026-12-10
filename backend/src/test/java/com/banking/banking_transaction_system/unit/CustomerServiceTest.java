
package com.banking.banking_transaction_system.unit;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DuplicateKeyException;

import com.banking.banking_transaction_system.model.Customer;
import com.banking.banking_transaction_system.repository.CustomerRepository;
import com.banking.banking_transaction_system.service.CustomerService;
import com.banking.banking_transaction_system.exception.DuplicateCustomerException;

/**
 * Unit tests for {@link CustomerService} covering customer creation and duplicate-email handling.
 */
@ExtendWith(MockitoExtension.class)
class CustomerServiceTest {

    @Mock
    private CustomerRepository customerRepository;

    @InjectMocks
    private CustomerService customerService;

    @Test
    void shouldRejectDuplicateCustomerEmail() {

        Customer customer = new Customer();
        customer.setFullName("Test Customer");
        customer.setEmail("rahul@example.com");
        customer.setPhone("9876543210");

        when(customerRepository.save(customer))
                .thenThrow(new DuplicateKeyException("Duplicate email"));

        DuplicateCustomerException exception = assertThrows(
                DuplicateCustomerException.class,
                () -> customerService.createCustomer(customer)
        );

        assertEquals(
                "Customer with this email already exists",
                exception.getMessage()
        );
    }
    @Test
void shouldCreateCustomerSuccessfully() {

    Customer customer = new Customer();
    customer.setFullName("New Customer");
    customer.setEmail("newcustomer@example.com");
    customer.setPhone("9876543210");

    when(customerRepository.save(customer)).thenReturn(customer);

    Customer result = customerService.createCustomer(customer);

    assertEquals("New Customer", result.getFullName());
    assertEquals("newcustomer@example.com", result.getEmail());
}
}
