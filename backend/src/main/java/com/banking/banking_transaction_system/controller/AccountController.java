
package com.banking.banking_transaction_system.controller;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.banking.banking_transaction_system.exception.InvalidTransactionException;
import com.banking.banking_transaction_system.model.Account;
import com.banking.banking_transaction_system.security.AuthenticatedUser;
import com.banking.banking_transaction_system.service.AccountService;

/**
 * REST controller exposing account creation, customer account listing, and
 * admin-only account status management under {@code /api/accounts}.
 */
@RestController
@RequestMapping("/api/accounts")
public class AccountController {

    private final AccountService accountService;

    public AccountController(AccountService accountService) {
        this.accountService = accountService;
    }

    /**
     * Creates a new {@code ACTIVE} bank account for the authenticated customer.
     */
 @PostMapping
public ResponseEntity<Account> createAccount(
        @RequestBody Map<String, Object> request,
        Authentication authentication) {

    if (request.get("initialBalance") == null) {
        throw new InvalidTransactionException("Initial balance is required");
    }

    BigDecimal initialBalance;

    try {
        initialBalance = new BigDecimal(
                request.get("initialBalance").toString()
        );
    } catch (NumberFormatException ex) {
        throw new InvalidTransactionException("Invalid initial balance");
    }

    AuthenticatedUser user =
            (AuthenticatedUser) authentication.getPrincipal();

    Account account = accountService.createAccount(
            user.getCustomerId(),
            initialBalance
    );

    return ResponseEntity.status(HttpStatus.CREATED).body(account);
}

    /**
     * Updates an account's status ({@code ACTIVE}, {@code INACTIVE}, or {@code BLOCKED})
     * with an audit reason; restricted to {@code ADMIN} by {@code SecurityConfig}.
     */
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

/**
 * Lists all bank accounts belonging to the authenticated customer.
 */
@GetMapping("/my-accounts")
public ResponseEntity<List<Account>> getMyAccounts(
        Authentication authentication) {

    AuthenticatedUser user =
            (AuthenticatedUser) authentication.getPrincipal();

    List<Account> accounts =
            accountService.getMyAccounts(user.getCustomerId());

    return ResponseEntity.ok(accounts);

}
}
