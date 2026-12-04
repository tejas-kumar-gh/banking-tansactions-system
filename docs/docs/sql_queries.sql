-- ============================================================================
-- 1. DATABASE SELECTION & SCHEMA DEFINITION (DDL)
-- ============================================================================

-- Select the target database
USE banking_db;

-- Create an audit trail table to track account status changes over time
CREATE TABLE account_status_history (
    history_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    account_id BIGINT NOT NULL,
    previous_status VARCHAR(20) NOT NULL,
    new_status VARCHAR(20) NOT NULL,
    reason VARCHAR(255) NOT NULL,
    changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_status_history_account
        FOREIGN KEY (account_id)
        REFERENCES account(account_id),

    INDEX idx_status_history_account (account_id),
    INDEX idx_status_history_date (changed_at)
);

-- Create a composite index to optimize filtering by source account and sorting by date
CREATE INDEX idx_transaction_source_created
ON banking_transaction (source_account_id, created_at);

-- Inspect table structures and exact DDL definitions
DESCRIBE account;
DESCRIBE account_status_history;
SHOW CREATE TABLE customer;
SHOW CREATE TABLE account;
SHOW CREATE TABLE account_status_history;


-- ============================================================================
-- 2. SEEDING & DATA MODIFICATION (DML)
-- ============================================================================

-- Insert initial test accounts with a starting balance of 10,000.00
INSERT INTO account
    (account_number, customer_id, balance, account_status)
VALUES
    ('ACC1001', 1, 10000.00, 'ACTIVE'),
    ('ACC1002', 1, 10000.00, 'ACTIVE'),
    ('ACC1003', 2, 10000.00, 'ACTIVE'),
    ('ACC1004', 2, 10000.00, 'ACTIVE'),
    ('ACC1005', 3, 10000.00, 'ACTIVE');

-- Activate specific accounts
UPDATE account
SET account_status = 'ACTIVE'
WHERE account_number = 'ACC1001';

UPDATE account
SET account_status = 'ACTIVE'
WHERE account_number = 'ACC1005';


-- ============================================================================
-- 3. CUSTOMER, USER & ACCOUNT LOOKUPS
-- ============================================================================

-- List all customers
SELECT customer_id, full_name, email
FROM customer;

-- Find all users with the ADMIN role along with their customer details
SELECT
    c.customer_id,
    c.full_name,
    c.email,
    u.role
FROM customer c
JOIN app_user u ON c.customer_id = u.customer_id
WHERE u.role = 'ADMIN';

-- View all accounts sorted by account number
SELECT account_number, balance, account_status
FROM account
ORDER BY account_number;

-- Check balance or status for specific accounts
SELECT account_number, balance
FROM account
WHERE account_number = 'ACC1001';

SELECT account_number, account_status
FROM account
WHERE account_number = 'ACC1005';


-- ============================================================================
-- 4. ACCOUNT STATUS HISTORY QUERIES
-- ============================================================================

-- Fetch raw status history records ordered by most recent
SELECT *
FROM account_status_history
ORDER BY history_id DESC;

-- Fetch status history joined with account numbers (all accounts)
SELECT
    a.account_number,
    h.previous_status,
    h.new_status,
    h.reason,
    h.changed_at
FROM account_status_history h
JOIN account a ON a.account_id = h.account_id
ORDER BY h.history_id DESC;

-- Fetch chronological status history for a specific account ('ACC1005')
SELECT
    a.account_number,
    h.previous_status,
    h.new_status,
    h.reason,
    h.changed_at
FROM account_status_history h
JOIN account a ON a.account_id = h.account_id
WHERE a.account_number = 'ACC1005'
ORDER BY h.history_id;


-- ============================================================================
-- 5. TRANSACTION MONITORING, AUDITING & FAILURE DEBUGGING
-- ============================================================================

-- View the 20 most recent banking transactions
SELECT
    transaction_id,
    transaction_type,
    amount,
    transaction_status,
    created_at
FROM banking_transaction
ORDER BY created_at DESC
LIMIT 20;

-- View the latest transaction audit logs (by ID and by timestamp)
SELECT *
FROM transaction_audit
ORDER BY audit_id DESC
LIMIT 10;

SELECT
    transaction_id,
    event_type,
    description,
    created_at
FROM transaction_audit
ORDER BY created_at DESC
LIMIT 20;

