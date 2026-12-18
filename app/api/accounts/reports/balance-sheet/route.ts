import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { INITIAL_ACCOUNTS, INITIAL_JOURNAL_ENTRIES } from '@/lib/initialData';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const asOfDate = searchParams.get('asOfDate') || new Date().toISOString().slice(0, 10);

    let accounts: any[] = [];
    let entries: any[] = [];

    try {
      accounts = await prisma.account.findMany({
        where: { isActive: true },
        orderBy: { code: 'asc' }
      });
      entries = await prisma.journalEntry.findMany({
        where: {
          status: 'Posted',
          date: { lte: asOfDate }
        },
        include: { lines: true }
      });
    } catch (e) {
      accounts = INITIAL_ACCOUNTS;
      entries = INITIAL_JOURNAL_ENTRIES;
    }

    if (!accounts || accounts.length === 0) accounts = INITIAL_ACCOUNTS;
    if (!entries) entries = INITIAL_JOURNAL_ENTRIES;

    // Aggregate line balances
    const balances: Record<string, number> = {};
    accounts.forEach(a => balances[a.id] = 0);

    entries.forEach(entry => {
      entry.lines?.forEach((line: any) => {
        if (balances[line.accountId] !== undefined) {
          const acc = accounts.find(a => a.id === line.accountId);
          const debit = Number(line.debit) || 0;
          const credit = Number(line.credit) || 0;
          if (['ASSET', 'EXPENSE'].includes(acc?.type)) {
            balances[line.accountId] += debit - credit;
          } else {
            balances[line.accountId] += credit - debit;
          }
        }
      });
    });

    // Compute Net Income from Revenue & Expense accounts up to asOfDate to close into Equity
    let totalRevenue = 0;
    let totalExpense = 0;

    accounts.forEach(a => {
      if (a.type === 'REVENUE') totalRevenue += balances[a.id] || 0;
      if (a.type === 'EXPENSE') totalExpense += balances[a.id] || 0;
    });

    const netIncome = totalRevenue - totalExpense;

    // Categorize
    const currentAssets = accounts
      .filter(a => a.type === 'ASSET' && a.category === 'Current Assets')
      .map(a => ({ ...a, amount: balances[a.id] || 0 }));

    const fixedAssets = accounts
      .filter(a => a.type === 'ASSET' && a.category === 'Fixed Assets')
      .map(a => ({ ...a, amount: balances[a.id] || 0 }));

    const currentLiabilities = accounts
      .filter(a => a.type === 'LIABILITY' && a.category === 'Current Liabilities')
      .map(a => ({ ...a, amount: balances[a.id] || 0 }));

    const equityAccounts = accounts
      .filter(a => a.type === 'EQUITY')
      .map(a => ({ ...a, amount: balances[a.id] || 0 }));

    const totalCurrentAssets = currentAssets.reduce((s, a) => s + a.amount, 0);
    const totalFixedAssets = fixedAssets.reduce((s, a) => s + a.amount, 0);
    const totalAssets = totalCurrentAssets + totalFixedAssets;

    const totalCurrentLiabilities = currentLiabilities.reduce((s, a) => s + a.amount, 0);
    const totalLiabilities = totalCurrentLiabilities;

    const totalEquityWithoutIncome = equityAccounts.reduce((s, a) => s + a.amount, 0);
    const totalEquity = totalEquityWithoutIncome + netIncome;

    const totalLiabilitiesAndEquity = totalLiabilities + totalEquity;

    return NextResponse.json({
      success: true,
      asOfDate,
      assets: {
        currentAssets,
        totalCurrentAssets,
        fixedAssets,
        totalFixedAssets,
        totalAssets
      },
      liabilities: {
        currentLiabilities,
        totalCurrentLiabilities,
        totalLiabilities
      },
      equity: {
        accounts: equityAccounts,
        netIncome,
        totalEquity
      },
      totalLiabilitiesAndEquity,
      isBalanced: Math.abs(totalAssets - totalLiabilitiesAndEquity) < 0.01
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
