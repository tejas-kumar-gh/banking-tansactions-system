
package com.banking.banking_transaction_system.unit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.Authentication;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;

import com.banking.banking_transaction_system.controller.TransactionController;
import com.banking.banking_transaction_system.exception.InvalidTransactionException;
import com.banking.banking_transaction_system.model.Account;
import com.banking.banking_transaction_system.model.Transaction;
import com.banking.banking_transaction_system.security.AuthenticatedUser;
import com.banking.banking_transaction_system.service.TransactionService;

/**
 * Unit tests for {@link TransactionController} verifying request validation and
 * delegation of authenticated {@code customerId} to {@link TransactionService}.
 */
@ExtendWith(MockitoExtension.class)
class TransactionControllerTest {

    @Mock
    private TransactionService transactionService;

    @InjectMocks
    private TransactionController transactionController;

    private Map<String, String> request;
    private Authentication authentication;

    private final Long customerId = 1L;

    @BeforeEach
    void setUp() {
        request = new HashMap<>();

        AuthenticatedUser user =
                new AuthenticatedUser(customerId, "customer@example.com");

        authentication = new UsernamePasswordAuthenticationToken(
                user, null, List.of());
    }

    @Test
    void shouldRejectDepositWithMissingAccountNumber() {
        request.put("amount", "500");

        assertThrows(InvalidTransactionException.class,
                () -> transactionController.deposit(
                        "test-key-1", request, authentication));

        verifyNoInteractions(transactionService);
    }

    @Test
    void shouldRejectDepositWithMissingAmount() {
        request.put("accountNumber", "ACC1001");

        assertThrows(InvalidTransactionException.class,
                () -> transactionController.deposit(
                        "test-key-2", request, authentication));

        verifyNoInteractions(transactionService);
    }

    @Test
    void shouldRejectDepositWithInvalidAmount() {
        request.put("accountNumber", "ACC1001");
        request.put("amount", "abc");

        assertThrows(InvalidTransactionException.class,
                () -> transactionController.deposit(
                        "test-key-3", request, authentication));

        verifyNoInteractions(transactionService);
    }

    @Test
    void shouldRejectWithdrawalWithMissingAccountNumber() {
        request.put("amount", "500");

        assertThrows(InvalidTransactionException.class,
                () -> transactionController.withdraw(
                        "test-key-4", request, authentication));

        verifyNoInteractions(transactionService);
    }

    @Test
    void shouldRejectWithdrawalWithMissingAmount() {
        request.put("accountNumber", "ACC1001");

        assertThrows(InvalidTransactionException.class,
                () -> transactionController.withdraw(
                        "test-key-5", request, authentication));

        verifyNoInteractions(transactionService);
    }

    @Test
    void shouldRejectWithdrawalWithInvalidAmount() {
        request.put("accountNumber", "ACC1001");
        request.put("amount", "abc");

        assertThrows(InvalidTransactionException.class,
                () -> transactionController.withdraw(
                        "test-key-6", request, authentication));

        verifyNoInteractions(transactionService);
    }

    @Test
    void shouldRejectTransferWithMissingSourceAccount() {
        request.put("toAccountNumber", "ACC1002");
        request.put("amount", "500");

        assertThrows(InvalidTransactionException.class,
                () -> transactionController.transfer(
                        "test-key-7", request, authentication));

        verifyNoInteractions(transactionService);
    }

    @Test
    void shouldRejectTransferWithMissingDestinationAccount() {
        request.put("fromAccountNumber", "ACC1001");
        request.put("amount", "500");

        assertThrows(InvalidTransactionException.class,
                () -> transactionController.transfer(
                        "test-key-8", request, authentication));

        verifyNoInteractions(transactionService);
    }

    @Test
    void shouldRejectTransferWithMissingAmount() {
        request.put("fromAccountNumber", "ACC1001");
        request.put("toAccountNumber", "ACC1002");

        assertThrows(InvalidTransactionException.class,
                () -> transactionController.transfer(
                        "test-key-9", request, authentication));

        verifyNoInteractions(transactionService);
    }

    @Test
    void shouldRejectTransferWithInvalidAmount() {
        request.put("fromAccountNumber", "ACC1001");
        request.put("toAccountNumber", "ACC1002");
        request.put("amount", "abc");

        assertThrows(InvalidTransactionException.class,
                () -> transactionController.transfer(
                        "test-key-10", request, authentication));

        verifyNoInteractions(transactionService);
    }

    @Test
    void shouldProcessValidDepositRequest() {
        Account account = new Account();
        account.setAccountNumber("ACC1001");

        request.put("accountNumber", "ACC1001");
        request.put("amount", "500");

        when(transactionService.deposit(
                "ACC1001",
                new BigDecimal("500"),
                "test-key-11",
                customerId))
                .thenReturn(account);

        var response = transactionController.deposit(
                "test-key-11", request, authentication);

        assertEquals(200, response.getStatusCode().value());
        assertEquals("ACC1001", response.getBody().getAccountNumber());

        verify(transactionService).deposit(
                "ACC1001",
                new BigDecimal("500"),
                "test-key-11",
                customerId);
    }

    @Test
    void shouldProcessValidWithdrawalRequest() {
        Account account = new Account();
        account.setAccountNumber("ACC1001");

        request.put("accountNumber", "ACC1001");
        request.put("amount", "500");

        when(transactionService.withdraw(
                "ACC1001",
                new BigDecimal("500"),
                "test-key-12",
                customerId))
                .thenReturn(account);

        var response = transactionController.withdraw(
                "test-key-12", request, authentication);

        assertEquals(200, response.getStatusCode().value());
        assertEquals("ACC1001", response.getBody().getAccountNumber());

        verify(transactionService).withdraw(
                "ACC1001",
                new BigDecimal("500"),
                "test-key-12",
                customerId);
    }

    @Test
    void shouldProcessValidTransferRequest() {
        Account source = new Account();
        source.setAccountNumber("ACC1001");

        Account destination = new Account();
        destination.setAccountNumber("ACC1002");

        Map<String, Account> result = Map.of(
                "sourceAccount", source,
                "destinationAccount", destination
        );

        request.put("fromAccountNumber", "ACC1001");
        request.put("toAccountNumber", "ACC1002");
        request.put("amount", "500");

        when(transactionService.transfer(
                "ACC1001",
                "ACC1002",
                new BigDecimal("500"),
                "test-key-13",
                customerId))
                .thenReturn(result);

        var response = transactionController.transfer(
                "test-key-13", request, authentication);

        assertEquals(200, response.getStatusCode().value());
        assertEquals(2, response.getBody().size());

        verify(transactionService).transfer(
                "ACC1001",
                "ACC1002",
                new BigDecimal("500"),
                "test-key-13",
                customerId);
    }

    @Test
    void shouldPassAuthenticatedCustomerIdWhenGettingHistory() {
        List<Transaction> transactions = List.of();

        when(transactionService.getTransactionHistory(
                "ACC1001", customerId))
                .thenReturn(transactions);

        var response = transactionController.getTransactionHistory(
                "ACC1001", authentication);

        assertEquals(200, response.getStatusCode().value());
        assertEquals(transactions, response.getBody());

        verify(transactionService).getTransactionHistory(
                "ACC1001", customerId);
    }
}
