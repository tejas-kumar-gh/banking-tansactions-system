# Banking Transaction Processing System

A full-stack banking application built with Java, Spring Boot, MySQL, React and Vite. It supports customer registration, account management, secure financial transactions, administrative monitoring, transaction reporting and concurrent performance testing.

## 1. Features

### Customer Features
- Customer registration and login.
- JWT-based authentication and authorization.
- Create and view bank accounts.
- Deposit money into an account.
- Withdraw money from an account.
- Transfer money between accounts.
- View account-wise transaction history.
- Customer profile management.

### Administrator Features
- Admin dashboard.
- View and manage bank accounts.
- Activate or deactivate accounts.
- Monitor banking transactions.
- View failed transactions and failure reasons.
- Access five administrative reports:
  1. Top 10 accounts by transaction volume.
  2. Failed transactions grouped by reason.
  3. Daily transaction amounts by transaction type.
  4. Accounts with more than a specified number of transactions.
  5. Complete transaction history for a customer.
- Execute and monitor performance tests.
- Compare performance results across different worker-thread configurations.

### Transaction Processing and Reliability
- Database transaction management using Spring `@Transactional`.
- Account-level row locking using `SELECT ... FOR UPDATE`.
- Consistent account-locking order during transfers.
- Idempotency-key validation to prevent duplicate financial operations.
- Custom exceptions and centralized exception handling.
- Separate persistence of failed transactions and audit records.
- Concurrent transaction processing using Java `ExecutorService`.
- Transaction logging using SLF4J and Logback.

## 2. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 |
| Build Tool | Vite 6 |
| Styling | Tailwind CSS 4 |
| Icons | lucide-react |
| Routing | React Router 7 |
| HTTP Client | Axios |
| Backend | Java 17 |
| Framework | Spring Boot 4.2.0 |
| API | Spring Web MVC / REST |
| Security | Spring Security and JWT |
| Database | MySQL |
| Database Access | Spring JDBC / JdbcTemplate |
| Build Tool | Maven Wrapper |
| Concurrency | Java ExecutorService / ThreadPoolExecutor |
| Logging | SLF4J and Logback |
| Testing | JUnit 5 and Spring Boot Test |

## 3. Project Structure

```text
banking-tansactions-system/
│
├── backend/
│   ├── .mvn/
│   ├── mvnw
│   ├── mvnw.cmd
│   ├── pom.xml
│   │
│   └── src/
│       ├── main/
│       │   ├── java/
│       │   │   └── com/banking/banking_transaction_system/
│       │   │       ├── config/
│       │   │       ├── controller/
│       │   │       ├── dto/
│       │   │       ├── exception/
│       │   │       ├── model/
│       │   │       ├── repository/
│       │   │       ├── security/
│       │   │       └── service/
│       │   │
│       │   └── resources/
│       │       ├── application.properties
│       │       ├── schema.sql
│       │       └── logback-spring.xml
│       │
│       └── test/
│
└── frontend/
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── components/
        ├── context/
        ├── hooks/
        ├── pages/
        ├── services/
        └── utils/
```

## 4. Prerequisites

Install the following software:

1. **Java JDK 17**
2. **MySQL Server 8.x**
3. **Node.js and npm**
4. **Git**

Maven does not need to be installed globally because the project includes the Maven Wrapper.

Verify the installations using PowerShell:

```powershell
java -version
node --version
npm --version
git --version
```

## 5. Clone the Repository

```powershell
git clone https://github.com/tejas-kumar-gh/banking-tansactions-system.git

cd banking-tansactions-system
```

If you already have the repository:

```powershell
git pull
```

## 6. Database Setup

### Step 1: Start MySQL

Start your MySQL Server using MySQL Workbench or the MySQL service.

### Step 2: Execute the database schema

The project includes its database schema at:

```text
backend/src/main/resources/schema.sql
```

The script creates the `banking_db` database and its required tables.

You can execute the script using MySQL Workbench:

1. Open MySQL Workbench.
2. Open `backend/src/main/resources/schema.sql`.
3. Execute the complete SQL script.

Alternatively, from the repository root, use PowerShell:

```powershell
cmd /c "mysql -u root -p < backend\src\main\resources\schema.sql"
```

Enter your MySQL password when prompted.

### Step 3: Verify the database

Execute:

```sql
USE banking_db;

SHOW TABLES;
```

