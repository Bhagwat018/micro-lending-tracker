import React, { useState } from 'react';
import { Search, ChevronRight, Plus } from 'lucide-react';
import { formatDateIN, formatINR, getOrdinal } from '../utils/formatters';
import {
  getMonthlyExpectedInterest,
  getMonthlyStatus,
  getWeeklyStats,
} from '../utils/loanCalculations';

const TABS = [
  { id: 'all', label: 'All Accounts', short: 'All' },
  { id: 'monthly', label: 'Monthly Byaj', short: 'Byaj' },
  { id: 'weekly', label: 'Weekly Hafta', short: 'Hafta' },
  { id: 'udhaar', label: 'No-Byaj Udhaar', short: 'Udhaar' },
];

export default function BorrowerList({ loans, onSelectLoan, onAddNew }) {
  const [activeTab, setActiveTab] = useState('all');
  const [query, setQuery] = useState('');

  const filtered = loans.filter((l) => {
    const matchesTab = activeTab === 'all' || l.category === activeTab;
    const matchesQuery =
      !query.trim() ||
      l.name.toLowerCase().includes(query.toLowerCase()) ||
      (l.notes || '').toLowerCase().includes(query.toLowerCase());
    return matchesTab && matchesQuery;
  });

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-3 sm:p-4 border-b border-slate-200 space-y-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 min-h-10 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <span className="sm:hidden">{tab.short}</span>
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search borrower..."
              enterKeyHint="search"
              className="w-full pl-9 pr-3 py-2.5 min-h-11 text-sm border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            onClick={onAddNew}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-11 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Entry
          </button>
        </div>
      </div>

      <div className="divide-y divide-slate-100">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No matching borrowers found.
          </div>
        ) : (
          filtered.map((loan) => {
            const isSettled = loan.status === 'settled' || loan.remainingPrincipal <= 0;
            const mStatus = loan.category === 'monthly' ? getMonthlyStatus(loan) : null;
            const wStats = loan.category === 'weekly' ? getWeeklyStats(loan) : null;

            return (
              <div
                key={loan.id}
                onClick={() => onSelectLoan(loan.id)}
                className="px-4 py-3.5 min-h-[4.5rem] flex items-center justify-between gap-3 active:bg-slate-100 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-slate-900 text-[15px] sm:text-base truncate">
                      {loan.name}
                    </h3>
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
                        loan.category === 'monthly'
                          ? 'bg-emerald-50 text-emerald-700'
                          : loan.category === 'weekly'
                          ? 'bg-indigo-50 text-indigo-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {loan.category === 'monthly'
                        ? `${loan.interestRate}%`
                        : loan.category === 'weekly'
                        ? formatINR(loan.weeklyInstallment)
                        : 'Udhaar'}
                    </span>
                    {isSettled && (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 font-semibold">
                        Settled
                      </span>
                    )}
                  </div>

                  <div className="mt-1 text-xs text-slate-500 flex flex-wrap gap-x-3 gap-y-1">
                    <span>Given: {formatDateIN(loan.startDate)}</span>
                    {loan.category === 'monthly' && (
                      <span>
                        Due {getOrdinal(loan.dueDay)} ·{' '}
                        <strong className="text-slate-700">
                          {formatINR(getMonthlyExpectedInterest(loan))}/mo
                        </strong>
                      </span>
                    )}
                    {loan.category === 'weekly' && wStats && (
                      <span>
                        <strong className="text-slate-700">{formatINR(wStats.totalCollected)}</strong>{' '}
                        / {formatINR(loan.targetAmount)}
                      </span>
                    )}
                    {loan.category === 'udhaar' && loan.notes && (
                      <span className="truncate max-w-[12rem]">{loan.notes}</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right">
                    <div className="text-[15px] sm:text-base font-bold text-slate-900">
                      {formatINR(loan.remainingPrincipal)}
                    </div>
                    {loan.category === 'monthly' && mStatus && !isSettled && (
                      <div
                        className={`text-[11px] font-semibold ${
                          mStatus.status === 'paid'
                            ? 'text-emerald-600'
                            : mStatus.status === 'overdue'
                            ? 'text-rose-600'
                            : mStatus.status === 'due_soon'
                            ? 'text-amber-600'
                            : 'text-slate-400'
                        }`}
                      >
                        {mStatus.label}
                      </div>
                    )}
                    {loan.category === 'weekly' && wStats && !isSettled && (
                      <div className="text-[11px] font-medium text-indigo-600">
                        {wStats.progressPct}% done
                      </div>
                    )}
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-300" />
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
