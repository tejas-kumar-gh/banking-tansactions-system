CREATE TABLE IF NOT EXISTS customer (
    customer_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    phone VARCHAR(15),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS app_user (
    user_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    customer_id BIGINT NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL,
    approval_status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_app_user_customer
        FOREIGN KEY (customer_id) REFERENCES customer(customer_id),
    CONSTRAINT chk_app_user_role
        CHECK (role IN ('CUSTOMER', 'ADMIN')),
    CONSTRAINT chk_app_user_approval_status
        CHECK (approval_status IN ('PENDING', 'APPROVED', 'REJECTED'))
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS registration_request (
    request_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    customer_id BIGINT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    status_token_hash VARCHAR(64) NOT NULL UNIQUE,
    requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    reviewed_by BIGINT NULL,
    reviewed_at TIMESTAMP NULL,
    rejection_reason VARCHAR(500) NULL,
    CONSTRAINT fk_registration_customer
        FOREIGN KEY (customer_id) REFERENCES customer(customer_id),
    CONSTRAINT fk_registration_reviewer
        FOREIGN KEY (reviewed_by) REFERENCES app_user(user_id),
    CONSTRAINT chk_registration_status
        CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED'))
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS account (
    account_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    account_number VARCHAR(20) NOT NULL UNIQUE,
    customer_id BIGINT NOT NULL,
    balance DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    account_status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_account_customer
        FOREIGN KEY (customer_id) REFERENCES customer(customer_id),
    CONSTRAINT chk_account_balance CHECK (balance >= 0),
    CONSTRAINT chk_account_status
        CHECK (account_status IN ('ACTIVE', 'INACTIVE', 'BLOCKED')),
    INDEX idx_account_customer (customer_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS account_status_history (
    history_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    account_id BIGINT NOT NULL,
    previous_status VARCHAR(20) NOT NULL,
    new_status VARCHAR(20) NOT NULL,
    reason VARCHAR(500) NOT NULL,
    changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_account_status_history_account
        FOREIGN KEY (account_id) REFERENCES account(account_id),
    INDEX idx_account_status_history_account (account_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS banking_transaction (
    transaction_record_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    transaction_id VARCHAR(50) NOT NULL UNIQUE,
    idempotency_key VARCHAR(100) NULL UNIQUE,
    source_account_id BIGINT NULL,
    destination_account_id BIGINT NULL,
    amount DECIMAL(15,2) NOT NULL,
    transaction_type VARCHAR(20) NOT NULL,
    transaction_status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_transaction_source
        FOREIGN KEY (source_account_id) REFERENCES account(account_id),
    CONSTRAINT fk_transaction_destination
        FOREIGN KEY (destination_account_id) REFERENCES account(account_id),
    CONSTRAINT chk_transaction_amount CHECK (amount > 0),
    CONSTRAINT chk_transaction_type
        CHECK (transaction_type IN ('DEPOSIT', 'WITHDRAWAL', 'TRANSFER')),
    CONSTRAINT chk_transaction_status
        CHECK (transaction_status IN ('PENDING', 'SUCCESS', 'FAILED', 'REJECTED')),
    INDEX idx_transaction_source (source_account_id),
    INDEX idx_transaction_destination (destination_account_id),
    INDEX idx_transaction_status (transaction_status),
    INDEX idx_transaction_created (created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS transaction_audit (
    audit_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    transaction_id VARCHAR(50) NOT NULL,
    event_type VARCHAR(50) NOT NULL,
    description VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_audit_transaction
        FOREIGN KEY (transaction_id)
        REFERENCES banking_transaction(transaction_id),
    INDEX idx_audit_transaction (transaction_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS failed_transaction (
    failure_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    transaction_id VARCHAR(50) NOT NULL UNIQUE,
    failure_reason VARCHAR(255) NOT NULL,
    error_category VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_failed_transaction
        FOREIGN KEY (transaction_id)
        REFERENCES banking_transaction(transaction_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS performance_test_run (
    run_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    run_name VARCHAR(100),
    worker_count INT NOT NULL,
    total_transactions INT NOT NULL,
    test_status VARCHAR(20) NOT NULL,
    started_at DATETIME(3),
    completed_at DATETIME(3),
    duration_ms BIGINT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS performance_test_metrics (
    metric_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    run_id BIGINT NOT NULL UNIQUE,
    success_count INT DEFAULT 0,
    failed_count INT DEFAULT 0,
    rejected_count INT DEFAULT 0,
    technical_error_count INT DEFAULT 0,
    average_duration_ms DECIMAL(12,3),
    minimum_duration_ms BIGINT,
    maximum_duration_ms BIGINT,
    throughput_tps DECIMAL(12,3),
    success_rate DECIMAL(7,3),
    failure_rate DECIMAL(7,3),
    peak_active_threads INT,
    queue_capacity INT,
    db_max_pool_size INT,
    peak_db_active_connections INT,
    peak_db_idle_connections INT DEFAULT 0,
    peak_db_pending_threads INT DEFAULT 0,
    CONSTRAINT fk_performance_metrics_run
        FOREIGN KEY (run_id) REFERENCES performance_test_run(run_id)
) ENGINE=InnoDB;
