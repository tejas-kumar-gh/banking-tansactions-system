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

// Primary admin benchmarking console for configuring worker counts (1/5/10/20) and comparing TPS scaling.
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

  useEffect(() => {
    fetchSavedPerformanceData();
  }, [fetchSavedPerformanceData]);

  const handleTransactionCountChange = (value) => {
    setTransactionCount(value);
    if (countError) {
      setCountError('');
    }
  };

  // Validates workload size, prevents duplicate submissions via submittingRef, and refreshes results after completion.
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
      const response = await runPerformanceBenchmark(parsedCount, selectedWorkers);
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
        {loadError && (
          <GlassCard className="border-red-200 bg-red-50" padding="p-4">
            <div role="alert" className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                <div>
                  <p className="text-sm font-semibold text-red-900">
                    Unable to Load Saved Results
                  </p>
                  <p className="mt-1 text-xs text-red-700">{loadError}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLoadError('')}
                aria-label="Dismiss load error"
                className="rounded-lg p-1 text-red-700 transition-colors hover:bg-red-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </GlassCard>
        )}

        <TestConfigCard
          transactionCount={transactionCount}
          onTransactionCountChange={handleTransactionCountChange}
          countError={countError}
          selectedWorkers={selectedWorkers}
          onSelectWorkers={setSelectedWorkers}
          isRunning={isRunning}
          onSubmit={handleRunTest}
        />

        <ExecutionStatusBanner
          isRunning={isRunning}
          runningTransactionCount={runningCount}
          runError={runError}
          onClearRunError={() => setRunError('')}
          liveResult={liveResult}
          latestSavedRun={latestRun}
          selectedWorkers={selectedWorkers}
        />

        <LatestResultSummary latestRun={latestRun} loading={loadingResults} />

        <WorkerComparisonTable
          comparisons={comparisons}
          loading={loadingResults}
          selectedWorkers={selectedWorkers}
        />

        <PerformanceHistoryTable
          results={results}
          loading={loadingResults}
          onRefresh={fetchSavedPerformanceData}
        />
      </div>
    </DashboardLayout>
  );
}