The database contains these eight tables:

| Table | Purpose |
|---|---|
| `customer` | Stores customer information. |
| `app_user` | Stores login credentials and user roles. |
| `account` | Stores bank account details and balances. |
| `banking_transaction` | Stores deposit, withdrawal and transfer records. |
| `transaction_audit` | Stores transaction audit events. |
| `failed_transaction` | Stores failed transaction details. |
| `performance_test_run` | Stores performance-test execution details. |
| `performance_test_metrics` | Stores performance-test metrics. |

**Important:** The schema creates the database structure, not the predefined performance-test accounts. Register customers and create accounts for normal application usage. The performance-test setup has additional account requirements described in Section 13.

## 7. Configure and Run the Backend

Open a PowerShell terminal from the repository root.

Navigate to the backend:

```powershell
cd .\backend
```

Configure your MySQL credentials:

```powershell
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = "YOUR_MYSQL_PASSWORD"
```

Replace `YOUR_MYSQL_PASSWORD` with your actual MySQL password.

Run the backend:

```powershell
.\mvnw.cmd spring-boot:run
```

The backend will start at:

```text
http://localhost:8080
```

Keep this terminal running while using the frontend.

### Backend Configuration

The application uses the following default configuration:

| Configuration | Value |
|---|---|
| Database | `banking_db` |
| Database URL | `jdbc:mysql://localhost:3306/banking_db` |
| Backend Port | `8080` |
| Default Executor Threads | `5` |
| Executor Queue Capacity | `1000` |
| Hikari Maximum Pool Size | `25` |
| Hikari Minimum Idle Connections | `5` |
| JWT Expiration | `3600000 ms` (1 hour) |

### Create the Initial Administrator

The project includes an optional administrator bootstrap mechanism.

To enable it, set these environment variables in the backend terminal before starting Spring Boot:

```powershell
$env:ADMIN_BOOTSTRAP_ENABLED = "true"
$env:ADMIN_NAME = "System Administrator"
$env:ADMIN_EMAIL = "admin@example.com"
$env:ADMIN_PHONE = "9999999999"
$env:ADMIN_PASSWORD = "Use-A-Strong-Password-Here"
```

The password must contain at least 12 characters.

Start the backend after setting the variables. The bootstrap runner creates an administrator account when one does not already exist for that customer.

After successful creation, disable bootstrap for normal application runs:

```powershell
$env:ADMIN_BOOTSTRAP_ENABLED = "false"
```

Do not commit real administrator credentials or production secrets to GitHub.

**Security note:** Replace the development JWT secret configured in `application.properties` with a securely managed secret before production deployment.

## 8. Configure and Run the Frontend

Open a second PowerShell terminal from the repository root.

Navigate to the frontend:

```powershell
cd .\frontend
```

Install dependencies:

```powershell
npm install
```

Start the development server:

```powershell
npm run dev
```

Open the URL displayed in the terminal. The default Vite address is:

```text
http://localhost:5173
```

The Vite configuration proxies `/api` requests to the backend running on port `8080`.

### Build the Frontend

```powershell
npm run build
```

### Preview the Production Build

```powershell
npm run preview
```

## 9. Main API Endpoints

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a new customer. |
| POST | `/api/auth/login` | Authenticate a customer or administrator. |

### Account Management

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/accounts` | Create a bank account. |
| GET | `/api/accounts/my-accounts` | Retrieve the authenticated customer's accounts. |
| PATCH | `/api/accounts/{accountNumber}/status` | Update an account's status (admin only). |

### Transaction Management

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/transactions/deposit` | Deposit money. |
| POST | `/api/transactions/withdraw` | Withdraw money. |
| POST | `/api/transactions/transfer` | Transfer money between accounts. |
| GET | `/api/transactions/history/{accountNumber}` | Retrieve account transaction history. |

### Admin Reports

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/admin/reports/top-accounts` | Retrieve top accounts by transaction volume. |
| GET | `/api/admin/reports/failed-transactions` | Retrieve failed transactions grouped by reason. |
| GET | `/api/admin/reports/daily-transactions` | Retrieve daily transaction amounts by type. |
| GET | `/api/admin/reports/high-activity?threshold=100` | Retrieve accounts exceeding a transaction threshold. |
| GET | `/api/admin/reports/customers/search?keyword=...` | Search customers. |
| GET | `/api/admin/reports/customer/{customerId}/transactions?page=0&size=20` | Retrieve paginated customer transaction history. |

### Performance Testing

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/performance/run` | Execute a performance test. |
| GET | `/api/performance/results` | Retrieve performance-test results. |
| GET | `/api/performance/compare` | Compare performance-test runs. |

