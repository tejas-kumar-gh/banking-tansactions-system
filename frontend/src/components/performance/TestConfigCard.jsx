import { Cpu, Play, SlidersHorizontal } from 'lucide-react';
import GlassCard from '../common/GlassCard';
import InputField from '../common/InputField';
import PrimaryButton from '../common/PrimaryButton';
import { formatInteger } from './formatMetric';

export const WORKER_OPTIONS = [
  { value: 1, label: '1 Worker', description: 'Single-thread baseline' },
  { value: 5, label: '5 Workers', description: 'Standard pool' },
  { value: 10, label: '10 Workers', description: 'Medium concurrency' },
  { value: 20, label: '20 Workers', description: 'High concurrency' },
];

// Form card for configuring transaction workload size and selecting 1, 5, 10, or 20 worker threads.
export default function TestConfigCard({
  transactionCount,
  onTransactionCountChange,
  countError,
  selectedWorkers,
  onSelectWorkers,
  isRunning,
  onSubmit,
}) {
  const parsedCount = Number(transactionCount);
  const hasValidPreview = Number.isInteger(parsedCount) && parsedCount > 0;
  const selectedWorkerOption =
    WORKER_OPTIONS.find((opt) => opt.value === selectedWorkers) || WORKER_OPTIONS[1];

  return (
    <GlassCard>
      <div className="mb-5 flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF3EB] text-[#F26522]">
          <SlidersHorizontal className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-[#090909]">Test Configuration</h2>
          <p className="mt-0.5 text-xs text-[#6B7280]">
            Configure the transaction workload and target worker configuration before starting a
            manual benchmark run.
          </p>
        </div>
      </div>

      <form onSubmit={onSubmit} noValidate className="space-y-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <InputField
              label="Transaction Count"
              id="perf-transaction-count"
              name="transactionCount"
              type="number"
              min="1"
              step="1"
              required
              disabled={isRunning}
              value={transactionCount}
              onChange={(e) => onTransactionCountChange(e.target.value)}
              placeholder="50000"
              error={countError}
              helperText="Default workload is 50,000 transactions. Must be a positive whole number."
            />
          </div>

          <div className="space-y-1.5 lg:col-span-8">
            <span className="block text-xs font-medium uppercase tracking-wider text-[#4B5563]">
              Worker Threads
            </span>
            <div
              role="radiogroup"
              aria-label="Worker Threads"
              className="grid grid-cols-2 gap-3 sm:grid-cols-4"
            >
              {WORKER_OPTIONS.map((option) => {
                const isSelected = selectedWorkers === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    disabled={isRunning}
                    onClick={() => onSelectWorkers(option.value)}
                    className={`group flex flex-col items-start rounded-xl border px-3.5 py-3 text-left transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#F26522]/40 disabled:cursor-not-allowed disabled:opacity-60 ${
                      isSelected
                        ? 'border-[#F26522] bg-[#FFF3EB] text-[#090909]'
                        : 'border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F8F9FA]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-sm font-semibold">{option.label}</span>
                      <Cpu
                        className={`h-3.5 w-3.5 ${
                          isSelected ? 'text-[#F26522]' : 'text-[#6B7280]'
                        }`}
                      />
                    </div>
                    <span className="mt-1 text-[11px] text-[#6B7280]">{option.description}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#6B7280]">
                Currently Selected Configuration
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-[#090909]">
                <span>
                  Transactions:{' '}
                  <strong className="tabular-nums text-[#F26522]">
                    {hasValidPreview ? formatInteger(parsedCount) : 'Invalid'}
                  </strong>
                </span>
                <span>
                  Target Worker Preset:{' '}
                  <strong className="text-[#090909]">{selectedWorkerOption.label}</strong>
                </span>
              </div>
            </div>

            <div className="rounded-lg border border-[#1E1E1E] bg-[#090909] px-3 py-2 font-mono text-xs text-neutral-200">
              POST /api/performance/run{' '}
              <span className="text-[#F26522]">
                {JSON.stringify({
                  transactionCount: hasValidPreview ? parsedCount : 0,
                  workerThreads: selectedWorkers,
                })}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-[#E5E7EB] pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[#6B7280]">
            Tests execute only when manually triggered and persist metrics via the backend API.
          </p>
          <PrimaryButton
            type="submit"
            icon={Play}
            loading={isRunning}
            disabled={isRunning}
            className="w-full sm:w-auto"
          >
            {isRunning ? 'Running Performance Test...' : 'Run Performance Test'}
          </PrimaryButton>
        </div>
      </form>
    </GlassCard>
  );
}
