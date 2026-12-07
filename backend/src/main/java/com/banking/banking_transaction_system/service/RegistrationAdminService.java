
package com.banking.banking_transaction_system.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.banking.banking_transaction_system.dto.RegistrationApprovalResponse;
import com.banking.banking_transaction_system.dto.RegistrationReviewResponse;
import com.banking.banking_transaction_system.exception.RegistrationAlreadyReviewedException;
import com.banking.banking_transaction_system.exception.RegistrationRequestNotFoundException;
import com.banking.banking_transaction_system.repository.RegistrationRequestRepository;

@Service
public class RegistrationAdminService {

    private final RegistrationRequestRepository registrationRequestRepository;

    public RegistrationAdminService(
            RegistrationRequestRepository registrationRequestRepository) {

        this.registrationRequestRepository = registrationRequestRepository;
    }

    public List<RegistrationApprovalResponse> getPendingRegistrations() {
        return registrationRequestRepository.findPendingRequests();
    }

    @Transactional
    public RegistrationReviewResponse approveRegistration(
            Long requestId,
            Long adminUserId) {

        return reviewRegistration(
                requestId,
                adminUserId,
                "APPROVED",
                null
        );
    }

    @Transactional
    public RegistrationReviewResponse rejectRegistration(
            Long requestId,
            Long adminUserId,
            String rejectionReason) {

        if (rejectionReason == null || rejectionReason.isBlank()) {
            throw new IllegalArgumentException(
                    "Rejection reason is required"
            );
        }

        String reason = rejectionReason.trim();

        if (reason.length() > 500) {
            throw new IllegalArgumentException(
                    "Rejection reason cannot exceed 500 characters"
            );
        }

        return reviewRegistration(
                requestId,
                adminUserId,
                "REJECTED",
                reason
        );
    }

    private RegistrationReviewResponse reviewRegistration(
            Long requestId,
            Long adminUserId,
            String status,
            String rejectionReason) {

        int updatedRequests =
                registrationRequestRepository.reviewRequest(
                        requestId,
                        adminUserId,
                        status,
                        rejectionReason
                );

        if (updatedRequests == 0) {

            if (!registrationRequestRepository.existsById(requestId)) {
                throw new RegistrationRequestNotFoundException(
                        "Registration request not found"
                );
            }

            throw new RegistrationAlreadyReviewedException(
                    "This registration request has already been reviewed"
            );
        }

        int updatedUsers =
                registrationRequestRepository.updateCustomerApprovalStatus(
                        requestId,
                        status
                );

        if (updatedUsers == 0) {
            throw new IllegalStateException(
                    "Unable to update customer approval status"
            );
        }

        return new RegistrationReviewResponse(
                requestId,
                status,
                status.equals("APPROVED")
                        ? "Customer registration approved successfully"
                        : "Customer registration rejected successfully",
                LocalDateTime.now()
        );
    }
}
