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

    // Aggregate debit and credit per account
    const balances: Record<string, { totalDebit: number; totalCredit: number }> = {};
    accounts.forEach(acc => {
      balances[acc.id] = { totalDebit: 0, totalCredit: 0 };
    });

    entries.forEach(entry => {
      entry.lines?.forEach((line: any) => {
        if (!balances[line.accountId]) {
          balances[line.accountId] = { totalDebit: 0, totalCredit: 0 };
        }
        balances[line.accountId].totalDebit += Number(line.debit) || 0;
        balances[line.accountId].totalCredit += Number(line.credit) || 0;
      });
    });

    let grandDebit = 0;
    let grandCredit = 0;

    const rows = accounts.map(acc => {
      const b = balances[acc.id] || { totalDebit: 0, totalCredit: 0 };
      const net = b.totalDebit - b.totalCredit;

      // Normal balance: Asset & Expense = Debit; Liability, Equity, Revenue = Credit
      let debit = 0;
      let credit = 0;

      if (['ASSET', 'EXPENSE'].includes(acc.type)) {
        if (net >= 0) debit = net;
        else credit = Math.abs(net);
      } else {
        const netCredit = b.totalCredit - b.totalDebit;
        if (netCredit >= 0) credit = netCredit;
        else debit = Math.abs(netCredit);
      }

      grandDebit += debit;
      grandCredit += credit;

      return {
        id: acc.id,
        code: acc.code,
        name: acc.name,
        type: acc.type,
        category: acc.category,
        currency: acc.currency,
        debit,
        credit
      };
    }).filter(r => r.debit > 0 || r.credit > 0);

    return NextResponse.json({
      success: true,
      asOfDate,
      rows,
      totals: {
        totalDebit: grandDebit,
        totalCredit: grandCredit,
        difference: Math.abs(grandDebit - grandCredit),
        isBalanced: Math.abs(grandDebit - grandCredit) < 0.01
      }
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
