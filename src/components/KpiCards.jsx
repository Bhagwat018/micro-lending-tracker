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
    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      {/* 1. Total Market Principal */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <div className="flex items-center justify-between text-slate-500 text-xs font-medium uppercase tracking-wider">
          <span>Market Principal</span>
          <Wallet className="w-4 h-4 text-indigo-600" />
        </div>
        <div className="mt-2 text-2xl font-bold text-slate-900">
          {formatINR(kpis.totalMarketPrincipal)}
        </div>
        <p className="mt-1 text-xs text-slate-500">Total diya hua paisa (Active)</p>
      </div>

      {/* 2. Expected Monthly Interest */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <div className="flex items-center justify-between text-slate-500 text-xs font-medium uppercase tracking-wider">
          <span>Monthly Byaj</span>
          <TrendingUp className="w-4 h-4 text-emerald-600" />
        </div>
        <div className="mt-2 text-2xl font-bold text-emerald-700">
          {formatINR(kpis.expectedMonthlyInterest)}
        </div>
        <p className="mt-1 text-xs text-slate-500">Expected interest / month</p>
      </div>

      {/* 3. Collected This Month / Week */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <div className="flex items-center justify-between text-slate-500 text-xs font-medium uppercase tracking-wider">
          <span>Collected (Month)</span>
          <CheckCircle2 className="w-4 h-4 text-teal-600" />
        </div>
        <div className="mt-2 text-2xl font-bold text-slate-900">
          {formatINR(kpis.collectedThisMonth)}
        </div>
        <p className="mt-1 text-xs text-slate-500">
          This week: <span className="font-semibold text-teal-700">{formatINR(kpis.collectedThisWeek)}</span>
        </p>
      </div>

      {/* 4. Pending Dues Alert */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <div className="flex items-center justify-between text-slate-500 text-xs font-medium uppercase tracking-wider">
          <span>Pending Dues</span>
          <AlertCircle
            className={`w-4 h-4 ${
              kpis.pendingDues.length > 0 ? 'text-rose-600' : 'text-slate-400'
            }`}
          />
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span
            className={`text-2xl font-bold ${
              kpis.pendingDues.length > 0 ? 'text-rose-600' : 'text-slate-900'
            }`}
          >
            {kpis.pendingDues.length}
          </span>
          <span className="text-xs text-slate-500">
            {kpis.pendingDues.length === 1 ? 'account due' : 'accounts due'}
          </span>
        </div>
        {kpis.pendingDues.length > 0 ? (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {kpis.pendingDues.slice(0, 2).map((d) => (
              <button
                key={d.loanId}
                onClick={() => onSelectLoan(d.loanId)}
                className="text-[11px] px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 hover:bg-rose-100 font-medium truncate max-w-[130px]"
                title={`${d.name}: ${formatINR(d.amount)} (${d.label})`}
              >
                {d.name.split(' ')[0]} · {formatINR(d.amount)}
              </button>
            ))}
          </div>
        ) : (
          <p className="mt-1 text-xs text-emerald-600 font-medium">All dues clear!</p>
        )}
      </div>

      {/* 5. Total Interest-Free Udhaar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <div className="flex items-center justify-between text-slate-500 text-xs font-medium uppercase tracking-wider">
          <span>No-Byaj Udhaar</span>
          <HandCoins className="w-4 h-4 text-amber-600" />
        </div>
        <div className="mt-2 text-2xl font-bold text-amber-700">
          {formatINR(kpis.totalUdhaar)}
        </div>
        <p className="mt-1 text-xs text-slate-500">Interest-free personal udhaar</p>
      </div>
    </section>
  );
}
