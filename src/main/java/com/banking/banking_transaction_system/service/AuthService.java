
package com.banking.banking_transaction_system.service;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.banking.banking_transaction_system.dto.LoginRequest;
import com.banking.banking_transaction_system.dto.LoginResponse;
import com.banking.banking_transaction_system.dto.RegisterRequest;
import com.banking.banking_transaction_system.exception.DuplicateCustomerException;
import com.banking.banking_transaction_system.exception.InvalidCredentialsException;
import com.banking.banking_transaction_system.model.AppUser;
import com.banking.banking_transaction_system.model.Customer;
import com.banking.banking_transaction_system.repository.AppUserRepository;
import com.banking.banking_transaction_system.repository.CustomerRepository;

@Service
public class AuthService {

    private final CustomerRepository customerRepository;
    private final AppUserRepository appUserRepository;
    private final PasswordEncoder passwordEncoder;
  private final JwtService jwtService;
   public AuthService(
        CustomerRepository customerRepository,
        AppUserRepository appUserRepository,
        PasswordEncoder passwordEncoder,
        JwtService jwtService) {

    this.customerRepository = customerRepository;
    this.appUserRepository = appUserRepository;
    this.passwordEncoder = passwordEncoder;
    this.jwtService = jwtService;
}

    @Transactional
    public Customer register(RegisterRequest request) {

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
            customer.setFullName(request.getFullName());
            customer.setEmail(request.getEmail());
            customer.setPhone(request.getPhone());

            Customer savedCustomer = customerRepository.save(customer);

            String passwordHash =
                passwordEncoder.encode(request.getPassword());

            com.banking.banking_transaction_system.model.AppUser user =
                new com.banking.banking_transaction_system.model.AppUser();

            user.setCustomerId(savedCustomer.getCustomerId());
            user.setPasswordHash(passwordHash);
            user.setRole("CUSTOMER");

            appUserRepository.save(user);

            return savedCustomer;

        } catch (DuplicateKeyException ex) {
            throw new DuplicateCustomerException(
                "Customer with this email already exists"
            );
        }
    }

    public LoginResponse login(LoginRequest request) {

    if (request.getEmail() == null || request.getEmail().isBlank()
            || request.getPassword() == null || request.getPassword().isBlank()) {
        throw new InvalidCredentialsException("Email and password are required");
    }

    AppUser user = appUserRepository.findByEmail(request.getEmail())
            .orElseThrow(() ->
                    new InvalidCredentialsException("Invalid email or password"));

    if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
        throw new InvalidCredentialsException("Invalid email or password");
    }

    String token = jwtService.generateToken(user, request.getEmail());

    return new LoginResponse(token, "Bearer", user.getCustomerId());
}
}
