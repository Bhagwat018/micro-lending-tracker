import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Download,
  Upload,
  FileSpreadsheet,
  Plus,
  Bell,
  BellOff,
  LayoutDashboard,
  Users,
} from 'lucide-react';
import { INITIAL_LOANS, STORAGE_KEY } from './data/seedData';
import { computeDashboardKPIs } from './utils/loanCalculations';
import { formatINR, getTodayISO } from './utils/formatters';
import KpiCards from './components/KpiCards';
import ActionTracker from './components/ActionTracker';
import BorrowerList from './components/BorrowerList';
import LedgerDrawer from './components/LedgerDrawer';
import LoanModal from './components/LoanModal';
import DueReminderBanner from './components/DueReminderBanner';

const NOTIF_DATE_KEY = 'laldayri_last_notif_date';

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
  const [modalLoan, setModalLoan] = useState(undefined);
  const [mobileTab, setMobileTab] = useState('dashboard'); // 'dashboard' | 'accounts'
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [notifPermission, setNotifPermission] = useState(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
  const fileInputRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(loans));
    } catch (err) {
      console.error('Failed to save to localStorage:', err);
    }
  }, [loans]);

  const kpis = useMemo(() => computeDashboardKPIs(loans), [loans]);
  const selectedLoan = useMemo(
    () => loans.find((l) => l.id === selectedLoanId) || null,
    [loans, selectedLoanId]
  );

  // Fire a local browser notification once per day if permission is granted and dues exist
  useEffect(() => {
    if (notifPermission !== 'granted' || kpis.pendingDues.length === 0) return;
    const today = getTodayISO();
    if (localStorage.getItem(NOTIF_DATE_KEY) === today) return;

    const totalDue = kpis.pendingDues.reduce((s, d) => s + Number(d.amount || 0), 0);
    const names = kpis.pendingDues.map((d) => d.name.split(' ')[0]).join(', ');
    try {
      new Notification(`LalDayri: ${kpis.pendingDues.length} Payment(s) Due`, {
        body: `Total ${formatINR(totalDue)} due from: ${names}`,
      });
      localStorage.setItem(NOTIF_DATE_KEY, today);
    } catch {
      // Ignore on browsers that require ServiceWorker for Notification constructor
    }
  }, [notifPermission, kpis.pendingDues]);

  const handleEnableNotifications = async () => {
    if (typeof Notification === 'undefined') {
      alert('Browser notifications are not supported on this device.');
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
    if (perm === 'granted') {
      const totalDue = kpis.pendingDues.reduce((s, d) => s + Number(d.amount || 0), 0);
      new Notification('LalDayri Reminders Enabled', {
        body:
          kpis.pendingDues.length > 0
            ? `${kpis.pendingDues.length} payment(s) due (${formatINR(totalDue)})`
            : 'You will be notified when any Byaj or Hafta is due.',
      });
      localStorage.setItem(NOTIF_DATE_KEY, getTodayISO());
    }
  };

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
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col pb-20 md:pb-6">
      {/* Top Header */}
      <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center shadow-sm">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold tracking-tight leading-none">
                LalDayri
              </h1>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Khata &amp; Byaj · Offline-First
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={handleEnableNotifications}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                notifPermission === 'granted'
                  ? 'bg-emerald-900/60 text-emerald-300 border border-emerald-700/60'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
              }`}
              title={
                notifPermission === 'granted'
                  ? 'Local Reminders Active'
                  : 'Enable Local Payment Reminders'
              }
            >
              {notifPermission === 'granted' ? (
                <Bell className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <BellOff className="w-3.5 h-3.5 text-amber-400" />
              )}
              <span className="hidden sm:inline">
                {notifPermission === 'granted' ? 'Reminders On' : 'Remind Me'}
              </span>
            </button>

            <button
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors cursor-pointer"
              title="Download CSV Report"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden md:inline">CSV</span>
            </button>

            <button
              onClick={handleExportJSON}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors cursor-pointer"
              title="Export JSON Backup"
            >
              <Download className="w-3.5 h-3.5 text-indigo-400" />
              <span className="hidden md:inline">Backup</span>
            </button>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors cursor-pointer"
              title="Import JSON Backup"
            >
              <Upload className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden md:inline">Restore</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportJSON}
              className="hidden"
            />

            <button
              onClick={() => setModalLoan(null)}
              className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              New Loan
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3.5 sm:px-6 py-4 sm:py-6 space-y-5 sm:space-y-6">
        {!bannerDismissed && (
          <DueReminderBanner
            pendingDues={kpis.pendingDues}
            onSelectLoan={(id) => setSelectedLoanId(id)}
            onDismiss={() => setBannerDismissed(true)}
          />
        )}

        {/* On Mobile, show Dashboard tab or Accounts tab; on Desktop show all */}
        <div className={mobileTab === 'dashboard' ? 'space-y-5 sm:space-y-6' : 'hidden md:block space-y-6'}>
          <KpiCards kpis={kpis} onSelectLoan={(id) => setSelectedLoanId(id)} />

          <ActionTracker
            loans={loans}
            onQuickPayment={handleAddPayment}
            onSelectLoan={(id) => setSelectedLoanId(id)}
          />
        </div>

        <div className={mobileTab === 'accounts' ? 'block' : 'hidden md:block'}>
          <BorrowerList
            loans={loans}
            onSelectLoan={(id) => setSelectedLoanId(id)}
            onAddNew={() => setModalLoan(null)}
          />
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 px-4 py-2 flex items-center justify-around shadow-lg">
        <button
          onClick={() => setMobileTab('dashboard')}
          className={`flex flex-col items-center gap-0.5 px-4 py-1 rounded-xl text-xs font-semibold cursor-pointer ${
            mobileTab === 'dashboard' ? 'text-indigo-600' : 'text-slate-500'
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
          <span>Dashboard</span>
        </button>

        <button
          onClick={() => setModalLoan(null)}
          className="flex items-center gap-1.5 px-5 py-2.5 -mt-5 rounded-full bg-indigo-600 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 active:scale-95 transition-transform cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Loan</span>
        </button>

        <button
          onClick={() => setMobileTab('accounts')}
          className={`flex flex-col items-center gap-0.5 px-4 py-1 rounded-xl text-xs font-semibold cursor-pointer ${
            mobileTab === 'accounts' ? 'text-indigo-600' : 'text-slate-500'
          }`}
        >
          <Users className="w-5 h-5" />
          <span>Accounts ({loans.length})</span>
        </button>
      </nav>

      {/* Ledger Drawer */}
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

      {/* Add / Edit Loan Modal */}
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
