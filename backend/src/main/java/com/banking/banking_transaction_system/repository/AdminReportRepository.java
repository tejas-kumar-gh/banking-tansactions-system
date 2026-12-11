
package com.banking.banking_transaction_system.repository;

import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.banking.banking_transaction_system.model.reports.CustomerSearchResult;
import com.banking.banking_transaction_system.model.reports.CustomerTransactionReport;
import com.banking.banking_transaction_system.model.reports.DailyTransactionReport;
import com.banking.banking_transaction_system.model.reports.FailedTransactionReport;
import com.banking.banking_transaction_system.model.reports.HighActivityAccountReport;
import com.banking.banking_transaction_system.model.reports.TopAccountReport;

/**
 * JDBC repository executing analytical SQL queries for admin dashboards,
 * transaction breakdowns, failure summaries, and customer search reports.
 */
@Repository
public class AdminReportRepository {

    private final JdbcTemplate jdbcTemplate;

    public AdminReportRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    /**
     * Returns the top 10 accounts ranked by successful transaction count and total volume.
     */
    public List<TopAccountReport> findTopAccounts() {

        String sql = """
                SELECT
                    a.account_id,
                    a.account_number,
                    c.full_name,
                    COUNT(t.transaction_record_id) AS transaction_count,
                    SUM(t.amount) AS total_amount
                FROM account a
                JOIN customer c
                    ON a.customer_id = c.customer_id
                JOIN banking_transaction t
                    ON (
                        t.source_account_id = a.account_id
                        OR t.destination_account_id = a.account_id
                    )
                WHERE t.transaction_status = 'SUCCESS'
                GROUP BY
                    a.account_id,
                    a.account_number,
                    c.full_name
                ORDER BY
                    transaction_count DESC,
                    total_amount DESC
                LIMIT 10
                """;

        return jdbcTemplate.query(sql, (rs, rowNum) ->
                new TopAccountReport(
                        rs.getLong("account_id"),
                        rs.getString("account_number"),
                        rs.getString("full_name"),
                        rs.getLong("transaction_count"),
                        rs.getBigDecimal("total_amount")
                )
        );
    }



/**
 * Aggregates failed transactions grouped by failure reason and error category.
 */

/**
 * Aggregates failed transactions by normalized failure reason
 * and error category.
 */
public List<FailedTransactionReport> findFailedTransactionsByReason() {

    String sql = """
            SELECT
                CASE
                    WHEN failure_reason LIKE '%Lock wait timeout exceeded%'
                        THEN 'Lock wait timeout exceeded'

                    WHEN failure_reason LIKE '%Insufficient balance%'
                         OR failure_reason LIKE '%Insufficient account balance%'
                        THEN 'Insufficient balance'

                    ELSE failure_reason
                END AS failure_reason,

                error_category,

                COUNT(*) AS failed_count

            FROM failed_transaction

            GROUP BY
                CASE
                    WHEN failure_reason LIKE '%Lock wait timeout exceeded%'
                        THEN 'Lock wait timeout exceeded'

                    WHEN failure_reason LIKE '%Insufficient balance%'
                         OR failure_reason LIKE '%Insufficient account balance%'
                        THEN 'Insufficient balance'

                    ELSE failure_reason
                END,
                error_category

            ORDER BY failed_count DESC
            """;

    return jdbcTemplate.query(sql, (rs, rowNum) ->
            new FailedTransactionReport(
                    rs.getString("failure_reason"),
                    rs.getString("error_category"),
                    rs.getLong("failed_count")
            )
    );
}



/**
 * Pivots successful daily transaction totals into deposit, withdrawal, and transfer columns.
 */
public List<DailyTransactionReport> findDailyTransactionAmounts() {

    String sql = """
            SELECT
                DATE(created_at) AS transaction_date,

                SUM(CASE
                    WHEN transaction_type = 'DEPOSIT'
                    THEN amount ELSE 0
                END) AS deposit_amount,

                SUM(CASE
                    WHEN transaction_type = 'WITHDRAWAL'
                    THEN amount ELSE 0
                END) AS withdrawal_amount,

                SUM(CASE
                    WHEN transaction_type = 'TRANSFER'
                    THEN amount ELSE 0
                END) AS transfer_amount

            FROM banking_transaction

            WHERE transaction_status = 'SUCCESS'

            GROUP BY DATE(created_at)

            ORDER BY transaction_date DESC
            """;

    return jdbcTemplate.query(sql, (rs, rowNum) ->
            new DailyTransactionReport(
                    rs.getDate("transaction_date").toLocalDate(),
                    rs.getBigDecimal("deposit_amount"),
                    rs.getBigDecimal("withdrawal_amount"),
                    rs.getBigDecimal("transfer_amount")
            )
    );
}


/**
 * Finds accounts whose successful transaction count strictly exceeds {@code threshold}.
 */
public List<HighActivityAccountReport> findHighActivityAccounts(
        long threshold) {

    String sql = """
            SELECT
                a.account_id,
                a.account_number,
                c.full_name,
                COUNT(t.transaction_record_id) AS transaction_count,
                SUM(t.amount) AS total_amount
            FROM account a
            JOIN customer c
                ON a.customer_id = c.customer_id
            JOIN banking_transaction t
                ON (
                    t.source_account_id = a.account_id
                    OR t.destination_account_id = a.account_id
                )
            WHERE t.transaction_status = 'SUCCESS'
            GROUP BY
                a.account_id,
                a.account_number,
                c.full_name
            HAVING COUNT(t.transaction_record_id) > ?
            ORDER BY
                transaction_count DESC
            """;

    return jdbcTemplate.query(sql, (rs, rowNum) ->
            new HighActivityAccountReport(
                    rs.getLong("account_id"),
                    rs.getString("account_number"),
                    rs.getString("full_name"),
                    rs.getLong("transaction_count"),
                    rs.getBigDecimal("total_amount")
            ),
            threshold
    );
}


/**
 * Performs a case-insensitive customer search by name or email, capped at 20 matches.
 */
public List<CustomerSearchResult> searchCustomers(String keyword) {

    String sql = """
            SELECT customer_id, full_name, email, phone
            FROM customer
            WHERE LOWER(full_name) LIKE LOWER(?)
               OR LOWER(email) LIKE LOWER(?)
            ORDER BY full_name
            LIMIT 20
            """;

    String searchPattern = "%" + keyword.trim() + "%";

    return jdbcTemplate.query(sql, (rs, rowNum) ->
            new CustomerSearchResult(
                    rs.getLong("customer_id"),
                    rs.getString("full_name"),
                    rs.getString("email"),
                    rs.getString("phone")
            ),
            searchPattern,
            searchPattern
    );
}

/**
 * Fetches paginated transaction history across all accounts owned by a customer,
 * left-joining failure reasons for failed attempts.
 */
public List<CustomerTransactionReport> findCustomerTransactionHistory(
        Long customerId, int page, int size) {

    // Left-join both source and destination accounts because deposits only populate destination_account_id
    // and withdrawals only populate source_account_id.
    String sql = """
            SELECT
                t.transaction_id,
                t.created_at,
                t.transaction_type,
                t.amount,
                t.transaction_status,
                source_account.account_number AS source_account_number,
                destination_account.account_number AS destination_account_number,
                f.failure_reason,
                f.error_category
            FROM banking_transaction t
            LEFT JOIN account source_account
                ON t.source_account_id = source_account.account_id
            LEFT JOIN account destination_account
                ON t.destination_account_id = destination_account.account_id
            LEFT JOIN failed_transaction f
                ON t.transaction_id = f.transaction_id
            WHERE source_account.customer_id = ?
               OR destination_account.customer_id = ?
            ORDER BY t.created_at DESC, t.transaction_record_id DESC
            LIMIT ? OFFSET ?
            """;

    long offset = (long) page * size;

    return jdbcTemplate.query(sql, (rs, rowNum) ->
            new CustomerTransactionReport(
                    rs.getString("transaction_id"),
                    rs.getTimestamp("created_at").toLocalDateTime(),
                    rs.getString("transaction_type"),
                    rs.getBigDecimal("amount"),
                    rs.getString("transaction_status"),
                    rs.getString("source_account_number"),
                    rs.getString("destination_account_number"),
                    rs.getString("failure_reason"),
                    rs.getString("error_category")
            ),
            customerId,
            customerId,
            size,
            offset
    );
}


/**
 * Counts total registered customer records.
 */
public long countTotalCustomers() {
    String sql = "SELECT COUNT(*) FROM customer";
    return jdbcTemplate.queryForObject(sql, Long.class);
}

/**
 * Counts total bank accounts across all statuses.
 */
public long countTotalAccounts() {
    String sql = "SELECT COUNT(*) FROM account";
    return jdbcTemplate.queryForObject(sql, Long.class);
}

/**
 * Counts total recorded transactions across all statuses.
 */
public long countTotalTransactions() {
    String sql = "SELECT COUNT(*) FROM banking_transaction";
    return jdbcTemplate.queryForObject(sql, Long.class);
}

/**
 * Counts accounts matching a given lifecycle status ({@code ACTIVE}, {@code INACTIVE}, or {@code BLOCKED}).
 */
public long countAccountsByStatus(String status) {
    String sql = """
            SELECT COUNT(*)
            FROM account
            WHERE account_status = ?
            """;

    return jdbcTemplate.queryForObject(sql, Long.class, status);
}

}
