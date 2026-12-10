
import api from './api';

// Triggers a multi-threaded deposit benchmark with an extended timeout for large runs.
export async function runPerformanceBenchmark(
  transactionCount,
  workerThreads,
  options = {}
) {
  const response = await api.post(
    '/api/performance/run',
    {
      transactionCount: Number(transactionCount),
      workerThreads: Number(workerThreads),
    },
    {
      timeout: options.timeout ?? 600000,
    }
  );

  return response.data;
}

// Fetches all historical benchmark runs and their recorded metrics.
export async function getPerformanceResults() {
  const response = await api.get('/api/performance/results');
  return response.data;
}

// Fetches latest completed runs grouped by worker thread count for scaling comparison.
export async function compareWorkerPerformance() {
  const response = await api.get('/api/performance/compare');
  return response.data;
}
