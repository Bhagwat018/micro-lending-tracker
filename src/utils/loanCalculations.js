import { getCurrentMonthKey, getWeekStartISO } from './formatters';

export function getMonthlyExpectedInterest(loan) {
  if (loan.category !== 'monthly' || loan.status === 'settled') return 0;
  if (
    loan.customMonthlyInterest !== undefined &&
    loan.customMonthlyInterest !== null &&
    loan.customMonthlyInterest !== ''
  ) {
    return Number(loan.customMonthlyInterest);
  }
  return Math.round((loan.remainingPrincipal * loan.interestRate) / 100);
}

export function getMonthlyStatus(loan, now = new Date()) {
  if (loan.status === 'settled' || loan.remainingPrincipal <= 0) {
    return { status: 'settled', label: 'Settled' };
  }
  const monthKey = getCurrentMonthKey(now);
  if (loan.interestStartMonth && monthKey < loan.interestStartMonth) {
    return {
      status: 'upcoming',
      label: 'Starts Next Month',
    };
  }
  const interestPayment = (loan.payments || []).find(
    (p) => p.type === 'interest' && p.date.startsWith(monthKey)
  );

  if (interestPayment) {
    return {
      status: 'paid',
      label: 'Paid',
      paidDate: interestPayment.date,
      amount: interestPayment.amount,
    };
  }

  const todayDay = now.getDate();
  const dueDay = Number(loan.dueDay) || 1;

  if (todayDay > dueDay) {
    return {
      status: 'overdue',
      label: `Overdue (${todayDay - dueDay}d)`,
    };
  }
  if (dueDay - todayDay <= 3) {
    return {
      status: 'due_soon',
      label: dueDay === todayDay ? 'Due Today' : `Due in ${dueDay - todayDay}d`,
    };
  }
  return {
    status: 'upcoming',
    label: 'Upcoming',
  };
}

export function getWeeklyStats(loan, now = new Date()) {
  const totalCollected = (loan.payments || []).reduce(
    (sum, p) => sum + Number(p.amount || 0),
    0
  );
  const target = Number(loan.targetAmount) || 0;
  const remainingToTarget = Math.max(0, target - totalCollected);
  const installment = Number(loan.weeklyInstallment) || 0;
  const nextInstallment = Math.min(installment, remainingToTarget);
  const netProfitEarned = Math.max(0, totalCollected - Number(loan.originalPrincipal || 0));
  const progressPct = target > 0 ? Math.min(100, Math.round((totalCollected / target) * 100)) : 0;

  const weekStart = getWeekStartISO(now);
  const paidThisWeek = (loan.payments || []).find(
    (p) => p.type === 'weekly' && p.date >= weekStart
  );

  return {
    totalCollected,
    remainingToTarget,
    nextInstallment,
    netProfitEarned,
    progressPct,
    paidThisWeek: Boolean(paidThisWeek),
    paidThisWeekDate: paidThisWeek?.date || null,
  };
}

export function getUdhaarStats(loan) {
  const totalRecovered = (loan.payments || []).reduce(
    (sum, p) => sum + Number(p.amount || 0),
    0
  );
  return {
    totalRecovered,
    remaining: Number(loan.remainingPrincipal) || 0,
  };
}

export function computeDashboardKPIs(loans, now = new Date()) {
  const monthKey = getCurrentMonthKey(now);
  const weekStart = getWeekStartISO(now);

  let totalMarketPrincipal = 0;
  let expectedMonthlyInterest = 0;
  let collectedThisMonth = 0;
  let collectedThisWeek = 0;
  let totalUdhaar = 0;
  const pendingDues = [];

  for (const loan of loans) {
    const isSettled = loan.status === 'settled' || loan.remainingPrincipal <= 0;
    if (!isSettled) {
      totalMarketPrincipal += Number(loan.remainingPrincipal || 0);
    }

    if (loan.category === 'monthly' && !isSettled) {
      const expected = getMonthlyExpectedInterest(loan);
      expectedMonthlyInterest += expected;
      const mStatus = getMonthlyStatus(loan, now);
      if (mStatus.status === 'overdue' || mStatus.status === 'due_soon') {
        pendingDues.push({
          loanId: loan.id,
          name: loan.name,
          category: 'monthly',
          amount: expected,
          status: mStatus.status,
          label: mStatus.label,
        });
      }
    }

    if (loan.category === 'weekly' && !isSettled) {
      const wStats = getWeeklyStats(loan, now);
      if (!wStats.paidThisWeek && wStats.nextInstallment > 0) {
        pendingDues.push({
          loanId: loan.id,
          name: loan.name,
          category: 'weekly',
          amount: wStats.nextInstallment,
          status: 'due_soon',
          label: `Every ${loan.collectionDay || 'Tuesday'}`,
        });
      }
    }

    if (loan.category === 'udhaar' && !isSettled) {
      totalUdhaar += Number(loan.remainingPrincipal || 0);
    }

    for (const p of loan.payments || []) {
      if (p.type === 'interest' || p.type === 'weekly') {
        if (p.date.startsWith(monthKey)) {
          collectedThisMonth += Number(p.amount || 0);
        }
        if (p.date >= weekStart) {
          collectedThisWeek += Number(p.amount || 0);
        }
      }
    }
  }

  return {
    totalMarketPrincipal,
    expectedMonthlyInterest,
    collectedThisMonth,
    collectedThisWeek,
    totalUdhaar,
    pendingDues,
  };
}
