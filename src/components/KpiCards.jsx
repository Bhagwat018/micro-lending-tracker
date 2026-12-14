import React from 'react';
import {
  Wallet,
  TrendingUp,
  CheckCircle2,
  AlertCircle,
  HandCoins,
} from 'lucide-react';
import { formatINR } from '../utils/formatters';

export default function KpiCards({ kpis, onSelectLoan }) {
  return (
    <section className="grid grid-cols-2 lg:grid-cols-5 gap-2.5 sm:gap-4">
      <div className="col-span-2 lg:col-span-1 bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-2xl p-4 shadow-md">
        <div className="flex items-center justify-between text-indigo-200 text-[11px] font-semibold uppercase tracking-wider">
          <span>Market Principal</span>
          <Wallet className="w-4 h-4 text-indigo-300" />
        </div>
        <div className="mt-1.5 text-[1.65rem] leading-tight sm:text-2xl font-bold tracking-tight">
          {formatINR(kpis.totalMarketPrincipal)}
        </div>
        <p className="mt-1 text-[11px] text-indigo-200/80">
          Total diya hua paisa (Active)
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 sm:p-4 shadow-xs">
        <div className="flex items-center justify-between text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
          <span>Monthly Byaj</span>
          <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0" />
        </div>
        <div className="mt-1.5 text-lg sm:text-2xl font-bold text-emerald-700 leading-tight">
          {formatINR(kpis.expectedMonthlyInterest)}
        </div>
        <p className="mt-1 text-[11px] text-slate-500">Expected / month</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 sm:p-4 shadow-xs">
        <div className="flex items-center justify-between text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
          <span>Collected</span>
          <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
        </div>
        <div className="mt-1.5 text-lg sm:text-2xl font-bold text-slate-900 leading-tight">
          {formatINR(kpis.collectedThisMonth)}
        </div>
        <p className="mt-1 text-[11px] text-slate-500">
          Week:{' '}
          <span className="font-semibold text-teal-700">
            {formatINR(kpis.collectedThisWeek)}
          </span>
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 sm:p-4 shadow-xs">
        <div className="flex items-center justify-between text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
          <span>Pending Dues</span>
          <AlertCircle
            className={`w-4 h-4 shrink-0 ${
              kpis.pendingDues.length > 0 ? 'text-rose-600' : 'text-slate-400'
            }`}
          />
        </div>
        <div className="mt-1.5 flex items-baseline gap-1.5">
          <span
            className={`text-lg sm:text-2xl font-bold ${
              kpis.pendingDues.length > 0 ? 'text-rose-600' : 'text-slate-900'
            }`}
          >
            {kpis.pendingDues.length}
          </span>
          <span className="text-[11px] text-slate-500">
            {kpis.pendingDues.length === 1 ? 'due' : 'dues'}
          </span>
        </div>
        {kpis.pendingDues.length > 0 ? (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {kpis.pendingDues.slice(0, 2).map((d) => (
              <button
                key={d.loanId}
                onClick={() => onSelectLoan(d.loanId)}
                className="text-[11px] px-2 py-1.5 min-h-8 rounded-md bg-rose-50 text-rose-700 hover:bg-rose-100 font-medium truncate max-w-full cursor-pointer"
                title={`${d.name}: ${formatINR(d.amount)} (${d.label})`}
              >
                {d.name.split(' ')[0]} · {formatINR(d.amount)}
              </button>
            ))}
          </div>
        ) : (
          <p className="mt-1 text-[11px] text-emerald-600 font-medium">All clear!</p>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 sm:p-4 shadow-xs">
        <div className="flex items-center justify-between text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
          <span>No-Byaj Udhaar</span>
          <HandCoins className="w-4 h-4 text-amber-600 shrink-0" />
        </div>
        <div className="mt-1.5 text-lg sm:text-2xl font-bold text-amber-700 leading-tight">
          {formatINR(kpis.totalUdhaar)}
        </div>
        <p className="mt-1 text-[11px] text-slate-500">Interest-free</p>
      </div>
    </section>
  );
}
