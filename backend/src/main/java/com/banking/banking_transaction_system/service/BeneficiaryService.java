
package com.banking.banking_transaction_system.service;

import java.util.List;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.banking.banking_transaction_system.dto.AddBeneficiaryRequest;
import com.banking.banking_transaction_system.dto.BeneficiaryResponse;
import com.banking.banking_transaction_system.exception.AccountNotFoundException;
import com.banking.banking_transaction_system.model.Account;
import com.banking.banking_transaction_system.repository.AccountRepository;
import com.banking.banking_transaction_system.repository.BeneficiaryRepository;

@Service
public class BeneficiaryService {

    private final BeneficiaryRepository beneficiaryRepository;
    private final AccountRepository accountRepository;

    public BeneficiaryService(
            BeneficiaryRepository beneficiaryRepository,
            AccountRepository accountRepository) {
        this.beneficiaryRepository = beneficiaryRepository;
        this.accountRepository = accountRepository;
    }

    /**
     * Adds another customer's eligible bank account as a beneficiary.
     */
    @Transactional
    public void addBeneficiary(Long customerId, AddBeneficiaryRequest request) {

        if (request == null
                || request.getAccountNumber() == null
                || request.getAccountNumber().isBlank()) {
            throw new IllegalArgumentException("Beneficiary account number is required.");
        }

        if (request.getNickname() == null
                || request.getNickname().isBlank()) {
            throw new IllegalArgumentException("Beneficiary nickname is required.");
        }

        String accountNumber = request.getAccountNumber().trim();
        String nickname = request.getNickname().trim();

        if (nickname.length() > 100) {
            throw new IllegalArgumentException("Nickname cannot exceed 100 characters.");
        }

        Account beneficiaryAccount = accountRepository
                .findByAccountNumber(accountNumber)
                .orElseThrow(() -> new AccountNotFoundException(
                        "Beneficiary account not found: " + accountNumber));

        if (beneficiaryAccount.getCustomerId().equals(customerId)) {
            throw new IllegalArgumentException(
                    "You cannot add your own account as a beneficiary.");
        }

        if (!"ACTIVE".equals(beneficiaryAccount.getAccountStatus())) {
            throw new IllegalArgumentException(
                    "Only active accounts can be added as beneficiaries.");
        }

        try {
            beneficiaryRepository.save(
                    customerId,
                    beneficiaryAccount.getAccountId(),
                    nickname
            );
        } catch (DuplicateKeyException ex) {
            throw new IllegalArgumentException(
                    "This account is already added as a beneficiary.");
        }
    }

    /**
     * Retrieves all beneficiaries saved by the authenticated customer.
     */
    public List<BeneficiaryResponse> getMyBeneficiaries(Long customerId) {

        return beneficiaryRepository.findByCustomerId(customerId);
    }

    /**
     * Retrieves a beneficiary only if it belongs to the authenticated customer.
     */
    public BeneficiaryResponse getBeneficiary(
            Long beneficiaryId, Long customerId) {

        return beneficiaryRepository
                .findByIdAndCustomerId(beneficiaryId, customerId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Beneficiary not found."));
    }

    /**
     * Changes the status of a beneficiary owned by the authenticated customer.
     */
    @Transactional
    public void updateBeneficiaryStatus(
            Long beneficiaryId,
            Long customerId,
            String status) {

        if (status == null || status.isBlank()) {
            throw new IllegalArgumentException("Beneficiary status is required.");
        }

        String newStatus = status.trim().toUpperCase();

        if (!newStatus.equals("ACTIVE") && !newStatus.equals("INACTIVE")) {
            throw new IllegalArgumentException("Invalid beneficiary status.");
        }

        int updated = beneficiaryRepository.updateStatus(
                beneficiaryId, customerId, newStatus);

        if (updated == 0) {
            throw new IllegalArgumentException("Beneficiary not found.");
        }
    }

    /**
     * Removes a beneficiary belonging to the authenticated customer.
     */
    @Transactional
    public void deleteBeneficiary(Long beneficiaryId, Long customerId) {

        int deleted = beneficiaryRepository.delete(beneficiaryId, customerId);

        if (deleted == 0) {
            throw new IllegalArgumentException("Beneficiary not found.");
        }
    }
}
