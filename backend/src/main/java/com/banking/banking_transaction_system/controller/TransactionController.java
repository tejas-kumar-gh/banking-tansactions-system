
package com.banking.banking_transaction_system.controller;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.banking.banking_transaction_system.dto.BeneficiaryTransferRequest;
import com.banking.banking_transaction_system.dto.TransactionPageResponse;
import com.banking.banking_transaction_system.exception.InvalidTransactionException;
import com.banking.banking_transaction_system.model.Account;
import com.banking.banking_transaction_system.model.Transaction;
import com.banking.banking_transaction_system.security.AuthenticatedUser;
import com.banking.banking_transaction_system.service.BeneficiaryTransferService;
import com.banking.banking_transaction_system.service.TransactionService;

/**
 * REST controller handling idempotent deposits, withdrawals, fund transfers, and
 * account transaction history for authenticated customers under {@code /api/transactions}.
 */
@RestController
@RequestMapping("/api/transactions")
public class TransactionController {
    private final BeneficiaryTransferService beneficiaryTransferService;
    private final TransactionService transactionService;
public TransactionController(
        TransactionService transactionService,
        BeneficiaryTransferService beneficiaryTransferService) {

    this.transactionService = transactionService;
    this.beneficiaryTransferService = beneficiaryTransferService;
}

    /**
     * Deposits funds into an owned account using the required {@code Idempotency-Key} header.
     */
    @PostMapping("/deposit")
    public ResponseEntity<Account> deposit(
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @RequestBody Map<String, String> request,
            Authentication authentication) {

        // Derive customerId from the verified JWT principal rather than the request payload.
        AuthenticatedUser user = (AuthenticatedUser) authentication.getPrincipal();

        String accountNumber = request.get("accountNumber");

        if (accountNumber == null || accountNumber.isBlank()) {
            throw new InvalidTransactionException("Account number is required");
        }

        BigDecimal amount = parseAmount(request.get("amount"));

        Account updatedAccount = transactionService.deposit(
                accountNumber, amount, idempotencyKey, user.getCustomerId());

        return ResponseEntity.ok(updatedAccount);
    }

    /**
     * Withdraws funds from an owned account using the required {@code Idempotency-Key} header.
     */
    @PostMapping("/withdraw")
    public ResponseEntity<Account> withdraw(
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @RequestBody Map<String, String> request,
            Authentication authentication) {

        AuthenticatedUser user = (AuthenticatedUser) authentication.getPrincipal();

        String accountNumber = request.get("accountNumber");

        if (accountNumber == null || accountNumber.isBlank()) {
            throw new InvalidTransactionException("Account number is required");
        }

        BigDecimal amount = parseAmount(request.get("amount"));

        Account account = transactionService.withdraw(
                accountNumber, amount, idempotencyKey, user.getCustomerId());

        return ResponseEntity.ok(account);
    }

    /**
     * Transfers funds from an owned source account to a destination account idempotently.
     */
    @PostMapping("/transfer")
    public ResponseEntity<Map<String, Account>> transfer(
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @RequestBody Map<String, String> request,
            Authentication authentication) {

        AuthenticatedUser user = (AuthenticatedUser) authentication.getPrincipal();

        String fromAccountNumber = request.get("fromAccountNumber");
        String toAccountNumber = request.get("toAccountNumber");

        if (fromAccountNumber == null || fromAccountNumber.isBlank()) {
            throw new InvalidTransactionException("Source account number is required");
        }

        if (toAccountNumber == null || toAccountNumber.isBlank()) {
            throw new InvalidTransactionException("Destination account number is required");
        }

        BigDecimal amount = parseAmount(request.get("amount"));

        Map<String, Account> result = transactionService.transfer(
                fromAccountNumber,
                toAccountNumber,
                amount,
                idempotencyKey,
                user.getCustomerId());

        return ResponseEntity.ok(result);
    }

    private BigDecimal parseAmount(String amountValue) {

        if (amountValue == null || amountValue.isBlank()) {
            throw new InvalidTransactionException("Transaction amount is required");
        }

        try {
            return new BigDecimal(amountValue);
        } catch (NumberFormatException ex) {
            throw new InvalidTransactionException("Invalid transaction amount");
        }
    }

    /**
     * Returns the full transaction history for an owned account.
     */
    @GetMapping("/history/{accountNumber}")
    public ResponseEntity<List<Transaction>> getTransactionHistory(
            @PathVariable String accountNumber,
            Authentication authentication) {

        AuthenticatedUser user = (AuthenticatedUser) authentication.getPrincipal();

        List<Transaction> transactions =
                transactionService.getTransactionHistory(
                        accountNumber, user.getCustomerId());

        return ResponseEntity.ok(transactions);
    }

    /**
     * Returns a paginated slice of transaction history for an owned account.
     */
    @GetMapping("/history/{accountNumber}/page")
public ResponseEntity<TransactionPageResponse> getPaginatedTransactionHistory(
        @PathVariable String accountNumber,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "10") int size,
        Authentication authentication) {

    AuthenticatedUser user =
            (AuthenticatedUser) authentication.getPrincipal();

    TransactionPageResponse response =
            transactionService.getTransactionHistoryPage(
                    accountNumber,
                    user.getCustomerId(),
                    page,
                    size);

    return ResponseEntity.ok(response);
}


@PostMapping("/transfer/beneficiary")
public ResponseEntity<Map<String, Account>> transferToBeneficiary(
        @RequestBody BeneficiaryTransferRequest request,
        @RequestHeader("Idempotency-Key") String idempotencyKey,
        Authentication authentication) {

    AuthenticatedUser user =
            (AuthenticatedUser) authentication.getPrincipal();

    BigDecimal amount = parseAmount(request.getAmount());

    Map<String, Account> result =
            beneficiaryTransferService.transferToBeneficiary(
                    request.getFromAccountNumber(),
                    request.getBeneficiaryId(),
                    amount,
                    idempotencyKey,
                    user.getCustomerId());

    return ResponseEntity.ok(result);
}
}
