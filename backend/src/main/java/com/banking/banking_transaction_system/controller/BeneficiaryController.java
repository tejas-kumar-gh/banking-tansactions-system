
package com.banking.banking_transaction_system.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.banking.banking_transaction_system.dto.AddBeneficiaryRequest;
import com.banking.banking_transaction_system.dto.BeneficiaryResponse;
import com.banking.banking_transaction_system.dto.BeneficiaryStatusRequest;
import com.banking.banking_transaction_system.security.AuthenticatedUser;
import com.banking.banking_transaction_system.service.BeneficiaryService;

@RestController
@RequestMapping("/api/beneficiaries")
public class BeneficiaryController {

    private final BeneficiaryService beneficiaryService;

    public BeneficiaryController(BeneficiaryService beneficiaryService) {
        this.beneficiaryService = beneficiaryService;
    }

    /**
     * Adds another customer's account to the authenticated customer's beneficiary list.
     */
    @PostMapping
    public ResponseEntity<Map<String, String>> addBeneficiary(
            @RequestBody AddBeneficiaryRequest request,
            Authentication authentication) {

        AuthenticatedUser user =
                (AuthenticatedUser) authentication.getPrincipal();

        beneficiaryService.addBeneficiary(user.getCustomerId(), request);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of("message", "Beneficiary added successfully."));
    }

    /**
     * Returns all beneficiaries saved by the authenticated customer.
     */
    @GetMapping
    public ResponseEntity<List<BeneficiaryResponse>> getMyBeneficiaries(
            Authentication authentication) {

        AuthenticatedUser user =
                (AuthenticatedUser) authentication.getPrincipal();

        return ResponseEntity.ok(
                beneficiaryService.getMyBeneficiaries(user.getCustomerId()));
    }

    /**
     * Returns details of a beneficiary owned by the authenticated customer.
     */
    @GetMapping("/{beneficiaryId}")
    public ResponseEntity<BeneficiaryResponse> getBeneficiary(
            @PathVariable Long beneficiaryId,
            Authentication authentication) {

        AuthenticatedUser user =
                (AuthenticatedUser) authentication.getPrincipal();

        return ResponseEntity.ok(
                beneficiaryService.getBeneficiary(
                        beneficiaryId, user.getCustomerId()));
    }

    /**
     * Activates or deactivates a beneficiary owned by the authenticated customer.
     */
    @PatchMapping("/{beneficiaryId}/status")
    public ResponseEntity<Map<String, String>> updateBeneficiaryStatus(
            @PathVariable Long beneficiaryId,
            @RequestBody BeneficiaryStatusRequest request,
            Authentication authentication) {

        AuthenticatedUser user =
                (AuthenticatedUser) authentication.getPrincipal();

        beneficiaryService.updateBeneficiaryStatus(
                beneficiaryId,
                user.getCustomerId(),
                request.getStatus());

        return ResponseEntity.ok(
                Map.of("message", "Beneficiary status updated successfully."));
    }

    /**
     * Deletes a beneficiary belonging to the authenticated customer.
     */
    @DeleteMapping("/{beneficiaryId}")
    public ResponseEntity<Map<String, String>> deleteBeneficiary(
            @PathVariable Long beneficiaryId,
            Authentication authentication) {

        AuthenticatedUser user =
                (AuthenticatedUser) authentication.getPrincipal();

        beneficiaryService.deleteBeneficiary(
                beneficiaryId, user.getCustomerId());

        return ResponseEntity.ok(
                Map.of("message", "Beneficiary deleted successfully."));
    }
}
