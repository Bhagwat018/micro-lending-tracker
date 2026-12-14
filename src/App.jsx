import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Download,
  Upload,
  FileSpreadsheet,
  Plus,
  MoreVertical,
} from 'lucide-react';
import { INITIAL_LOANS, STORAGE_KEY } from './data/seedData';
import { computeDashboardKPIs } from './utils/loanCalculations';
import { getTodayISO } from './utils/formatters';
import KpiCards from './components/KpiCards';
import ActionTracker from './components/ActionTracker';
import BorrowerList from './components/BorrowerList';
import LedgerDrawer from './components/LedgerDrawer';
import LoanModal from './components/LoanModal';

function loadInitialLoans() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Failed to read from localStorage:', err);
  }
  return INITIAL_LOANS;
}

export default function App() {
  const [loans, setLoans] = useState(loadInitialLoans);
  const [selectedLoanId, setSelectedLoanId] = useState(null);
  const [modalLoan, setModalLoan] = useState(undefined); // undefined = closed, null = new, object = edit
  const [menuOpen, setMenuOpen] = useState(false);
  const fileInputRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(loans));
    } catch (err) {
      console.error('Failed to save to localStorage:', err);
    }
  }, [loans]);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointer = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointer);
    return () => document.removeEventListener('pointerdown', onPointer);
  }, [menuOpen]);

  const kpis = useMemo(() => computeDashboardKPIs(loans), [loans]);
  const selectedLoan = useMemo(
    () => loans.find((l) => l.id === selectedLoanId) || null,
    [loans, selectedLoanId]
  );

  const handleAddPayment = (loanId, payment) => {
    setLoans((prev) =>
      prev.map((loan) => {
        if (loan.id !== loanId) return loan;
        const newPayment = {
          id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          ...payment,
        };
        const updatedPayments = [...(loan.payments || []), newPayment];

        let newRemaining = loan.remainingPrincipal;
        if (payment.type === 'principal') {
          newRemaining = Math.max(0, loan.remainingPrincipal - payment.amount);
        } else if (payment.type === 'weekly') {
          const totalCollected = updatedPayments.reduce(
            (sum, p) => sum + Number(p.amount || 0),
            0
          );
          if (totalCollected >= (loan.targetAmount || 0)) {
            newRemaining = 0;
          }
        }

        return {
          ...loan,
          payments: updatedPayments,
          remainingPrincipal: newRemaining,
          status: newRemaining <= 0 ? 'settled' : 'active',
        };
      })
    );
  };

  const handleDeletePayment = (loanId, paymentId) => {
    setLoans((prev) =>
      prev.map((loan) => {
        if (loan.id !== loanId) return loan;
        const target = (loan.payments || []).find((p) => p.id === paymentId);
        const updatedPayments = (loan.payments || []).filter(
          (p) => p.id !== paymentId
        );
        let newRemaining = loan.remainingPrincipal;
        if (target && target.type === 'principal') {
          newRemaining = loan.remainingPrincipal + Number(target.amount || 0);
        } else if (loan.category === 'weekly') {
          const totalCollected = updatedPayments.reduce(
            (sum, p) => sum + Number(p.amount || 0),
            0
          );
          newRemaining =
            totalCollected >= (loan.targetAmount || 0) ? 0 : loan.originalPrincipal;
        }
        return {
          ...loan,
          payments: updatedPayments,
          remainingPrincipal: newRemaining,
          status: newRemaining <= 0 ? 'settled' : 'active',
        };
      })
    );
  };

  const handleSaveLoan = (loanData) => {
    setLoans((prev) => {
      const exists = prev.some((l) => l.id === loanData.id);
      if (exists) {
        return prev.map((l) => (l.id === loanData.id ? loanData : l));
      }
      return [loanData, ...prev];
    });
    setModalLoan(undefined);
  };

  const handleDeleteLoan = (loanId) => {
    setLoans((prev) => prev.filter((l) => l.id !== loanId));
    setSelectedLoanId(null);
  };

  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(loans, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laldayri-backup-${getTodayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMenuOpen(false);
  };

  const handleImportJSON = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (Array.isArray(parsed)) {
          setLoans(parsed);
          alert('Backup imported successfully!');
        } else {
          alert('Invalid backup file format.');
        }
      } catch {
        alert('Could not parse JSON backup file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleExportCSV = () => {
    const headers = [
      'Name',
      'Category',
      'Original Principal',
      'Remaining Principal',
      'Interest Rate (%)',
      'Due Day / Collection Day',
      'Start Date',
      'Status',
      'Notes',
    ];
    const rows = loans.map((l) => [
      `"${(l.name || '').replace(/"/g, '""')}"`,
      l.category,
      l.originalPrincipal,
      l.remainingPrincipal,
      l.interestRate || 0,
      l.category === 'monthly'
        ? l.dueDay
        : l.category === 'weekly'
        ? l.collectionDay
        : '',
      l.startDate,
      l.status,
      `"${(l.notes || '').replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laldayri-report-${getTodayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setMenuOpen(false);
  };

  return (
    <div className="min-h-dvh bg-slate-50 flex flex-col">
      <header
        className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-30"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 sm:py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center shadow-sm shrink-0">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold tracking-tight leading-none">
                LalDayri
              </h1>
              <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                Khata &amp; Byaj · Offline
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setModalLoan(null)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 min-h-10 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              New Loan
            </button>

            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
                aria-label="Backup and reports"
                aria-expanded={menuOpen}
              >
                <MoreVertical className="w-5 h-5" />
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-2 w-52 rounded-xl bg-white text-slate-800 shadow-xl border border-slate-200 py-1.5 z-50">
                  <button
                    onClick={handleExportCSV}
                    className="w-full flex items-center gap-2.5 px-3.5 py-3 text-sm font-medium hover:bg-slate-50 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                    CSV Report
                  </button>
                  <button
                    onClick={handleExportJSON}
                    className="w-full flex items-center gap-2.5 px-3.5 py-3 text-sm font-medium hover:bg-slate-50 cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-indigo-600" />
                    Export Backup
                  </button>
                  <button
                    onClick={() => {
                      fileInputRef.current?.click();
                      setMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-3 text-sm font-medium hover:bg-slate-50 cursor-pointer"
                  >
                    <Upload className="w-4 h-4 text-amber-600" />
                    Import Backup
                  </button>
                </div>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportJSON}
              className="hidden"
            />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 pt-4 pb-28 sm:py-6 space-y-4 sm:space-y-6">
        <KpiCards kpis={kpis} onSelectLoan={(id) => setSelectedLoanId(id)} />

        <ActionTracker
          loans={loans}
          onQuickPayment={handleAddPayment}
          onSelectLoan={(id) => setSelectedLoanId(id)}
        />

        <BorrowerList
          loans={loans}
          onSelectLoan={(id) => setSelectedLoanId(id)}
          onAddNew={() => setModalLoan(null)}
        />
      </main>

      <button
        type="button"
        onClick={() => setModalLoan(null)}
        className="sm:hidden fixed z-40 right-4 w-14 h-14 rounded-full bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 flex items-center justify-center active:scale-95 transition-transform"
        style={{ bottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
        aria-label="Add new loan"
      >
        <Plus className="w-7 h-7" />
      </button>

      {selectedLoan && (
        <LedgerDrawer
          loan={selectedLoan}
          onClose={() => setSelectedLoanId(null)}
          onAddPayment={handleAddPayment}
          onDeletePayment={handleDeletePayment}
          onEditLoan={(loan) => setModalLoan(loan)}
          onDeleteLoan={handleDeleteLoan}
        />
      )}

      {modalLoan !== undefined && (
        <LoanModal
          initialLoan={modalLoan}
          onClose={() => setModalLoan(undefined)}
          onSave={handleSaveLoan}
        />
      )}
    </div>
  );
}
