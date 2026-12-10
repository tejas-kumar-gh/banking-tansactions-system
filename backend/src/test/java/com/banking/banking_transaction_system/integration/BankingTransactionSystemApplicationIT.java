package com.banking.banking_transaction_system.integration;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

/**
 * Smoke test ensuring the Spring Boot application context initializes cleanly.
 */
@SpringBootTest
@ActiveProfiles("test")
class BankingTransactionSystemApplicationIT {

	@Test
	void contextLoads() {
	}

}
