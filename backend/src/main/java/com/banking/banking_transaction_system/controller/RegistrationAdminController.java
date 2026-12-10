
package com.banking.banking_transaction_system.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.banking.banking_transaction_system.dto.RegistrationApprovalResponse;
import com.banking.banking_transaction_system.dto.RegistrationReviewRequest;
import com.banking.banking_transaction_system.dto.RegistrationReviewResponse;
import com.banking.banking_transaction_system.security.AuthenticatedUser;
import com.banking.banking_transaction_system.service.RegistrationAdminService;

/**
 * Admin-only REST controller for reviewing pending customer registrations
 * under {@code /api/admin/registrations}.
 */
@RestController
@RequestMapping("/api/admin/registrations")
public class RegistrationAdminController {

    private final RegistrationAdminService registrationAdminService;

    public RegistrationAdminController(
            RegistrationAdminService registrationAdminService) {

        this.registrationAdminService = registrationAdminService;
    }

    /**
     * Lists all customer registration requests currently awaiting approval.
     */
    @GetMapping("/pending")
    public ResponseEntity<List<RegistrationApprovalResponse>> getPendingRegistrations() {

        return ResponseEntity.ok(
                registrationAdminService.getPendingRegistrations()
        );
    }

    /**
     * Approves a pending registration request on behalf of the authenticated admin.
     */
    @PatchMapping("/{requestId}/approve")
    public ResponseEntity<RegistrationReviewResponse> approveRegistration(
            @PathVariable Long requestId,
            @AuthenticationPrincipal AuthenticatedUser authenticatedUser) {

        RegistrationReviewResponse response =
                registrationAdminService.approveRegistration(
                        requestId,
                        authenticatedUser.getUserId()
                );

        return ResponseEntity.ok(response);
    }

    /**
     * Rejects a pending registration request with a mandatory rejection reason.
     */
    @PatchMapping("/{requestId}/reject")
    public ResponseEntity<RegistrationReviewResponse> rejectRegistration(
            @PathVariable Long requestId,
            @RequestBody RegistrationReviewRequest request,
            @AuthenticationPrincipal AuthenticatedUser authenticatedUser) {

        RegistrationReviewResponse response =
                registrationAdminService.rejectRegistration(
                        requestId,
                        authenticatedUser.getUserId(),
                        request.getRejectionReason()
                );

        return ResponseEntity.ok(response);
    }
}
