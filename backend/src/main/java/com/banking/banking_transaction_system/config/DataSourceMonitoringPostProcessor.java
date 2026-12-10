
package com.banking.banking_transaction_system.config;

import java.sql.Connection;
import java.sql.SQLException;

import javax.sql.DataSource;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.config.BeanPostProcessor;
import org.springframework.jdbc.datasource.DelegatingDataSource;
import org.springframework.stereotype.Component;

import com.banking.banking_transaction_system.service.PerformanceMetricsCollector;

/**
 * {@link BeanPostProcessor} that wraps the primary {@link DataSource} to measure
 * JDBC connection acquisition wait times during load and concurrency tests.
 */
@Component
public class DataSourceMonitoringPostProcessor implements BeanPostProcessor {

    // Resolved lazily via ObjectProvider to avoid circular dependency during DataSource startup.
    private final ObjectProvider<PerformanceMetricsCollector> metricsCollectorProvider;

    public DataSourceMonitoringPostProcessor(
            ObjectProvider<PerformanceMetricsCollector> metricsCollectorProvider) {
        this.metricsCollectorProvider = metricsCollectorProvider;
    }

    /**
     * Wraps the {@code dataSource} bean in a {@link DelegatingDataSource} that records
     * how long threads wait to borrow a connection from the pool.
     */
    @Override
    public Object postProcessAfterInitialization(Object bean, String beanName) {

        if ("dataSource".equals(beanName) && bean instanceof DataSource dataSource) {

            return new DelegatingDataSource(dataSource) {

                @Override
                public Connection getConnection() throws SQLException {
                    long startTime = System.nanoTime();

                    try {
                        return super.getConnection();
                    } finally {
                        // Record pool wait latency even when connection acquisition fails.
                        metricsCollectorProvider.getObject()
                                .recordConnectionWaitTime(System.nanoTime() - startTime);
                    }
                }

                @Override
                public Connection getConnection(String username, String password)
                        throws SQLException {
                    long startTime = System.nanoTime();

                    try {
                        return super.getConnection(username, password);
                    } finally {
                        metricsCollectorProvider.getObject()
                                .recordConnectionWaitTime(System.nanoTime() - startTime);
                    }
                }
            };
        }

        return bean;
    }
}
