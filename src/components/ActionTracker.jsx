import React, { useState } from 'react';
import { Calendar, Check, Clock, AlertTriangle, IndianRupee } from 'lucide-react';
import { formatDateIN, formatINR, getOrdinal, getTodayISO } from '../utils/formatters';
import {
  getMonthlyExpectedInterest,
  getMonthlyStatus,
  getWeeklyStats,
} from '../utils/loanCalculations';

export default function ActionTracker({ loans, onQuickPayment, onSelectLoan }) {
  const [weeklyDate, setWeeklyDate] = useState(getTodayISO());

  const weeklyLoans = loans.filter(
    (l) => l.category === 'weekly' && l.status !== 'settled' && l.remainingPrincipal > 0
  );
  const monthlyLoans = loans.filter(
    (l) => l.category === 'monthly' && l.status !== 'settled' && l.remainingPrincipal > 0
  );

  return (
    <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* This Week's Collection Box */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-indigo-300" />
            <h2 className="font-semibold text-sm">This Week&apos;s Collection (Hafta)</h2>
          </div>
          <input
            type="date"
            value={weeklyDate}
            onChange={(e) => setWeeklyDate(e.target.value)}
            className="text-xs bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-400"
            aria-label="Collection date"
          />
        </div>

        <div className="divide-y divide-slate-100">
          {weeklyLoans.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500">
              No active weekly installment loans.
            </div>
          ) : (
            weeklyLoans.map((loan) => {
              const stats = getWeeklyStats(loan);
              return (
                <div
                  key={loan.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div
                    className="cursor-pointer"
                    onClick={() => onSelectLoan(loan.id)}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">{loan.name}</span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-medium">
                        Every {loan.collectionDay || 'Tuesday'}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500 flex flex-wrap gap-x-3 gap-y-1">
                      <span>
                        Collected: <strong className="text-slate-700">{formatINR(stats.totalCollected)}</strong> /{' '}
                        {formatINR(loan.targetAmount)}
                      </span>
                      <span>
                        Remaining: <strong className="text-slate-700">{formatINR(stats.remainingToTarget)}</strong>
                      </span>
                    </div>
                    {/* Progress bar */}
                    <div className="mt-2 w-full sm:w-56 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 rounded-full transition-all"
                        style={{ width: `${stats.progressPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {stats.paidThisWeek ? (
                      <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
                        <Check className="w-3.5 h-3.5" />
                        Paid ({formatDateIN(stats.paidThisWeekDate)})
                      </span>
                    ) : stats.nextInstallment > 0 ? (
                      <button
                        onClick={() =>
                          onQuickPayment(loan.id, {
                            type: 'weekly',
                            amount: stats.nextInstallment,
                            date: weeklyDate,
                            notes: `Weekly Hafta (${loan.collectionDay || 'Tuesday'})`,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
                      >
                        <IndianRupee className="w-3.5 h-3.5" />
                        Mark {formatINR(stats.nextInstallment)} Paid
                      </button>
                    ) : (
                      <span className="text-xs font-semibold text-emerald-700">Target Reached</span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* This Month's Interest Checklist */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-emerald-300" />
            <h2 className="font-semibold text-sm">This Month&apos;s Interest Checklist</h2>
          </div>
          <span className="text-xs text-slate-300">{monthlyLoans.length} active</span>
        </div>

        <div className="divide-y divide-slate-100">
          {monthlyLoans.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500">
              No active monthly interest loans.
            </div>
          ) : (
            monthlyLoans.map((loan) => {
              const expected = getMonthlyExpectedInterest(loan);
              const mStatus = getMonthlyStatus(loan);

              return (
                <div
                  key={loan.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div
                    className="cursor-pointer min-w-0"
                    onClick={() => onSelectLoan(loan.id)}
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-slate-900 truncate">
                        {loan.name}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
                        Due {getOrdinal(loan.dueDay)}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      Principal: <strong className="text-slate-700">{formatINR(loan.remainingPrincipal)}</strong> ·{' '}
                      {loan.interestRate}% ={' '}
                      <strong className="text-slate-900">{formatINR(expected)}/mo</strong>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {mStatus.status === 'paid' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
                        <Check className="w-3.5 h-3.5" />
                        Paid on {formatDateIN(mStatus.paidDate)}
                      </span>
                    ) : (
                      <>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                            mStatus.status === 'overdue'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : mStatus.status === 'due_soon'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {mStatus.status === 'overdue' && (
                            <AlertTriangle className="w-3 h-3" />
                          )}
                          {mStatus.label}
                        </span>
                        <button
                          onClick={() =>
                            onQuickPayment(loan.id, {
                              type: 'interest',
                              amount: expected,
                              date: getTodayISO(),
                              notes: 'Monthly Byaj',
                            })
                          }
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
                        >
                          Record Payment
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
