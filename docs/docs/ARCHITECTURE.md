# System Architecture

```mermaid
flowchart TB
    subgraph CLIENT["Client Layer"]
        CUSTOMER["Customer Browser"]
        ADMIN["Administrator Browser"]
        REACT["React 18 + Vite<br/>React Router + Tailwind CSS"]
        CUSTOMER --> REACT
        ADMIN --> REACT
    end

    subgraph API["Spring Boot Application — Java 17"]
        SECURITY["Spring Security<br/>JWT Authentication / Authorization"]
        CONTROLLERS["REST Controllers<br/>Auth • Customer • Account • Transaction<br/>Performance • Admin Reports*"]
        SERVICES["Service Layer<br/>Validation • Business Rules<br/>Transaction Boundaries"]
        TXPROCESS["Transaction Processing Service"]
        EXECUTOR["ExecutorService<br/>Configurable Worker Pool + Queue"]
        REPOSITORIES["Repository Layer<br/>Spring JdbcTemplate"]
        EXCEPTIONS["Custom Exceptions<br/>Global Exception Handler"]
        LOGGING["SLF4J + Logback<br/>Console + Rolling File"]
    end

    subgraph DATABASE["MySQL — banking_db"]
        CUSTOMER_T["customer"]
        USER_T["app_user"]
        ACCOUNT_T["account"]
        TX_T["banking_transaction"]
        AUDIT_T["transaction_audit"]
        FAILED_T["failed_transaction"]
        PERF_RUN["performance_test_run"]
        PERF_METRICS["performance_test_metrics"]
    end

    REACT -->|"HTTPS / JSON / JWT"| SECURITY
    SECURITY --> CONTROLLERS
    CONTROLLERS --> SERVICES
    SERVICES --> TXPROCESS
    TXPROCESS --> EXECUTOR
    EXECUTOR --> SERVICES
    SERVICES --> REPOSITORIES
    REPOSITORIES --> DATABASE

    SERVICES --> EXCEPTIONS
    CONTROLLERS --> EXCEPTIONS
    SERVICES --> LOGGING
    TXPROCESS --> LOGGING

    TX_T --- ACCOUNT_T
    ACCOUNT_T --- CUSTOMER_T
    USER_T --- CUSTOMER_T
    TX_T --- AUDIT_T
    TX_T --- FAILED_T
    PERF_RUN --- PERF_METRICS
```

`*` Admin Reports are shown as an application capability in the working project plan. Confirm that the report controller and frontend report page are included in the final committed branch before presenting them as part of a clean clone.

## Request processing flow

1. The browser sends an HTTP request to a Spring Boot REST endpoint.
2. Spring Security's JWT filter validates the bearer token and establishes the authenticated principal.
3. The controller validates request shape and passes the authenticated customer identity to the service.
4. The service applies business validations, such as positive amount, account ownership, active status and sufficient balance.
5. For a financial operation, Spring transaction management defines the database transaction boundary.
6. The repository uses `JdbcTemplate` to execute parameterized SQL.
7. Account rows are locked with `SELECT ... FOR UPDATE` before balance-sensitive operations.
8. A transfer locks both account rows in a consistent order, updates sender and receiver balances, writes the transaction status and audit event in one transaction.
9. If processing fails, the main transaction rolls back. The failure-recording service records failure information after rollback.
10. The controller returns the response; structured logs include operation and diagnostic context.

## Main layer responsibilities

| Layer | Responsibility |
|---|---|
| React frontend | User interface, routing, forms, client-side validation and API calls. |
| Security | JWT authentication, role checks and customer identity. |
| Controller | HTTP endpoints, request parsing and response status. |
| Service | Business rules, validation, transaction boundaries and orchestration. |
| Transaction processing | Submits transaction work to the configured executor and collects execution metrics. |
| Repository | Parameterized SQL using JdbcTemplate. |
| MySQL | Durable storage, constraints, indexes and row-level locks. |
| Exception handling | Converts application exceptions into consistent HTTP error responses. |
| Logging | Records operational and transaction diagnostics. |

## Concurrency and integrity

- A configurable `ThreadPoolExecutor` controls the number of transaction worker threads and queue capacity.
- Database row-level locks protect account balances from concurrent read-modify-write races.
- Transfer account rows are selected in a consistent order to reduce deadlock risk.
- Database transactions ensure sender debit and receiver credit commit or roll back together.
- Unique transaction identifiers and idempotency keys help prevent duplicate financial processing.
- Database constraints provide a final integrity layer.

## Performance measurement

The performance runner submits a controlled workload and stores run-level and metric-level results in `performance_test_run` and `performance_test_metrics`. The evaluator comparison should use the same transaction workload for 1, 5, 10 and 20 workers and should clearly state the throughput calculation.

> The diagram is a logical architecture view. Update names and arrows if the final local implementation differs from the checked-in source.
