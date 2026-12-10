
package com.banking.banking_transaction_system.repository;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import com.banking.banking_transaction_system.model.Account;

/**
 * JDBC repository for persisting and querying {@link Account} records, including
 * pessimistic row-level locking ({@code FOR UPDATE}) for concurrent balance updates.
 */
@Repository
public class AccountRepository {

    private final JdbcTemplate jdbcTemplate;

    public AccountRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    /**
     * Inserts a new bank account and populates its generated {@code accountId}.
     */
    public Account save(Account account) {

        String sql = """
                INSERT INTO account
                (account_number, customer_id, balance, account_status)
                VALUES (?, ?, ?, ?)
                """;

        KeyHolder keyHolder = new GeneratedKeyHolder();

        jdbcTemplate.update(connection -> {

            PreparedStatement ps = connection.prepareStatement(
                    sql, Statement.RETURN_GENERATED_KEYS);

            ps.setString(1, account.getAccountNumber());
            ps.setLong(2, account.getCustomerId());
            ps.setBigDecimal(3, account.getBalance());
            ps.setString(4, account.getAccountStatus());

            return ps;

        }, keyHolder);

        Number generatedId = keyHolder.getKey();

        account.setAccountId(generatedId.longValue());

        return account;
    }

    /**
     * Looks up an account by its unique account number without acquiring a database lock.
     */
    public Optional<Account> findByAccountNumber(String accountNumber) {

        String sql = """
                SELECT account_id, account_number, customer_id,
                       balance, account_status
                FROM account
                WHERE account_number = ?
                """;

        return jdbcTemplate.query(sql, (rs, rowNum) -> new Account(
                rs.getLong("account_id"),
                rs.getString("account_number"),
                rs.getLong("customer_id"),
                rs.getBigDecimal("balance"),
                rs.getString("account_status")), accountNumber).stream().findFirst();
    }

    /**
     * Loads an account using {@code SELECT ... FOR UPDATE} to acquire a pessimistic
     * write lock for the duration of the enclosing transaction.
     */
    public Optional<Account> findByAccountNumberForUpdate(String accountNumber) {

        String sql = """
                SELECT account_id, account_number, customer_id,
                       balance, account_status
                FROM account
                WHERE account_number = ?
                FOR UPDATE
                """;

        return jdbcTemplate.query(sql, (rs, rowNum) -> new Account(
                rs.getLong("account_id"),
                rs.getString("account_number"),
                rs.getLong("customer_id"),
                rs.getBigDecimal("balance"),
                rs.getString("account_status")), accountNumber).stream().findFirst();
    }

    /**
     * Updates the persisted balance for the specified account ID.
     */
    public void updateBalance(Long accountId, java.math.BigDecimal newBalance) {

        String sql = """
                UPDATE account
                SET balance = ?
                WHERE account_id = ?
                """;

        jdbcTemplate.update(sql, newBalance, accountId);
    }

    /**
     * Locks two accounts in deterministic {@code account_id} order to prevent deadlocks
     * when opposite-direction transfers run concurrently.
     */
    public List<Account> findAccountsForUpdate(String accountNumber1, String accountNumber2) {

        // Order by account_id before FOR UPDATE so every thread acquires row locks in the same sequence.
        String sql = """
                    SELECT account_id, account_number, customer_id, balance, account_status
                    FROM account
                    WHERE account_number IN (?, ?)
                    ORDER BY account_id
                    FOR UPDATE
                """;

        return jdbcTemplate.query(sql, (rs, rowNum) -> new Account(
                rs.getLong("account_id"),
                rs.getString("account_number"),
                rs.getLong("customer_id"),
                rs.getBigDecimal("balance"),
                rs.getString("account_status")), accountNumber1, accountNumber2);
    }

    /**
     * Returns all accounts belonging to a customer, ordered newest first.
     */
    public List<Account> findByCustomerId(Long customerId) {

    String sql = """
            SELECT account_id, account_number, customer_id,
                   balance, account_status
            FROM account
            WHERE customer_id = ?
            ORDER BY account_id DESC
            """;

    return jdbcTemplate.query(sql, (rs, rowNum) -> new Account(
            rs.getLong("account_id"),
            rs.getString("account_number"),
            rs.getLong("customer_id"),
            rs.getBigDecimal("balance"),
            rs.getString("account_status")
    ), customerId);
}


}
