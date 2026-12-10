package com.banking.banking_transaction_system;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Entry point for the Banking Transaction Processing System Spring Boot application.
 */
@SpringBootApplication
public class BankingTransactionSystemApplication {

	/**
	 * Bootstraps the Spring application context and starts the embedded web server.
	 */
	public static void main(String[] args) {
		SpringApplication.run(BankingTransactionSystemApplication.class, args);
	}

}
