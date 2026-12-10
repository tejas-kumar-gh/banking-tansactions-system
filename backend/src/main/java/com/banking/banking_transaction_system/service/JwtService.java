
package com.banking.banking_transaction_system.service;

import java.util.Date;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.banking.banking_transaction_system.model.AppUser;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;

/**
 * Service responsible for signing HMAC-SHA JWT tokens and parsing/validating claims
 * on incoming API requests.
 */
@Service
public class JwtService {

    private final SecretKey secretKey;
    private final long expiration;

    /**
     * Initializes the HMAC signing key from a Base64-encoded secret and token TTL.
     */
    public JwtService(
            @Value("${banking.jwt.secret}") String secret,
            @Value("${banking.jwt.expiration}") long expiration) {

        this.secretKey = Keys.hmacShaKeyFor(
            Decoders.BASE64.decode(secret)
        );

        this.expiration = expiration;
    }

    /**
     * Generates a signed JWT embedding {@code userId}, {@code customerId}, {@code role},
     * and the user's email as subject.
     */
    public String generateToken(AppUser user, String email) {

        Date now = new Date();
        Date expiryDate = new Date(now.getTime() + expiration);

        return Jwts.builder()
                .subject(email)
                .claim("userId", user.getUserId())
                .claim("customerId", user.getCustomerId())
                .claim("role", user.getRole())
                .issuedAt(now)
                .expiration(expiryDate)
                .signWith(secretKey)
                .compact();
    }

    /**
     * Verifies the token signature and expiration and returns its claims payload.
     */
    public Claims extractClaims(String token) {

        return Jwts.parser()
                .verifyWith(secretKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    /**
     * Extracts the {@code userId} claim from a valid JWT.
     */
    public Long extractUserId(String token) {
        return extractClaims(token).get("userId", Long.class);
    }

    /**
     * Extracts the {@code customerId} claim from a valid JWT.
     */
    public Long extractCustomerId(String token) {
        return extractClaims(token).get("customerId", Long.class);
    }

    /**
     * Extracts the subject (email) from a valid JWT.
     */
    public String extractEmail(String token) {
        return extractClaims(token).getSubject();
    }

    /**
     * Extracts the authorization role claim from a valid JWT.
     */
    public String extractRole(String token) {
        return extractClaims(token).get("role", String.class);
    }

    /**
     * Returns {@code true} if the token signature is valid and unexpired.
     */
    public boolean isTokenValid(String token) {
        try {
            extractClaims(token);
            return true;
        } catch (Exception ex) {
            return false;
        }
    }
}
