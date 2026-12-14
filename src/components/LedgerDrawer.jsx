import React, { useState } from 'react';
import {
  X,
  MessageCircle,
  Edit2,
  Trash2,
  PlusCircle,
  Calendar,
} from 'lucide-react';
import { formatDateIN, formatINR, getOrdinal, getTodayISO } from '../utils/formatters';
import {
  getMonthlyExpectedInterest,
  getMonthlyStatus,
  getWeeklyStats,
} from '../utils/loanCalculations';

export default function LedgerDrawer({
  loan,
  onClose,
  onAddPayment,
  onDeletePayment,
  onEditLoan,
  onDeleteLoan,
}) {
  const defaultType =
    loan.category === 'monthly'
      ? 'interest'
      : loan.category === 'weekly'
      ? 'weekly'
      : 'principal';

  const defaultAmount =
    loan.category === 'monthly'
      ? getMonthlyExpectedInterest(loan)
      : loan.category === 'weekly'
      ? getWeeklyStats(loan).nextInstallment
      : loan.remainingPrincipal;

  const [payType, setPayType] = useState(defaultType);
  const [amount, setAmount] = useState(String(defaultAmount || ''));
  const [date, setDate] = useState(getTodayISO());
  const [notes, setNotes] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0) return;
    onAddPayment(loan.id, {
      type: payType,
      amount: numAmount,
      date,
      notes: notes.trim(),
    });
    setNotes('');
  };

  const handleWhatsApp = () => {
    let dueAmount = loan.remainingPrincipal;
    let msg = '';
    if (loan.category === 'monthly') {
      dueAmount = getMonthlyExpectedInterest(loan);
      msg = `Namaste ${loan.name} ji, aapka is mahine ka byaj (${formatINR(
        dueAmount
      )}) ${getOrdinal(loan.dueDay)} tarikh ko due hai. Kripya samay par bhej dein. Dhanyawad!`;
    } else if (loan.category === 'weekly') {
      const wStats = getWeeklyStats(loan);
      dueAmount = wStats.nextInstallment;
      msg = `Namaste ${loan.name} ji, aapka is hafte ka hafta (${formatINR(
        dueAmount
      )}) ${loan.collectionDay || 'Tuesday'} ko due hai. Kripya bhej dein. Dhanyawad!`;
    } else {
      msg = `Namaste ${loan.name} ji, aapka personal udhaar ${formatINR(
        dueAmount
      )} baki hai. Kripya suvidha anusar wapas kar dein. Dhanyawad!`;
    }
    const url = `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const wStats = loan.category === 'weekly' ? getWeeklyStats(loan) : null;
  const mStatus = loan.category === 'monthly' ? getMonthlyStatus(loan) : null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs">
      <div className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-slate-900 text-white flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold leading-tight">{loan.name}</h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Given on {formatDateIN(loan.startDate)} ·{' '}
              {loan.category === 'monthly'
                ? `Monthly ${loan.interestRate}% (Due ${getOrdinal(loan.dueDay)})`
                : loan.category === 'weekly'
                ? `Weekly ${formatINR(loan.weeklyInstallment)} (${loan.collectionDay})`
                : 'Interest-Free Udhaar'}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => onEditLoan(loan)}
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
              title="Edit Account"
            >
              <Edit2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                if (window.confirm(`Delete "${loan.name}" and all its history?`)) {
                  onDeleteLoan(loan.id);
                }
              }}
              className="p-1.5 rounded-lg hover:bg-rose-900/60 text-slate-300 hover:text-rose-300 cursor-pointer"
              title="Delete Account"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Summary Box */}
          <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div>
              <div className="text-xs text-slate-500">Original Given</div>
              <div className="text-base font-semibold text-slate-800">
                {formatINR(loan.originalPrincipal)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Remaining Principal</div>
              <div className="text-base font-bold text-indigo-700">
                {formatINR(loan.remainingPrincipal)}
              </div>
            </div>

            {loan.category === 'monthly' && (
              <>
                <div>
                  <div className="text-xs text-slate-500">Monthly Byaj ({loan.interestRate}%)</div>
                  <div className="text-sm font-semibold text-emerald-700">
                    {formatINR(getMonthlyExpectedInterest(loan))} / mo
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">This Month Status</div>
                  <div className="text-sm font-semibold text-slate-800">
                    {mStatus?.label}
                  </div>
                </div>
              </>
            )}

            {loan.category === 'weekly' && wStats && (
              <>
                <div>
                  <div className="text-xs text-slate-500">Collected / Target</div>
                  <div className="text-sm font-semibold text-emerald-700">
                    {formatINR(wStats.totalCollected)} / {formatINR(loan.targetAmount)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Net Profit Earned</div>
                  <div className="text-sm font-semibold text-slate-800">
                    {formatINR(wStats.netProfitEarned)}
                  </div>
                </div>
              </>
            )}
          </div>

          {loan.notes && (
            <p className="text-xs text-slate-600 bg-amber-50/70 border border-amber-200/80 rounded-lg px-3 py-2">
              <strong>Note:</strong> {loan.notes}
            </p>
          )}

          {/* WhatsApp Reminder */}
          <button
            onClick={handleWhatsApp}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            Send WhatsApp Reminder (Hinglish)
          </button>

          {/* Add Payment Form */}
          <form
            onSubmit={handleSubmit}
            className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-3"
          >
            <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
              <PlusCircle className="w-4 h-4 text-indigo-600" />
              Record New Payment
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Payment Type
                </label>
                <select
                  value={payType}
                  onChange={(e) => setPayType(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {loan.category === 'monthly' && (
                    <option value="interest">Monthly Interest (Byaj)</option>
                  )}
                  {loan.category === 'weekly' && (
                    <option value="weekly">Weekly Installment (Hafta)</option>
                  )}
                  <option value="principal">Principal Return (Mool)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Amount (₹)
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Date
                </label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Cash / UPI..."
                  className="w-full text-sm border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Save Payment
            </button>
          </form>

          {/* Payment History */}
          <div>
            <h3 className="text-sm font-semibold text-slate-800 mb-2 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-slate-500" />
              Payment History ({(loan.payments || []).length})
            </h3>
            {(loan.payments || []).length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-200 rounded-lg">
                No payments recorded yet.
              </p>
            ) : (
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2 font-medium">Date</th>
                      <th className="px-3 py-2 font-medium">Type</th>
                      <th className="px-3 py-2 font-medium text-right">Amount</th>
                      <th className="px-3 py-2 font-medium text-right"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {[...(loan.payments || [])]
                      .sort((a, b) => b.date.localeCompare(a.date))
                      .map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50">
                          <td className="px-3 py-2 text-slate-700">
                            {formatDateIN(p.date)}
                            {p.notes && (
                              <div className="text-[11px] text-slate-400">{p.notes}</div>
                            )}
                          </td>
                          <td className="px-3 py-2">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                                p.type === 'interest'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : p.type === 'weekly'
                                  ? 'bg-indigo-50 text-indigo-700'
                                  : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {p.type === 'interest'
                                ? 'Byaj'
                                : p.type === 'weekly'
                                ? 'Hafta'
                                : 'Principal'}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-right font-semibold text-slate-900">
                            {formatINR(p.amount)}
                          </td>
                          <td className="px-3 py-2 text-right">
                            <button
                              onClick={() => onDeletePayment(loan.id, p.id)}
                              className="text-slate-400 hover:text-rose-600 cursor-pointer"
                              title="Remove payment"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