**Authentication:** Registration and login are public. Other protected endpoints require a valid JWT. Administrative report and account-status operations require an administrator role.

## 10. Example API Requests

### Customer Registration

**POST** `/api/auth/register`

```json
{
  "fullName": "Test Customer",
  "email": "customer@example.com",
  "phone": "9876543210",
  "password": "StrongPassword123"
}
```

### Customer Login

**POST** `/api/auth/login`

```json
{
  "email": "customer@example.com",
  "password": "StrongPassword123"
}
```

Use the returned authentication token for protected requests.

### Create Bank Account

**POST** `/api/accounts`

```json
{
  "initialBalance": 10000.00
}
```

The account is associated with the authenticated customer.

### Deposit

**POST** `/api/transactions/deposit`

```json
{
  "accountNumber": "YOUR_ACCOUNT_NUMBER",
  "amount": 500.00
}
```

### Withdrawal

**POST** `/api/transactions/withdraw`

```json
{
  "accountNumber": "YOUR_ACCOUNT_NUMBER",
  "amount": 100.00
}
```

### Transfer

**POST** `/api/transactions/transfer`

```json
{
  "fromAccountNumber": "SOURCE_ACCOUNT_NUMBER",
  "toAccountNumber": "DESTINATION_ACCOUNT_NUMBER",
  "amount": 250.00
}
```

For deposit, withdrawal and transfer, include these headers:

```http
Authorization: Bearer YOUR_JWT_TOKEN
Idempotency-Key: unique-request-key-001
Content-Type: application/json
```

Every new financial request should use a new idempotency key. Reusing an existing key is handled as a duplicate request.

Use account numbers generated in your own database. Example account numbers are not guaranteed to exist in a newly created database.

## 11. Transaction Integrity and Reliability

The system uses multiple mechanisms to maintain financial data consistency.

### Database Transactions

Financial operations use Spring's `@Transactional` mechanism so related database changes succeed or roll back together.

### Pessimistic Row Locking

The application uses:

```sql
SELECT ... FOR UPDATE
```

This locks the selected account row while a financial operation is being processed.

It prevents concurrent operations from modifying the same account balance without proper coordination.

### Transfer Locking

For transfers, both participating account rows are locked in a consistent order.

The application then:
1. Validates the source and destination accounts.
2. Checks account status.
3. Checks available balance.
4. Deducts the amount from the source account.
5. Adds the amount to the destination account.
6. Records the transaction.

The operations are performed within a database transaction.

### Idempotency

Every deposit, withdrawal and transfer request requires an `Idempotency-Key`.

The key is stored with a unique database constraint to prevent duplicate financial processing when a client retries a request.

### Failure Handling

When a financial operation fails:
- The main transaction is rolled back.
- The failure-recording service runs separately using `REQUIRES_NEW`.
- Failed transaction information is persisted.
- An audit event is recorded.

This allows failed-operation information to remain available even when the original financial transaction rolls back.

## 12. Automated Testing

Navigate to the backend directory:

```powershell
cd .\backend
```

Run the complete test suite:

```powershell
.\mvnw.cmd clean test
```

The project includes tests covering areas such as:

- Application context and startup.
- Customer service operations.
- Account ownership validation.
- Account status management.
- Security and authentication.
- Transaction controller behavior.
- Concurrent withdrawals.
- Idempotency and duplicate transaction handling.

Run individual test classes when required:

```powershell
.\mvnw.cmd -Dtest=TransactionConcurrencyTest test
```

```powershell
.\mvnw.cmd -Dtest=TransactionIdempotencyTest test
```

Always use the output from the latest test run when reporting the test count and result.

## 13. Performance Testing

The system includes a performance-testing module to evaluate transaction processing under different worker-thread configurations.

### Supported Worker Configurations

| Test | Worker Threads |
|---|---:|
| Run 1 | 1 |
| Run 2 | 5 |
| Run 3 | 10 |
| Run 4 | 20 |

### Execute a Performance Test

**POST** `/api/performance/run`

