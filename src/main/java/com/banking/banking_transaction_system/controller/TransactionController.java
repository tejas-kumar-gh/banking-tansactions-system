
package com.banking.banking_transaction_system.controller;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.banking.banking_transaction_system.exception.InvalidTransactionException;
import com.banking.banking_transaction_system.model.Account;
import com.banking.banking_transaction_system.model.Transaction;
import com.banking.banking_transaction_system.service.TransactionService;

@RestController
@RequestMapping("/api/transactions")
public class TransactionController {

    private final TransactionService transactionService;

    public TransactionController(TransactionService transactionService) {
        this.transactionService = transactionService;
    }

    @PostMapping("/deposit")
    public ResponseEntity<Account> deposit(
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @RequestBody Map<String, String> request) {

        String accountNumber = request.get("accountNumber");
        BigDecimal amount = new BigDecimal(request.get("amount"));

        Account updatedAccount = transactionService.deposit(
                accountNumber, amount, idempotencyKey);

        return ResponseEntity.ok(updatedAccount);
    }

    @PostMapping("/withdraw")
    public ResponseEntity<Account> withdraw(
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @RequestBody Map<String, String> request) {

        String accountNumber = request.get("accountNumber");
        BigDecimal amount = new BigDecimal(request.get("amount"));

        Account account = transactionService.withdraw(
                accountNumber, amount, idempotencyKey);

        return ResponseEntity.ok(account);
    }

@PostMapping("/transfer")
public ResponseEntity<Map<String, Account>> transfer(
        @RequestHeader("Idempotency-Key") String idempotencyKey,
        @RequestBody Map<String, String> request) {

    String fromAccountNumber = request.get("fromAccountNumber");
    String toAccountNumber = request.get("toAccountNumber");
    String amountValue = request.get("amount");

    if (fromAccountNumber == null || fromAccountNumber.isBlank()) {
        throw new InvalidTransactionException("Source account number is required");
    }

    if (toAccountNumber == null || toAccountNumber.isBlank()) {
        throw new InvalidTransactionException("Destination account number is required");
    }

    if (amountValue == null || amountValue.isBlank()) {
        throw new InvalidTransactionException("Transaction amount is required");
    }

    BigDecimal amount;

    try {
        amount = new BigDecimal(amountValue);
    } catch (NumberFormatException ex) {
        throw new InvalidTransactionException("Invalid transaction amount");
    }

    Map<String, Account> result = transactionService.transfer(
            fromAccountNumber,
            toAccountNumber,
            amount,
            idempotencyKey);

    return ResponseEntity.ok(result);
}

    @GetMapping("/history/{accountNumber}")
    public ResponseEntity<List<Transaction>> getTransactionHistory(
            @PathVariable String accountNumber) {

        List<Transaction> transactions =
                transactionService.getTransactionHistory(accountNumber);

        return ResponseEntity.ok(transactions);
    }
}
