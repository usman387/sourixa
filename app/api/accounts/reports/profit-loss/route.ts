import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { INITIAL_ACCOUNTS, INITIAL_JOURNAL_ENTRIES } from '@/lib/initialData';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const fromDate = searchParams.get('fromDate') || '2026-01-01';
    const toDate = searchParams.get('toDate') || '2026-12-31';

    let accounts: any[] = [];
    let entries: any[] = [];

    try {
      accounts = await prisma.account.findMany({
        where: { type: { in: ['REVENUE', 'EXPENSE'] } },
        orderBy: { code: 'asc' }
      });
      entries = await prisma.journalEntry.findMany({
        where: {
          status: 'Posted',
          date: { gte: fromDate, lte: toDate }
        },
        include: { lines: true }
      });
    } catch (e) {
      accounts = INITIAL_ACCOUNTS.filter(a => ['REVENUE', 'EXPENSE'].includes(a.type));
      entries = INITIAL_JOURNAL_ENTRIES;
    }

    if (!accounts || accounts.length === 0) {
      accounts = INITIAL_ACCOUNTS.filter(a => ['REVENUE', 'EXPENSE'].includes(a.type));
    }

    const accountTotals: Record<string, number> = {};
    accounts.forEach(a => accountTotals[a.id] = 0);

    entries.forEach(entry => {
      if (entry.date >= fromDate && entry.date <= toDate) {
        entry.lines?.forEach((line: any) => {
          if (accountTotals[line.accountId] !== undefined) {
            const acc = accounts.find(a => a.id === line.accountId);
            if (acc?.type === 'REVENUE') {
              // Revenue increases with credit
              accountTotals[line.accountId] += (Number(line.credit) || 0) - (Number(line.debit) || 0);
            } else {
              // Expense increases with debit
              accountTotals[line.accountId] += (Number(line.debit) || 0) - (Number(line.credit) || 0);
            }
          }
        });
      }
    });

    const revenueAccounts = accounts
      .filter(a => a.type === 'REVENUE')
      .map(a => ({ ...a, amount: accountTotals[a.id] || 0 }));

    const cogsAccounts = accounts
      .filter(a => a.type === 'EXPENSE' && a.category === 'Cost of Sales')
      .map(a => ({ ...a, amount: accountTotals[a.id] || 0 }));

    const operatingExpenseAccounts = accounts
      .filter(a => a.type === 'EXPENSE' && a.category !== 'Cost of Sales')
      .map(a => ({ ...a, amount: accountTotals[a.id] || 0 }));

    const totalRevenue = revenueAccounts.reduce((sum, a) => sum + a.amount, 0);
    const totalCogs = cogsAccounts.reduce((sum, a) => sum + a.amount, 0);
    const grossProfit = totalRevenue - totalCogs;
    const totalOperatingExpenses = operatingExpenseAccounts.reduce((sum, a) => sum + a.amount, 0);
    const netProfit = grossProfit - totalOperatingExpenses;

    return NextResponse.json({
      success: true,
      period: { fromDate, toDate },
      revenue: {
        accounts: revenueAccounts,
        total: totalRevenue
      },
      costOfSales: {
        accounts: cogsAccounts,
        total: totalCogs
      },
      grossProfit,
      operatingExpenses: {
        accounts: operatingExpenseAccounts,
        total: totalOperatingExpenses
      },
      netProfit,
      netMarginPercent: totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
