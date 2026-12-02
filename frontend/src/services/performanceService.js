
import api from './api';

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

export async function getPerformanceResults() {
  const response = await api.get('/api/performance/results');
  return response.data;
}

export async function compareWorkerPerformance() {
  const response = await api.get('/api/performance/compare');
  return response.data;
}
