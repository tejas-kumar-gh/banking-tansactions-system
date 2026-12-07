
package com.banking.banking_transaction_system.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.banking.banking_transaction_system.dto.LoginRequest;
import com.banking.banking_transaction_system.dto.LoginResponse;
import com.banking.banking_transaction_system.dto.RegisterRequest;
import com.banking.banking_transaction_system.dto.RegisterResponse;
import com.banking.banking_transaction_system.exception.DuplicateCustomerException;
import com.banking.banking_transaction_system.exception.InvalidCredentialsException;
import com.banking.banking_transaction_system.exception.RegistrationNotApprovedException;
import com.banking.banking_transaction_system.model.AppUser;
import com.banking.banking_transaction_system.model.Customer;
import com.banking.banking_transaction_system.repository.AppUserRepository;
import com.banking.banking_transaction_system.repository.CustomerRepository;
import com.banking.banking_transaction_system.repository.RegistrationRequestRepository;

@Service
public class AuthService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final CustomerRepository customerRepository;
    private final AppUserRepository appUserRepository;
    private final RegistrationRequestRepository registrationRequestRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            CustomerRepository customerRepository,
            AppUserRepository appUserRepository,
            RegistrationRequestRepository registrationRequestRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {

        this.customerRepository = customerRepository;
        this.appUserRepository = appUserRepository;
        this.registrationRequestRepository = registrationRequestRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public RegisterResponse register(RegisterRequest request) {

        if (request.getFullName() == null
                || request.getFullName().isBlank()
                || request.getEmail() == null
                || request.getEmail().isBlank()
                || request.getPhone() == null
                || request.getPhone().isBlank()
                || request.getPassword() == null
                || request.getPassword().length() < 8) {

            throw new IllegalArgumentException(
                    "All fields are required and password must contain at least 8 characters"
            );
        }

        try {
            Customer customer = new Customer();
            customer.setFullName(request.getFullName().trim());
            customer.setEmail(request.getEmail().trim());
            customer.setPhone(request.getPhone().trim());

            Customer savedCustomer = customerRepository.save(customer);

            AppUser user = new AppUser();
            user.setCustomerId(savedCustomer.getCustomerId());
            user.setPasswordHash(
                    passwordEncoder.encode(request.getPassword())
            );
            user.setRole("CUSTOMER");
            user.setApprovalStatus("PENDING");

            appUserRepository.save(user);

            String statusToken = generateStatusToken();
            String statusTokenHash = hashToken(statusToken);

            registrationRequestRepository.save(
                    savedCustomer.getCustomerId(),
                    statusTokenHash
            );

            return new RegisterResponse(
                    "Registration submitted successfully. Your application is awaiting admin approval.",
                    "PENDING",
                    statusToken
            );

        } catch (DuplicateKeyException ex) {
            throw new DuplicateCustomerException(
                    "Customer with this email already exists"
            );
        }
    }


public LoginResponse login(LoginRequest request) {

    if (request.getEmail() == null || request.getEmail().isBlank()
            || request.getPassword() == null || request.getPassword().isBlank()) {

        throw new InvalidCredentialsException(
                "Email and password are required"
        );
    }

    AppUser user = appUserRepository.findByEmail(request.getEmail())
            .orElseThrow(() ->
                    new InvalidCredentialsException("Invalid email or password"));

    if (!passwordEncoder.matches(
            request.getPassword(),
            user.getPasswordHash())) {

        throw new InvalidCredentialsException(
                "Invalid email or password"
        );
    }

    if ("CUSTOMER".equals(user.getRole())
            && !"APPROVED".equals(user.getApprovalStatus())) {

        if ("PENDING".equals(user.getApprovalStatus())) {
            throw new RegistrationNotApprovedException(
                    "PENDING",
                    "Your registration is awaiting admin approval."
            );
        }

        if ("REJECTED".equals(user.getApprovalStatus())) {
            throw new RegistrationNotApprovedException(
                    "REJECTED",
                    "Your registration has been rejected. Check your registration status for details."
            );
        }

        throw new RegistrationNotApprovedException(
                user.getApprovalStatus(),
                "Your registration is not approved. Please contact the administrator."
        );
    }

    String token = jwtService.generateToken(user, request.getEmail());

    return new LoginResponse(
            token,
            "Bearer",
            user.getCustomerId()
    );
}


    private String generateStatusToken() {

        byte[] tokenBytes = new byte[32];
        SECURE_RANDOM.nextBytes(tokenBytes);

        return Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(tokenBytes);
    }

    private String hashToken(String token) {

        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");

            byte[] hash = digest.digest(
                    token.getBytes(StandardCharsets.UTF_8)
            );

            return HexFormat.of().formatHex(hash);

        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(
                    "Unable to generate registration token hash",
                    ex
            );
        }
    }
}