Example request:

```json
{
  "transactionCount": 50000,
  "workerThreads": 5
}
```

The current performance runner executes **deposit-only transactions**. It does not represent a mixed workload of deposits, withdrawals and transfers.

### Important Database Requirement

The current runner uses these predefined test accounts:

| Account Number | Customer ID |
|---|---:|
| ACC1001 | 1 |
| ACC1002 | 1 |
| ACC1003 | 2 |
| ACC1004 | 2 |
| ACC1005 | 3 |

These accounts and their matching customers must exist in the database before running the performance test.

A newly created database does not automatically contain these test accounts. Prepare the required test data and verify account ownership before starting a benchmark.

### Metrics Collected

The performance module stores metrics including:

- Total transactions.
- Successful transactions.
- Failed transactions.
- Rejected transactions.
- Technical errors.
- Average transaction duration.
- Minimum transaction duration.
- Maximum transaction duration.
- Throughput (TPS).
- Success rate.
- Failure rate.
- Peak active threads.
- Queue capacity.
- Database connection-pool observations.

Performance runs are stored in:

- `performance_test_run`
- `performance_test_metrics`

For a fair comparison, keep the transaction count, database configuration, test accounts and machine conditions consistent across worker configurations.

Do not present historical benchmark values as current results. Use the results recorded by the final submitted build.

## 14. Logging and Monitoring

The application uses SLF4J and Logback for logging.

Logs are written to the console and the rolling log file:

```text
backend/logs/banking-application.log
```

Transaction logs help monitor:
- Transaction identifiers.
- Transaction type.
- Account references.
- Transaction amount.
- Processing duration.
- Worker-thread information.
- Success, failure and rejection details.
- Exception information.

The logging configuration is available at:

```text
backend/src/main/resources/logback-spring.xml
```

## 15. Database Entity Relationship Diagram

The following diagram represents the main database relationships.

```mermaid
erDiagram
    CUSTOMER ||--o| APP_USER : has
    CUSTOMER ||--o{ ACCOUNT : owns

    ACCOUNT ||--o{ BANKING_TRANSACTION : source
    ACCOUNT ||--o{ BANKING_TRANSACTION : destination

    BANKING_TRANSACTION ||--o{ TRANSACTION_AUDIT : records
    BANKING_TRANSACTION ||--o| FAILED_TRANSACTION : failure

    PERFORMANCE_TEST_RUN ||--o| PERFORMANCE_TEST_METRICS : produces

    CUSTOMER {
        bigint customer_id PK
        varchar full_name
        varchar email UK
        varchar phone
        timestamp created_at
    }

    APP_USER {
        bigint user_id PK
        bigint customer_id FK
        varchar password_hash
        varchar role
        timestamp created_at
    }

    ACCOUNT {
        bigint account_id PK
        varchar account_number UK
        bigint customer_id FK
        decimal balance
        varchar account_status
        timestamp created_at
    }

    BANKING_TRANSACTION {
        bigint transaction_record_id PK
        varchar transaction_id UK
        varchar idempotency_key UK
        bigint source_account_id FK
        bigint destination_account_id FK
        decimal amount
        varchar transaction_type
        varchar transaction_status
        timestamp created_at
    }

    TRANSACTION_AUDIT {
        bigint audit_id PK
        varchar transaction_id FK
        varchar event_type
        text description
        timestamp created_at
    }

    FAILED_TRANSACTION {
        bigint failure_id PK
        varchar transaction_id FK
        text failure_reason
        varchar error_category
        timestamp created_at
    }

    PERFORMANCE_TEST_RUN {
        bigint run_id PK
        varchar run_name
        int worker_count
        int total_transactions
        varchar test_status
        timestamp started_at
        timestamp completed_at
        bigint duration_ms
        timestamp created_at
    }

    PERFORMANCE_TEST_METRICS {
        bigint metric_id PK
        bigint run_id FK
        int success_count
        int failed_count
        int rejected_count
        int technical_error_count
        decimal average_duration_ms
        decimal throughput_tps
        decimal success_rate
        decimal failure_rate
    }
```

## 16. System Architecture Diagram

The application follows a layered full-stack architecture.

