
package com.banking.banking_transaction_system.controller;

import java.math.BigDecimal;
import java.util.Map;
import com.banking.banking_transaction_system.exception.InvalidTransactionException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import com.banking.banking_transaction_system.model.Account;
import com.banking.banking_transaction_system.service.AccountService;

@RestController
@RequestMapping("/api/accounts")
public class AccountController {

    private final AccountService accountService;

    public AccountController(AccountService accountService) {
        this.accountService = accountService;
    }

 @PostMapping
public ResponseEntity<Account> createAccount(@RequestBody Map<String, Object> request) {

    if (request.get("customerId") == null) {
        throw new InvalidTransactionException("Customer ID is required");
    }

    if (request.get("initialBalance") == null) {
        throw new InvalidTransactionException("Initial balance is required");
    }

    Long customerId;
    BigDecimal initialBalance;

    try {
        customerId = Long.valueOf(request.get("customerId").toString());
        initialBalance = new BigDecimal(request.get("initialBalance").toString());
    } catch (NumberFormatException ex) {
        throw new InvalidTransactionException("Invalid customer ID or initial balance");
    }

    Account account = accountService.createAccount(customerId, initialBalance);

    return ResponseEntity.status(HttpStatus.CREATED).body(account);
}

    @PatchMapping("/{accountNumber}/status")
public ResponseEntity<Map<String, String>> updateAccountStatus(
        @PathVariable String accountNumber,
        @RequestBody Map<String, String> request) {

    String status = request.get("status");
    String reason = request.get("reason");

    accountService.updateAccountStatus(
            accountNumber,
            status,
            reason
    );

    return ResponseEntity.ok(
            Map.of(
                    "message", "Account status updated successfully",
                    "accountNumber", accountNumber,
                    "newStatus", status.toUpperCase()
            )
    );
}
}
