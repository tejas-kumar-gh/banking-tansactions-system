package com.banking.banking_transaction_system.service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.security.access.AccessDeniedException;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.banking.banking_transaction_system.dto.TransactionPageResponse;
import com.banking.banking_transaction_system.exception.AccountNotFoundException;
import com.banking.banking_transaction_system.exception.DuplicateTransactionException;
import com.banking.banking_transaction_system.exception.InactiveAccountException;
import com.banking.banking_transaction_system.exception.InsufficientBalanceException;
import com.banking.banking_transaction_system.exception.InvalidTransactionException;
import com.banking.banking_transaction_system.model.Account;
import com.banking.banking_transaction_system.model.Transaction;
import com.banking.banking_transaction_system.repository.AccountRepository;
import com.banking.banking_transaction_system.repository.TransactionAuditRepository;
import com.banking.banking_transaction_system.repository.TransactionRepository;

/**
 * Core transactional service for deposits, withdrawals, transfers, and paginated history.
 * Enforces idempotency keys, pessimistic row locking ({@code FOR UPDATE}), ownership
 * checks, and post-rollback failure persistence via {@link FailureRecordingService}.
 */
@Service
public class TransactionService {

        private static final Logger logger = LoggerFactory.getLogger(TransactionService.class);

        private final FailureRecordingService failureRecordingService;
        private final AccountRepository accountRepository;
        private final TransactionRepository transactionRepository;
        private final TransactionAuditRepository transactionAuditRepository;

        public TransactionService(
                        AccountRepository accountRepository,
                        TransactionRepository transactionRepository,
                        FailureRecordingService failureRecordingService,
                        TransactionAuditRepository transactionAuditRepository) {

                this.accountRepository = accountRepository;
                this.transactionRepository = transactionRepository;
                this.failureRecordingService = failureRecordingService;
                this.transactionAuditRepository = transactionAuditRepository;
        }

        private long getDurationMs(long startTime) {
                return (System.nanoTime() - startTime) / 1_000_000;
        }

        // Fast-path idempotency check before acquiring account locks; unique DB constraint handles races.
        private void validateIdempotencyKey(String idempotencyKey) {

                if (idempotencyKey == null || idempotencyKey.isBlank()) {
                        throw new InvalidTransactionException(
                                        "Idempotency key is required");
                }

                if (idempotencyKey.length() > 100) {
                        throw new InvalidTransactionException(
                                        "Idempotency key cannot exceed 100 characters");
                }

                if (transactionRepository.findByIdempotencyKey(idempotencyKey).isPresent()) {
                        throw new DuplicateTransactionException(
                                        "Duplicate transaction request: " + idempotencyKey);
                }
        }