```mermaid
flowchart TB
    USER["Customer / Administrator"]

    subgraph FRONTEND["Frontend - React + Vite"]
        UI["React Pages and Components"]
        ROUTER["React Router"]
        AXIOS["Axios API Services"]
        AUTH["Authentication Context"]
    end

    subgraph BACKEND["Backend - Spring Boot"]
        SECURITY["Spring Security + JWT"]
        CONTROLLER["REST Controllers"]
        SERVICE["Service Layer"]
        REPOSITORY["Repository Layer - JdbcTemplate"]
        EXECUTOR["ExecutorService"]
        FAILURE["Failure Recording Service"]
        LOGGING["SLF4J + Logback"]
    end

    subgraph DATABASE["MySQL Database"]
        CUSTOMER["Customer and App User"]
        ACCOUNT["Account"]
        TRANSACTION["Banking Transaction"]
        AUDIT["Transaction Audit"]
        FAILED["Failed Transaction"]
        PERFORMANCE["Performance Run and Metrics"]
    end

    USER --> UI
    UI --> ROUTER
    ROUTER --> AXIOS
    AUTH --> AXIOS

    AXIOS -->|"HTTP / REST"| SECURITY
    SECURITY --> CONTROLLER
    CONTROLLER --> SERVICE
    SERVICE --> REPOSITORY
    SERVICE --> EXECUTOR
    SERVICE --> FAILURE

    REPOSITORY --> CUSTOMER
    REPOSITORY --> ACCOUNT
    REPOSITORY --> TRANSACTION
    REPOSITORY --> AUDIT
    FAILURE --> FAILED
    EXECUTOR --> PERFORMANCE

    SERVICE --> LOGGING
    EXECUTOR --> LOGGING
```

## 17. Troubleshooting

### Backend Cannot Connect to MySQL

- Ensure MySQL Server is running.
- Confirm that `banking_db` exists.
- Check the `DB_USERNAME` and `DB_PASSWORD` environment variables.
- Verify that MySQL is listening on port `3306`.

### Table Does Not Exist or Unknown Column

- Confirm that the correct database is selected.
- Execute the latest `backend/src/main/resources/schema.sql` against the intended database.
- Inspect table definitions using:

```sql
SHOW CREATE TABLE banking_transaction;
```

- Ensure the database schema matches the current application code.

### Frontend Cannot Connect to Backend

- Confirm that Spring Boot is running on port `8080`.
- Confirm that Vite is running on port `5173`.
- Check `frontend/vite.config.js`.
- Inspect failed requests in the browser's Network tab.

### Login or Authorization Fails

- Confirm that the customer is registered.
- Verify that an associated record exists in `app_user`.
- Confirm that the correct email and password are being used.
- Obtain a fresh JWT by logging in again.
- For administrator features, verify that the user has the ADMIN role.

### Performance Test Fails

- Confirm that all five predefined test accounts exist.
- Verify their associated customer IDs.
- Ensure the accounts are active.
- Confirm that the database and backend are running correctly.

### Maven Tests Fail

Run:

```powershell
.\mvnw.cmd clean test
```

Inspect the first failing test and its underlying exception to identify the cause.

## 18. Evaluation Checklist

Before submitting the project, verify the following:

- [ ] Database schema executes successfully.
- [ ] Backend starts using Java 17.
- [ ] Frontend starts successfully.
- [ ] Customer registration and login work.
- [ ] JWT authentication and authorization work.
- [ ] Account creation and account management work.
- [ ] Deposits work correctly.
- [ ] Withdrawals work correctly.
- [ ] Transfers update both account balances correctly.
- [ ] Insufficient balance is handled correctly.
- [ ] Concurrent withdrawals do not corrupt account balances.
- [ ] Duplicate requests are prevented using idempotency keys.
- [ ] Failed transactions and audit records are persisted.
- [ ] All five administrative reports are accessible.
- [ ] Performance tests execute with the required test accounts.
- [ ] Performance results are saved and can be compared.
- [ ] Logging records transaction processing information.
- [ ] ER diagram matches the database schema.
- [ ] Architecture diagram matches the implementation.
- [ ] `.\mvnw.cmd clean test` completes successfully.
- [ ] `npm run build` completes successfully.

---

**GitHub Repository:**  
https://github.com/tejas-kumar-gh/banking-tansactions-system

**Backend:** Java 17 | Spring Boot | MySQL | JDBC

**Frontend:** React | Vite | Tailwind CSS

**Project:** Banking Transaction Processing System
