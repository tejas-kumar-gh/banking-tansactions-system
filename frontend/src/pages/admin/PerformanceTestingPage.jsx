import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, RefreshCw, X } from 'lucide-react';
import {
  compareWorkerPerformance,
  getPerformanceResults,
  runPerformanceBenchmark,
} from '../../services/performanceService';
import { extractApiError } from '../../utils/formatters';
import GlassCard from '../../components/common/GlassCard';
import PrimaryButton from '../../components/common/PrimaryButton';
import DashboardLayout from '../../components/layout/DashboardLayout';
import ExecutionStatusBanner from '../../components/performance/ExecutionStatusBanner';
import LatestResultSummary from '../../components/performance/LatestResultSummary';
import PerformanceHistoryTable from '../../components/performance/PerformanceHistoryTable';
import TestConfigCard from '../../components/performance/TestConfigCard';
import WorkerComparisonTable from '../../components/performance/WorkerComparisonTable';

export default function PerformanceTestingPage() {
  const [transactionCount, setTransactionCount] = useState('50000');
  const [selectedWorkers, setSelectedWorkers] = useState(5);
  const [countError, setCountError] = useState('');

  const [results, setResults] = useState([]);
  const [comparisons, setComparisons] = useState([]);
  const [loadingResults, setLoadingResults] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [isRunning, setIsRunning] = useState(false);
  const [runningCount, setRunningCount] = useState(null);
  const [runError, setRunError] = useState('');
  const [liveResult, setLiveResult] = useState(null);

  const submittingRef = useRef(false);

  const fetchSavedPerformanceData = useCallback(async () => {
    setLoadingResults(true);
    setLoadError('');
    try {
      const [allResults, compareResults] = await Promise.all([
        getPerformanceResults(),
        compareWorkerPerformance(),
      ]);

      setResults(Array.isArray(allResults) ? allResults : []);
      setComparisons(Array.isArray(compareResults) ? compareResults : []);
    } catch (err) {
      setLoadError(
        extractApiError(err, 'Failed to load saved performance results from the server.')
      );
    } finally {
      setLoadingResults(false);
    }
  }, []);

  // Only fetch stored results and comparisons on mount — never auto-run POST /api/performance/run
  useEffect(() => {
    fetchSavedPerformanceData();
  }, [fetchSavedPerformanceData]);

  const handleTransactionCountChange = (value) => {
    setTransactionCount(value);
    if (countError) {
      setCountError('');
    }
  };

  const handleRunTest = async (e) => {
    e.preventDefault();
    if (submittingRef.current || isRunning) {
      return;
    }

    const trimmed = String(transactionCount).trim();
    const parsedCount = Number(trimmed);
    if (!trimmed || !Number.isInteger(parsedCount) || parsedCount <= 0) {
      setCountError('Enter a valid positive whole number of transactions (e.g. 50000).');
      return;
    }

    setCountError('');
    setRunError('');
    setLiveResult(null);
    submittingRef.current = true;
    setIsRunning(true);
    setRunningCount(parsedCount);

    try {
      const response = await runPerformanceBenchmark(
  parsedCount,
  selectedWorkers
);
      setLiveResult(response);
      await fetchSavedPerformanceData();
    } catch (err) {
      setRunError(
        extractApiError(err, 'Performance test execution failed. Please check the backend logs.')
      );
    } finally {
      submittingRef.current = false;
      setIsRunning(false);
      setRunningCount(null);
    }
  };

  const latestRun = results[0] || null;

  return (
    <DashboardLayout
      title="Performance Testing"
      subtitle="Configure transaction workloads, trigger backend benchmarks, and compare saved worker-thread performance."
      actions={
        <PrimaryButton
          variant="secondary"
          icon={RefreshCw}
          onClick={fetchSavedPerformanceData}
          disabled={loadingResults}
        >
          Refresh Results
        </PrimaryButton>
      }
    >
      <div className="space-y-6">
        {/* Inline Error Banner for Historical Results Loading */}
        {loadError && (
          <GlassCard className="border-rose-400/35 bg-rose-500/[0.08]" padding="p-4">
            <div role="alert" className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-300" />
                <div>
                  <p className="text-sm font-semibold text-rose-200">
                    Unable to Load Saved Results
                  </p>
                  <p className="mt-1 text-xs text-rose-100/90">{loadError}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLoadError('')}
                aria-label="Dismiss load error"
                className="rounded-lg p-1 text-rose-200/80 transition-colors hover:bg-white/10 hover:text-rose-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </GlassCard>
        )}

        {/* 3 & 4. Test Configuration Card + Run Performance Test Button */}
        <TestConfigCard
          transactionCount={transactionCount}
          onTransactionCountChange={handleTransactionCountChange}
          countError={countError}
          selectedWorkers={selectedWorkers}
          onSelectWorkers={setSelectedWorkers}
          isRunning={isRunning}
          onSubmit={handleRunTest}
        />

        {/* 5. Current Test Execution Status & Direct Backend Response */}
        <ExecutionStatusBanner
          isRunning={isRunning}
          runningTransactionCount={runningCount}
          runError={runError}
          onClearRunError={() => setRunError('')}
          liveResult={liveResult}
          latestSavedRun={latestRun}
          selectedWorkers={selectedWorkers}
        />

        {/* 6. Latest Test Result Summary */}
        <LatestResultSummary latestRun={latestRun} loading={loadingResults} />

        {/* 7. Performance Comparison Table */}
        <WorkerComparisonTable
          comparisons={comparisons}
          loading={loadingResults}
          selectedWorkers={selectedWorkers}
        />

        {/* 8. Previous Test History Table */}
        <PerformanceHistoryTable
          results={results}
          loading={loadingResults}
          onRefresh={fetchSavedPerformanceData}
        />
      </div>
    </DashboardLayout>
  );
}
