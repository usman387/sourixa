import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { INITIAL_ACCOUNTS, INITIAL_JOURNAL_ENTRIES } from '@/lib/initialData';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const accountId = searchParams.get('accountId');
    const fromDate = searchParams.get('fromDate') || '2026-01-01';
    const toDate = searchParams.get('toDate') || '2026-12-31';

    let accounts: any[] = [];
    let entries: any[] = [];

    try {
      accounts = await prisma.account.findMany({ orderBy: { code: 'asc' } });
      entries = await prisma.journalEntry.findMany({
        where: { status: 'Posted' },
        include: { lines: { include: { account: true } } },
        orderBy: { date: 'asc' }
      });
    } catch (e) {
      accounts = INITIAL_ACCOUNTS;
      entries = INITIAL_JOURNAL_ENTRIES;
    }

    if (!accounts || accounts.length === 0) accounts = INITIAL_ACCOUNTS;
    if (!entries) entries = INITIAL_JOURNAL_ENTRIES;

    const selectedAccount = accountId ? accounts.find(a => a.id === accountId || a.code === accountId) : accounts[0];

    if (!selectedAccount) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 });
    }

    // Calculate opening balance before fromDate
    let openingBalance = 0;
    const transactions: any[] = [];

    entries.forEach(entry => {
      entry.lines?.forEach((line: any) => {
        if (line.accountId === selectedAccount.id) {
          const debit = Number(line.debit) || 0;
          const credit = Number(line.credit) || 0;
          const delta = ['ASSET', 'EXPENSE'].includes(selectedAccount.type)
            ? debit - credit
            : credit - debit;

          if (entry.date < fromDate) {
            openingBalance += delta;
          } else if (entry.date <= toDate) {
            transactions.push({
              id: line.id,
              date: entry.date,
              entryNumber: entry.entryNumber,
              reference: entry.reference,
              description: line.description || entry.description,
              debit,
              credit,
              delta
            });
          }
        }
      });
    });

    // Compute running balance
    let running = openingBalance;
    const ledgerRows = transactions.map(t => {
      running += t.delta;
      return {
        ...t,
        runningBalance: running
      };
    });

    return NextResponse.json({
      success: true,
      account: selectedAccount,
      fromDate,
      toDate,
      openingBalance,
      transactions: ledgerRows,
      closingBalance: running,
      totalDebit: ledgerRows.reduce((s, r) => s + r.debit, 0),
      totalCredit: ledgerRows.reduce((s, r) => s + r.credit, 0)
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