        private void validateAmount(BigDecimal amount, String transactionType) {

                if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
                        throw new InvalidTransactionException(
                                        transactionType + " amount must be greater than zero");
                }
        }

        // Verifies the authenticated customer owns the account before exposing or mutating it.
        private void validateOwnership(Account account, Long customerId) {

                if (customerId == null || !account.getCustomerId().equals(customerId)) {
                        throw new AccessDeniedException(
                                        "You are not authorized to access this account");
                }
        }

        private boolean canRecordFailure(
                        BigDecimal amount,
                        String idempotencyKey) {

                return amount != null
                                && amount.compareTo(BigDecimal.ZERO) > 0
                                && idempotencyKey != null
                                && !idempotencyKey.isBlank()
                                && idempotencyKey.length() <= 100;
        }

        // Registers a synchronization callback so failure logs persist in REQUIRES_NEW only after
        // the main transaction rolls back, preventing failure records from being rolled back too.
        private void recordFailureAfterRollback(
                        String transactionId,
                        String idempotencyKey,
                        Long sourceAccountId,
                        Long destinationAccountId,
                        BigDecimal amount,
                        String transactionType,
                        String failureReason,
                        String errorCategory) {

                if (!TransactionSynchronizationManager.isSynchronizationActive()) {
                        logger.error(
                                        "Cannot schedule failure recording because transaction synchronization is inactive. transactionId={}",
                                        transactionId);
                        return;
                }

                TransactionSynchronizationManager.registerSynchronization(
                                new TransactionSynchronization() {

                                        @Override
                                        public void afterCompletion(int status) {

                                                if (status == STATUS_ROLLED_BACK) {
                                                        try {
                                                                failureRecordingService.recordFailure(
                                                                                transactionId,
                                                                                idempotencyKey,
                                                                                sourceAccountId,
                                                                                destinationAccountId,
                                                                                amount,
                                                                                transactionType,
                                                                                failureReason,
                                                                                errorCategory);

                                                        } catch (RuntimeException ex) {
                                                                logger.error(
                                                                                "Could not record failed transaction | transactionId={} | reason={}",
                                                                                transactionId,
                                                                                ex.getMessage(),
                                                                                ex);
                                                        }
                                                }
                                        }
                                });
        }

        // Inserts the PENDING ledger row; DuplicateKeyException catches concurrent duplicate idempotency keys.
        private void savePendingTransaction(
                        String transactionId,
                        String idempotencyKey,
                        Long sourceAccountId,
                        Long destinationAccountId,
                        BigDecimal amount,
                        String transactionType) {

                try {
                        transactionRepository.save(
                                        transactionId,
                                        idempotencyKey,
                                        sourceAccountId,
                                        destinationAccountId,
                                        amount,
                                        transactionType,
                                        "PENDING");

                } catch (DuplicateKeyException ex) {
                        throw new DuplicateTransactionException(
                                        "This transaction request has already been processed");
                }
        }

        /**
         * Processes a deposit after checking idempotency, locking the target account row,
         * verifying ownership and {@code ACTIVE} status, and recording an audit trail.
         */
        @Transactional
        public Account deposit(
                        String accountNumber,
                        BigDecimal amount,
                        String idempotencyKey,
                        Long customerId) {

                String transactionId = UUID.randomUUID().toString();
                long startTime = System.nanoTime();

                Long destinationAccountId = null;

                try {
                        validateIdempotencyKey(idempotencyKey);

                        validateAmount(amount, "Deposit");

                        // Lock the account row pessimistically to serialize concurrent balance updates.
                        Account account = accountRepository
                                        .findByAccountNumberForUpdate(accountNumber)
                                        .orElseThrow(() -> new AccountNotFoundException(
                                                        "Account not found: " + accountNumber));

                        destinationAccountId = account.getAccountId();
                        validateOwnership(account, customerId);

                        if (!"ACTIVE".equals(account.getAccountStatus())) {
                                throw new InactiveAccountException(
                                                "Account is not active: " + accountNumber);
                        }

                        // Persist a PENDING ledger record first to claim the idempotency key before mutating balance.
                        savePendingTransaction(
                                        transactionId,
                                        idempotencyKey,
                                        null,
                                        destinationAccountId,
                                        amount,
                                        "DEPOSIT");

                        BigDecimal newBalance = account.getBalance().add(amount);

                        accountRepository.updateBalance(
                                        destinationAccountId, newBalance);

                        transactionRepository.updateStatus(transactionId, "SUCCESS");

                        transactionAuditRepository.save(
                                        transactionId,
                                        "DEPOSIT_SUCCESS",
                                        "Deposited " + amount + " into account " + accountNumber);

                        account.setBalance(newBalance);

                        logger.info(
                                        "Transaction SUCCESS | transactionId={} | type=DEPOSIT | account={} | accountId={} | amount={} | durationMs={} | thread={}",
                                        transactionId,
                                        accountNumber,
                                        destinationAccountId,
                                        amount,
                                        getDurationMs(startTime),
                                        Thread.currentThread().getName());

                        return account;

                } catch (DuplicateTransactionException ex) {

                        // Reject duplicates without recording a failed transaction so the original key stays intact.
                        logger.warn(
                                        "Transaction REJECTED | transactionId={} | type=DEPOSIT | account={} | errorCategory={} | durationMs={} | thread={} | reason={}",
                                        transactionId,
                                        accountNumber,
                                        ex.getClass().getSimpleName(),
                                        getDurationMs(startTime),
                                        Thread.currentThread().getName(),
                                        ex.getMessage());

                        throw ex;

                } catch (AccessDeniedException ex) {
                        logger.warn(
                                        "Transaction REJECTED | transactionId={} | type=DEPOSIT | account={} | reason={}",
                                        transactionId,
                                        accountNumber,
                                        ex.getMessage());

                        throw ex;
                } catch (RuntimeException ex) {

                        logger.error(
                                        "Transaction FAILED | transactionId={} | type=DEPOSIT | account={} | errorCategory={} | durationMs={} | thread={} | reason={}",
                                        transactionId,
                                        accountNumber,
                                        ex.getClass().getSimpleName(),
                                        getDurationMs(startTime),
                                        Thread.currentThread().getName(),
                                        ex.getMessage());

                        if (canRecordFailure(amount, idempotencyKey)) {
                                recordFailureAfterRollback(
                                                transactionId,
                                                idempotencyKey,
                                                null,
                                                destinationAccountId,
                                                amount,
                                                "DEPOSIT",
                                                ex.getMessage() + " | Account: " + accountNumber,
                                                ex.getClass().getSimpleName());
                        }

                        throw ex;
                }
        }

        /**
         * Processes a withdrawal after checking idempotency, locking the account row,
         * verifying ownership, {@code ACTIVE} status, and sufficient balance.
         */
        @Transactional
        public Account withdraw(
                        String accountNumber,
                        BigDecimal amount,
                        String idempotencyKey,
                        Long customerId) {

                String transactionId = UUID.randomUUID().toString();
                long startTime = System.nanoTime();

                Long sourceAccountId = null;

                try {
                        validateIdempotencyKey(idempotencyKey);

                        validateAmount(amount, "Withdrawal");

                        // Lock the account row before checking balance to prevent concurrent overdrafts.
                        Account account = accountRepository
                                        .findByAccountNumberForUpdate(accountNumber)
                                        .orElseThrow(() -> new AccountNotFoundException(
                                                        "Account not found: " + accountNumber));

                        sourceAccountId = account.getAccountId();
                        validateOwnership(account, customerId);
                        if (!"ACTIVE".equals(account.getAccountStatus())) {
                                throw new InactiveAccountException(
                                                "Account is not active: " + accountNumber);
                        }

                        if (account.getBalance().compareTo(amount) < 0) {
                                throw new InsufficientBalanceException(
                                                "Insufficient account balance");
                        }

                        savePendingTransaction(
                                        transactionId,
                                        idempotencyKey,
                                        sourceAccountId,
                                        null,
                                        amount,
                                        "WITHDRAWAL");

                        BigDecimal newBalance = account.getBalance().subtract(amount);

                        accountRepository.updateBalance(
                                        sourceAccountId, newBalance);

                        transactionRepository.updateStatus(transactionId, "SUCCESS");

                        transactionAuditRepository.save(
                                        transactionId,
                                        "WITHDRAWAL_SUCCESS",
                                        "Withdrawn " + amount + " from account " + accountNumber);

                        account.setBalance(newBalance);

                        logger.info(
                                        "Transaction SUCCESS | transactionId={} | type=WITHDRAWAL | account={} | accountId={} | amount={} | durationMs={} | thread={}",
                                        transactionId,
                                        accountNumber,
                                        sourceAccountId,
                                        amount,
                                        getDurationMs(startTime),
                                        Thread.currentThread().getName());

                        return account;

                } catch (DuplicateTransactionException ex) {

                        logger.warn(
                                        "Transaction REJECTED | transactionId={} | type=WITHDRAWAL | account={} | errorCategory={} | durationMs={} | thread={} | reason={}",
                                        transactionId,
                                        accountNumber,
                                        ex.getClass().getSimpleName(),
                                        getDurationMs(startTime),
                                        Thread.currentThread().getName(),
                                        ex.getMessage());

                        throw ex;

                }

                catch (AccessDeniedException ex) {
                        logger.warn(
                                        "Transaction REJECTED | transactionId={} | type=WITHDRAWAL | account={} | reason={}",
                                        transactionId,
                                        accountNumber,
                                        ex.getMessage());

                        throw ex;
                } catch (RuntimeException ex) {

                        logger.error(
                                        "Transaction FAILED | transactionId={} | type=WITHDRAWAL | account={} | errorCategory={} | durationMs={} | thread={} | reason={}",
                                        transactionId,
                                        accountNumber,
                                        ex.getClass().getSimpleName(),
                                        getDurationMs(startTime),
                                        Thread.currentThread().getName(),
                                        ex.getMessage());

                        if (canRecordFailure(amount, idempotencyKey)) {
                                recordFailureAfterRollback(
                                                transactionId,
                                                idempotencyKey,
                                                sourceAccountId,
                                                null,
                                                amount,
                                                "WITHDRAWAL",
                                                ex.getMessage() + " | Account: " + accountNumber,
                                                ex.getClass().getSimpleName());
                        }

                        throw ex;
                }
        }

        /**
         * Atomically transfers funds between two distinct active accounts while locking both
         * rows in deterministic {@code account_id} order to prevent deadlocks.
         */
        @Transactional
        public Map<String, Account> transfer(
                        String fromAccountNumber,
                        String toAccountNumber,
                        BigDecimal amount,
                        String idempotencyKey,
                        Long customerId) {

                String transactionId = UUID.randomUUID().toString();
                long startTime = System.nanoTime();

                Long sourceAccountId = null;
                Long destinationAccountId = null;

                try {
                        validateIdempotencyKey(idempotencyKey);

                        validateAmount(amount, "Transfer");

                        if (fromAccountNumber.equals(toAccountNumber)) {
                                throw new InvalidTransactionException(
                                                "Source and destination accounts cannot be the same");
                        }

                        // Lock both accounts in ascending account_id order to eliminate circular lock deadlocks.
                        List<Account> accounts = accountRepository.findAccountsForUpdate(
                                        fromAccountNumber, toAccountNumber);

                        if (accounts.size() != 2) {
                                throw new AccountNotFoundException(
                                                "Source or destination account not found");
                        }

                        Account sender = accounts.stream()
                                        .filter(a -> a.getAccountNumber().equals(fromAccountNumber))
                                        .findFirst()
                                        .orElseThrow(() -> new AccountNotFoundException(
                                                        "Source account not found"));

                        Account receiver = accounts.stream()
                                        .filter(a -> a.getAccountNumber().equals(toAccountNumber))
                                        .findFirst()
                                        .orElseThrow(() -> new AccountNotFoundException(
                                                        "Destination account not found"));

                        sourceAccountId = sender.getAccountId();
                        destinationAccountId = receiver.getAccountId();
                        validateOwnership(sender, customerId);
                        if (!"ACTIVE".equals(sender.getAccountStatus())
                                        || !"ACTIVE".equals(receiver.getAccountStatus())) {
                                throw new InactiveAccountException(
                                                "Both accounts must be active");
                        }

                        if (sender.getBalance().compareTo(amount) < 0) {
                                throw new InsufficientBalanceException(
                                                "Insufficient balance in source account");
                        }

                        savePendingTransaction(
                                        transactionId,
                                        idempotencyKey,
                                        sourceAccountId,
                                        destinationAccountId,
                                        amount,
                                        "TRANSFER");

                        BigDecimal senderBalance = sender.getBalance().subtract(amount);
                        BigDecimal receiverBalance = receiver.getBalance().add(amount);

                        accountRepository.updateBalance(
                                        sourceAccountId, senderBalance);

                        accountRepository.updateBalance(
                                        destinationAccountId, receiverBalance);

                        transactionRepository.updateStatus(transactionId, "SUCCESS");

                        transactionAuditRepository.save(
                                        transactionId,
                                        "TRANSFER_SUCCESS",
                                        "Transferred " + amount + " from account "
                                                        + fromAccountNumber + " to account " + toAccountNumber);

                        sender.setBalance(senderBalance);
                        receiver.setBalance(receiverBalance);

                        logger.info(
                                        "Transaction SUCCESS | transactionId={} | type=TRANSFER | from={} | fromAccountId={} | to={} | toAccountId={} | amount={} | durationMs={} | thread={}",
                                        transactionId,
                                        fromAccountNumber,
                                        sourceAccountId,
                                        toAccountNumber,
                                        destinationAccountId,
                                        amount,
                                        getDurationMs(startTime),
                                        Thread.currentThread().getName());

                        return Map.of("sender", sender, "receiver", receiver);

                } catch (DuplicateTransactionException ex) {

                        logger.warn(
                                        "Transaction REJECTED | transactionId={} | type=TRANSFER | from={} | to={} | errorCategory={} | durationMs={} | thread={} | reason={}",
                                        transactionId,
                                        fromAccountNumber,
                                        toAccountNumber,
                                        ex.getClass().getSimpleName(),
                                        getDurationMs(startTime),
                                        Thread.currentThread().getName(),
                                        ex.getMessage());

                        throw ex;

                }

                catch (AccessDeniedException ex) {
                        logger.warn(
                                        "Transaction REJECTED | transactionId={} | type=TRANSFER | from={} | to={} | reason={}",
                                        transactionId,
                                        fromAccountNumber,
                                        toAccountNumber,
                                        ex.getMessage());

                        throw ex;
                } catch (RuntimeException ex) {

                        logger.error(
                                        "Transaction FAILED | transactionId={} | type=TRANSFER | from={} | to={} | errorCategory={} | durationMs={} | thread={} | reason={}",
                                        transactionId,
                                        fromAccountNumber,
                                        toAccountNumber,
                                        ex.getClass().getSimpleName(),
                                        getDurationMs(startTime),
                                        Thread.currentThread().getName(),
                                        ex.getMessage());

                        if (canRecordFailure(amount, idempotencyKey)) {
                                recordFailureAfterRollback(
                                                transactionId,
                                                idempotencyKey,
                                                sourceAccountId,
                                                destinationAccountId,
                                                amount,
                                                "TRANSFER",
                                                ex.getMessage() + " | From: " + fromAccountNumber
                                                                + " | To: " + toAccountNumber,
                                                ex.getClass().getSimpleName());
                        }

                        throw ex;
                }
        }

        /**
         * Returns the full transaction history for an account owned by {@code customerId}.
         */
        public List<Transaction> getTransactionHistory(
                        String accountNumber,
                        Long customerId) {

                Account account = accountRepository
                                .findByAccountNumber(accountNumber)
                                .orElseThrow(() -> new AccountNotFoundException(
                                                "Account not found: " + accountNumber));
                validateOwnership(account, customerId);

                return transactionRepository.findByAccountId(account.getAccountId());
        }

        /**
         * Returns a validated, paginated slice of transaction history for an owned account.
         */
        public TransactionPageResponse getTransactionHistoryPage(
        String accountNumber,
        Long customerId,
        int page,
        int size) {

    if (page < 0) {
        throw new InvalidTransactionException(
                "Page number cannot be negative");
    }

    if (size < 1 || size > 100) {
        throw new InvalidTransactionException(
                "Page size must be between 1 and 100");
    }

    Account account = accountRepository
            .findByAccountNumber(accountNumber)
            .orElseThrow(() -> new AccountNotFoundException(
                    "Account not found: " + accountNumber));

    validateOwnership(account, customerId);

    long offset = (long) page * size;

    List<Transaction> transactions =
            transactionRepository.findByAccountId(
                    account.getAccountId(), size, offset);

    long totalElements =
            transactionRepository.countByAccountId(account.getAccountId());

    long totalPages = (totalElements + size - 1) / size;

    return new TransactionPageResponse(
            transactions,
            page,
            size,
            totalElements,
            totalPages);
}
}
