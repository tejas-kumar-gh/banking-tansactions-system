# Entity Relationship Diagram

This ER diagram represents the core relational model used by the Java repositories and the database setup script supplied with this documentation.

```mermaid
erDiagram
    CUSTOMER ||--o{ ACCOUNT : owns
    CUSTOMER ||--o| APP_USER : authenticates_as
    ACCOUNT ||--o{ BANKING_TRANSACTION : source_account
    ACCOUNT ||--o{ BANKING_TRANSACTION : destination_account
    BANKING_TRANSACTION ||--o{ TRANSACTION_AUDIT : records
    BANKING_TRANSACTION ||--o| FAILED_TRANSACTION : may_have_failure
    PERFORMANCE_TEST_RUN ||--o| PERFORMANCE_TEST_METRICS : captures

    CUSTOMER {
        BIGINT customer_id PK
        VARCHAR full_name
        VARCHAR email UK
        VARCHAR phone
        TIMESTAMP created_at
    }

    APP_USER {
        BIGINT user_id PK
        BIGINT customer_id FK,UK
        VARCHAR password_hash
        VARCHAR role
        TIMESTAMP created_at
    }

    ACCOUNT {
        BIGINT account_id PK
        VARCHAR account_number UK
        BIGINT customer_id FK
        DECIMAL balance
        VARCHAR account_status
        TIMESTAMP created_at
    }

    BANKING_TRANSACTION {
        BIGINT transaction_record_id PK
        VARCHAR transaction_id UK
        VARCHAR idempotency_key UK
        BIGINT source_account_id FK
        BIGINT destination_account_id FK
        DECIMAL amount
        VARCHAR transaction_type
        VARCHAR transaction_status
        TIMESTAMP created_at
    }

    TRANSACTION_AUDIT {
        BIGINT audit_id PK
        VARCHAR transaction_id FK
        VARCHAR event_type
        VARCHAR description
        TIMESTAMP created_at
    }

    FAILED_TRANSACTION {
        BIGINT failure_id PK
        VARCHAR transaction_id FK,UK
        VARCHAR failure_reason
        VARCHAR error_category
        TIMESTAMP created_at
    }

    PERFORMANCE_TEST_RUN {
        BIGINT run_id PK
        VARCHAR run_name
        INT worker_count
        INT total_transactions
        VARCHAR test_status
        DATETIME started_at
        DATETIME completed_at
        BIGINT duration_ms
        TIMESTAMP created_at
    }

    PERFORMANCE_TEST_METRICS {
        BIGINT metric_id PK
        BIGINT run_id FK,UK
        INT success_count
        INT failed_count
        INT rejected_count
        INT technical_error_count
        DECIMAL average_duration_ms
        BIGINT minimum_duration_ms
        BIGINT maximum_duration_ms
        DECIMAL throughput_tps
        DECIMAL success_rate
        DECIMAL failure_rate
        INT peak_active_threads
        INT queue_capacity
        INT db_max_pool_size
        INT peak_db_active_connections
        INT peak_db_idle_connections
        INT peak_db_pending_threads
    }
```

## Relationship explanation

| Relationship | Cardinality | Meaning |
|---|---|---|
| Customer → Account | 1 : many | One customer can own multiple bank accounts. |
| Customer → App User | 1 : 0..1 | A customer can have one login record; admin bootstrap also creates a customer record for the administrator. |
| Account → Banking Transaction (source) | 1 : many | An account can be the source of multiple withdrawals or transfers. |
| Account → Banking Transaction (destination) | 1 : many | An account can receive multiple deposits or transfers. |
| Banking Transaction → Transaction Audit | 1 : many | A transaction can have multiple audit events. |
| Banking Transaction → Failed Transaction | 1 : 0..1 | A transaction can have one associated failure record. |
| Performance Test Run → Performance Test Metrics | 1 : 0..1 | A run can have one aggregate metrics record. |

## Important modelling decisions

1. `source_account_id` and `destination_account_id` are nullable because deposits have no source account and withdrawals have no destination account. Transfers use both.
2. `transaction_id` is a unique business identifier. `transaction_record_id` is the database primary key.
3. `idempotency_key` is nullable for legacy/system-generated records but must be unique when supplied by an API request.
4. `DECIMAL(15,2)` is used for money to avoid floating-point rounding errors.
5. The account balance check constraint prevents negative balances at the database level.
6. Transaction type and status are constrained to supported values.
7. Audit and failure records reference the transaction's unique business identifier.

> **Schema verification:** The currently inspected GitHub `main` version of `schema.sql` does not yet contain every column/table shown above. The diagram matches the corrected `docs/database-setup.sql` shipped with this documentation. Reconcile it with the final local schema before submission.
