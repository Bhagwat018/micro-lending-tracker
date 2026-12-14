import React, { useState } from 'react';
import { X } from 'lucide-react';
import { getTodayISO } from '../utils/formatters';

const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const fieldClass =
  'w-full text-base border border-slate-300 rounded-xl px-3 py-2.5 min-h-11 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-slate-100';

export default function LoanModal({ initialLoan, onClose, onSave }) {
  const isEdit = Boolean(initialLoan);

  const [name, setName] = useState(initialLoan?.name || '');
  const [category, setCategory] = useState(initialLoan?.category || 'monthly');
  const [principal, setPrincipal] = useState(
    String(initialLoan?.originalPrincipal ?? '')
  );
  const [remainingPrincipal, setRemainingPrincipal] = useState(
    String(initialLoan?.remainingPrincipal ?? '')
  );
  const [interestRate, setInterestRate] = useState(
    String(initialLoan?.interestRate ?? '5')
  );
  const [dueDay, setDueDay] = useState(String(initialLoan?.dueDay ?? '1'));
  const [targetAmount, setTargetAmount] = useState(
    String(initialLoan?.targetAmount ?? '')
  );
  const [weeklyInstallment, setWeeklyInstallment] = useState(
    String(initialLoan?.weeklyInstallment ?? '')
  );
  const [collectionDay, setCollectionDay] = useState(
    initialLoan?.collectionDay || 'Tuesday'
  );
  const [startDate, setStartDate] = useState(
    initialLoan?.startDate || getTodayISO()
  );
  const [notes, setNotes] = useState(initialLoan?.notes || '');

  const handleSubmit = (e) => {
    e.preventDefault();
    const origP = Number(principal) || 0;
    const remP = isEdit ? Number(remainingPrincipal) || 0 : origP;

    const payload = {
      id: initialLoan?.id || `loan-${Date.now()}`,
      name: name.trim(),
      category,
      originalPrincipal: origP,
      remainingPrincipal: remP,
      interestRate: category === 'monthly' ? Number(interestRate) || 0 : 0,
      dueDay: category === 'monthly' ? Math.min(31, Math.max(1, Number(dueDay) || 1)) : undefined,
      targetAmount: category === 'weekly' ? Number(targetAmount) || origP : undefined,
      weeklyInstallment:
        category === 'weekly' ? Number(weeklyInstallment) || 0 : undefined,
      collectionDay: category === 'weekly' ? collectionDay : undefined,
      startDate,
      notes: notes.trim(),
      payments: initialLoan?.payments || [],
      status: remP <= 0 ? 'settled' : 'active',
    };

    onSave(payload);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/50 backdrop-blur-xs">
      <button
        type="button"
        className="absolute inset-0 cursor-default"
        aria-label="Close"
        onClick={onClose}
      />
      <div className="relative w-full max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col">
        <div className="sm:hidden flex justify-center pt-2">
          <div className="w-10 h-1 rounded-full bg-slate-300" />
        </div>
        <div className="px-5 py-3 sm:py-4 bg-slate-900 text-white flex items-center justify-between">
          <h2 className="font-bold text-base">
            {isEdit ? 'Edit Borrower Entry' : 'Add New Loan / Udhaar'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 -mr-1 rounded-xl hover:bg-slate-800 text-slate-300 hover:text-white cursor-pointer min-h-10 min-w-10 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-5 space-y-4 overflow-y-auto flex-1"
          style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Borrower Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Ramesh Ji"
              autoComplete="name"
              className={fieldClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Loan Category
            </label>
            <select
              value={category}
              disabled={isEdit}
              onChange={(e) => setCategory(e.target.value)}
              className={fieldClass}
            >
              <option value="monthly">Monthly Interest (Mahine ka Byaj)</option>
              <option value="weekly">Weekly Installment (Weekly File / Hafta)</option>
              <option value="udhaar">Personal Udhaar (No Interest)</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {isEdit ? 'Original Principal (₹)' : 'Principal Given (₹)'}
              </label>
              <input
                type="number"
                inputMode="numeric"
                min="1"
                required
                value={principal}
                onChange={(e) => setPrincipal(e.target.value)}
                className={fieldClass}
              />
            </div>

            {isEdit ? (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Remaining Principal (₹)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  required
                  value={remainingPrincipal}
                  onChange={(e) => setRemainingPrincipal(e.target.value)}
                  className={fieldClass}
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Given Date
                </label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className={fieldClass}
                />
              </div>
            )}
          </div>

          {category === 'monthly' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Monthly Interest (%)
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min="0"
                  required
                  value={interestRate}
                  onChange={(e) => setInterestRate(e.target.value)}
                  className={fieldClass}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Due Day (1-31)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max="31"
                  required
                  value={dueDay}
                  onChange={(e) => setDueDay(e.target.value)}
                  className={fieldClass}
                />
              </div>
            </div>
          )}

          {category === 'weekly' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Total Target Return (₹)
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="1"
                    required
                    value={targetAmount}
                    onChange={(e) => setTargetAmount(e.target.value)}
                    placeholder="e.g. 10000"
                    className={fieldClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Weekly Hafta (₹)
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="1"
                    required
                    value={weeklyInstallment}
                    onChange={(e) => setWeeklyInstallment(e.target.value)}
                    placeholder="e.g. 1500"
                    className={fieldClass}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Collection Day
                </label>
                <select
                  value={collectionDay}
                  onChange={(e) => setCollectionDay(e.target.value)}
                  className={fieldClass}
                >
                  {DAYS_OF_WEEK.map((d) => (
                    <option key={d} value={d}>
                      Every {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes..."
              className={fieldClass}
            />
          </div>

          <div className="flex items-center gap-2 pt-1 sticky bottom-0 bg-white">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 min-h-12 rounded-xl text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-3 min-h-12 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm cursor-pointer"
            >
              {isEdit ? 'Save Changes' : 'Add Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