-- View recent failed transactions alongside their parent transaction details
SELECT
    bt.transaction_id,
    bt.transaction_type,
    bt.amount,
    bt.transaction_status,
    ft.failure_reason,
    ft.error_category,
    ft.created_at
FROM failed_transaction ft
JOIN banking_transaction bt
    ON ft.transaction_id = bt.transaction_id
ORDER BY ft.created_at DESC
LIMIT 20;

-- Inspect the 5 most recent failure records directly
SELECT
    transaction_id,
    failure_reason,
    error_category
FROM failed_transaction
ORDER BY failure_id DESC
LIMIT 5;

-- Trace specific transactions by UUID or idempotency keys
SELECT *
FROM banking_transaction
WHERE transaction_id = 'c0a2bbc8-b256-407e-a768-7dc2547c5594';

SELECT *
FROM banking_transaction
WHERE idempotency_key IN ('failure-check-001', 'failure-check-002', 'failure-check-003');

-- End-to-end trace joining transaction, failure, and audit records for a specific idempotency key
SELECT
    bt.transaction_id,
    bt.idempotency_key,
    bt.transaction_type,
    bt.transaction_status,
    ft.failure_id,
    ta.audit_id
FROM banking_transaction bt
LEFT JOIN failed_transaction ft
    ON bt.transaction_id = ft.transaction_id
LEFT JOIN transaction_audit ta
    ON bt.transaction_id = ta.transaction_id
WHERE bt.idempotency_key = 'failure-check-001';


-- ============================================================================
-- 6. ANALYTICS & REPORTING
-- ============================================================================

-- Summarize total transaction count and volume grouped by type and status
SELECT
    transaction_type,
    transaction_status,
    COUNT(*) AS total_transactions,
    SUM(amount) AS total_amount
FROM banking_transaction
GROUP BY transaction_type, transaction_status
ORDER BY transaction_type, transaction_status;

-- Top 10 most active accounts by successful transaction count and total volume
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
LIMIT 10;

-- Row count checks across core transaction tables
SELECT COUNT(*) AS transaction_count FROM banking_transaction;
SELECT COUNT(*) AS failure_count FROM failed_transaction;
SELECT COUNT(*) AS audit_count FROM transaction_audit;


-- ============================================================================
-- 7. QUERY PERFORMANCE & EXECUTION PLANS (EXPLAIN)
-- ============================================================================

-- Analyze index usage when looking up an account by account_number
EXPLAIN
SELECT *
FROM account
WHERE account_number = 'ACC1001';

-- Analyze index usage (idx_transaction_source_created) for account transaction history
EXPLAIN
SELECT
    bt.transaction_id,
    bt.transaction_type,
    bt.amount,
    bt.transaction_status,
    bt.created_at
FROM banking_transaction bt
WHERE bt.source_account_id = 1
ORDER BY bt.created_at DESC;

-- Analyze join and aggregation performance for failure reporting
EXPLAIN
SELECT
    ft.failure_reason,
    ft.error_category,
    COUNT(*) AS total_failures,
    SUM(bt.amount) AS total_failed_amount
FROM failed_transaction ft
JOIN banking_transaction bt
    ON ft.transaction_id = bt.transaction_id
GROUP BY
    ft.failure_reason,
    ft.error_category
ORDER BY total_failures DESC;


-- ============================================================================
-- 8. DATABASE CLEANUP & RESET SCRIPTS (CAUTION: DESTRUCTIVE)
-- ============================================================================

-- Option A: Quickly wipe all transaction/audit/failure tables and reset auto-increments
SET FOREIGN_KEY_CHECKS = 0;

TRUNCATE TABLE transaction_audit;
TRUNCATE TABLE failed_transaction;
TRUNCATE TABLE banking_transaction;

SET FOREIGN_KEY_CHECKS = 1;

-- Option B: Full environment reset while preserving the Admin user & customer (ID = 3)
SET SQL_SAFE_UPDATES = 0;

START TRANSACTION;

-- 1. Delete child transaction records first to respect foreign keys
DELETE FROM transaction_audit;
DELETE FROM failed_transaction;
DELETE FROM banking_transaction;

-- 2. Clear performance test logs
DELETE FROM performance_test_metrics;
DELETE FROM performance_test_run;

-- 3. Delete all bank accounts
DELETE FROM account;

-- 4. Remove all non-admin app users and customer profiles
DELETE FROM app_user WHERE user_id <> 3;
DELETE FROM customer WHERE customer_id <> 3;

COMMIT;

SET SQL_SAFE_UPDATES = 1;
