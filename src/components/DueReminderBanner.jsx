import React from 'react';
import { BellRing, X, ChevronRight } from 'lucide-react';
import { formatINR } from '../utils/formatters';

export default function DueReminderBanner({ pendingDues, onSelectLoan, onDismiss }) {
  if (!pendingDues || pendingDues.length === 0) return null;

  const overdueCount = pendingDues.filter((d) => d.status === 'overdue').length;
  const totalDueAmount = pendingDues.reduce((sum, d) => sum + Number(d.amount || 0), 0);

  return (
    <div
      className={`rounded-2xl border p-3.5 sm:p-4 flex items-start justify-between gap-3 shadow-xs ${
        overdueCount > 0
          ? 'bg-rose-50 border-rose-200 text-rose-900'
          : 'bg-amber-50 border-amber-200 text-amber-900'
      }`}
    >
      <div className="flex items-start gap-3 min-w-0">
        <div
          className={`p-2 rounded-xl shrink-0 ${
            overdueCount > 0 ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'
          }`}
        >
          <BellRing className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-bold">
            {pendingDues.length} {pendingDues.length === 1 ? 'Payment' : 'Payments'} Due ·{' '}
            {formatINR(totalDueAmount)}
          </div>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {pendingDues.map((d) => (
              <button
                key={d.loanId}
                onClick={() => onSelectLoan(d.loanId)}
                className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  d.status === 'overdue'
                    ? 'bg-white/80 text-rose-800 hover:bg-white border border-rose-200'
                    : 'bg-white/80 text-amber-800 hover:bg-white border border-amber-200'
                }`}
              >
                <span>{d.name.split(' ')[0]}</span>
                <span>({formatINR(d.amount)})</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            ))}
          </div>
        </div>
      </div>

      <button
        onClick={onDismiss}
        className="p-1 rounded-lg hover:bg-black/5 shrink-0 cursor-pointer"
        aria-label="Dismiss reminder"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
