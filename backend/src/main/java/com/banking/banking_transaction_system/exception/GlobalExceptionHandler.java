
package com.banking.banking_transaction_system.exception;

import java.util.Map;
import com.banking.banking_transaction_system.exception.RegistrationNotApprovedException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/**
 * Centralized REST exception handler that maps domain and security exceptions
 * to consistent JSON error payloads and HTTP status codes.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(AccountNotFoundException.class)
    public ResponseEntity<Map<String, String>> handleAccountNotFound(
            AccountNotFoundException ex) {

        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of(
                        "status", "NOT_FOUND",
                        "message", ex.getMessage()
                ));
    }

    @ExceptionHandler(CustomerNotFoundException.class)
    public ResponseEntity<Map<String, String>> handleCustomerNotFound(
            CustomerNotFoundException ex) {

        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of(
                        "status", "NOT_FOUND",
                        "message", ex.getMessage()
                ));
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<Map<String, String>> handleAccessDenied(
            AccessDeniedException ex) {

        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(Map.of(
                        "status", "FORBIDDEN",
                        "message", ex.getMessage()
                ));
    }

    @ExceptionHandler(InactiveAccountException.class)
    public ResponseEntity<Map<String, String>> handleInactiveAccount(
            InactiveAccountException ex) {

        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(Map.of(
                        "status", "FORBIDDEN",
                        "message", ex.getMessage()
                ));
    }

    @ExceptionHandler(InvalidTransactionException.class)
    public ResponseEntity<Map<String, String>> handleInvalidTransaction(
            InvalidTransactionException ex) {

        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of(
                        "status", "BAD_REQUEST",
                        "message", ex.getMessage()
                ));
    }

    @ExceptionHandler(InsufficientBalanceException.class)
    public ResponseEntity<Map<String, String>> handleInsufficientBalance(
            InsufficientBalanceException ex) {

        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of(
                        "status", "BAD_REQUEST",
                        "message", ex.getMessage()
                ));
    }

    @ExceptionHandler(DuplicateTransactionException.class)
    public ResponseEntity<Map<String, String>> handleDuplicateTransaction(
            DuplicateTransactionException ex) {

        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of(
                        "status", "CONFLICT",
                        "message", ex.getMessage()
                ));
    }

    @ExceptionHandler(DuplicateCustomerException.class)
    public ResponseEntity<Map<String, String>> handleDuplicateCustomer(
            DuplicateCustomerException ex) {

        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of(
                        "status", "CONFLICT",
                        "message", ex.getMessage()
                ));
    }

    @ExceptionHandler(InvalidCredentialsException.class)
    public ResponseEntity<Map<String, String>> handleInvalidCredentials(
            InvalidCredentialsException ex) {

        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of(
                        "status", "UNAUTHORIZED",
                        "message", ex.getMessage()
                ));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleIllegalArgument(
            IllegalArgumentException ex) {

        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of(
                        "status", "BAD_REQUEST",
                        "message", ex.getMessage()
                ));
    }


@ExceptionHandler(RegistrationNotApprovedException.class)
public ResponseEntity<Map<String, String>> handleRegistrationNotApproved(
        RegistrationNotApprovedException ex) {

    return ResponseEntity.status(HttpStatus.FORBIDDEN)
            .body(Map.of(
                    "status", ex.getApprovalStatus(),
                    "message", ex.getMessage()
            ));

            
}


@ExceptionHandler(RegistrationRequestNotFoundException.class)
public ResponseEntity<Map<String, String>> handleRegistrationRequestNotFound(
        RegistrationRequestNotFoundException ex) {

    return ResponseEntity.status(HttpStatus.NOT_FOUND)
            .body(Map.of(
                    "status", "NOT_FOUND",
                    "message", ex.getMessage()
            ));
}

@ExceptionHandler(RegistrationAlreadyReviewedException.class)
public ResponseEntity<Map<String, String>> handleRegistrationAlreadyReviewed(
        RegistrationAlreadyReviewedException ex) {

    return ResponseEntity.status(HttpStatus.CONFLICT)
            .body(Map.of(
                    "status", "CONFLICT",
                    "message", ex.getMessage()
            ));
}

@ExceptionHandler(RegistrationStatusNotFoundException.class)
public ResponseEntity<Map<String, String>> handleRegistrationStatusNotFound(
        RegistrationStatusNotFoundException ex) {

    return ResponseEntity.status(HttpStatus.NOT_FOUND)
            .body(Map.of("message", ex.getMessage()));
}
}
