
package com.banking.banking_transaction_system.service;

import java.math.BigDecimal;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.banking.banking_transaction_system.exception.InvalidTransactionException;
import com.banking.banking_transaction_system.model.Account;
import com.banking.banking_transaction_system.repository.BeneficiaryRepository;

@Service
public class BeneficiaryTransferService {

    private final BeneficiaryRepository beneficiaryRepository;
    private final TransactionService transactionService;

    public BeneficiaryTransferService(
            BeneficiaryRepository beneficiaryRepository,
            TransactionService transactionService) {

        this.beneficiaryRepository = beneficiaryRepository;
        this.transactionService = transactionService;
    }

    /**
     * Transfers money to an active beneficiary owned by the authenticated customer.
     */
    @Transactional
    public Map<String, Account> transferToBeneficiary(
            String fromAccountNumber,
            Long beneficiaryId,
            BigDecimal amount,
            String idempotencyKey,
            Long customerId) {

        if (beneficiaryId == null || beneficiaryId <= 0) {
            throw new InvalidTransactionException(
                    "A valid beneficiary ID is required");
        }

        String toAccountNumber = beneficiaryRepository
                .findActiveAccountNumberByBeneficiaryIdAndCustomerId(
                        beneficiaryId, customerId)
                .orElseThrow(() -> new InvalidTransactionException(
                        "Active beneficiary not found or unavailable"));

        return transactionService.transfer(
                fromAccountNumber,
                toAccountNumber,
                amount,
                idempotencyKey,
                customerId);
    }
}
