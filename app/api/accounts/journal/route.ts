import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { INITIAL_JOURNAL_ENTRIES } from '@/lib/initialData';

export async function GET(req: NextRequest) {
  try {
    let entries: any[] = [];
    try {
      entries = await prisma.journalEntry.findMany({
        include: {
          lines: {
            include: { account: true }
          }
        },
        orderBy: { date: 'desc' }
      });
      entries = entries.map(e => ({
        id: e.id,
        entryNumber: e.entryNumber,
        date: e.date,
        reference: e.reference,
        description: e.description,
        status: e.status,
        poNo: e.poNo,
        lines: e.lines.map((l: any) => ({
          id: l.id,
          accountId: l.accountId,
          accountCode: l.account?.code,
          accountName: l.account?.name,
          description: l.description,
          debit: l.debit,
          credit: l.credit
        }))
      }));
    } catch (e) {
      entries = INITIAL_JOURNAL_ENTRIES;
    }

    if (!entries || entries.length === 0) {
      entries = INITIAL_JOURNAL_ENTRIES;
    }

    return NextResponse.json({ success: true, entries });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, entryNumber, date, reference, description, status, poNo, lines } = body;

    if (!entryNumber || !date || !description || !lines || lines.length < 2) {
      return NextResponse.json({ error: 'Entry number, date, description, and at least 2 lines are required' }, { status: 400 });
    }

    // Double-entry validation: Total Debits must equal Total Credits
    const totalDebit = lines.reduce((sum: number, l: any) => sum + (Number(l.debit) || 0), 0);
    const totalCredit = lines.reduce((sum: number, l: any) => sum + (Number(l.credit) || 0), 0);

    if (Math.abs(totalDebit - totalCredit) > 0.01) {
      return NextResponse.json({
        error: `Journal Voucher is unbalanced! Total Debits (${totalDebit.toFixed(2)}) must equal Total Credits (${totalCredit.toFixed(2)}). Difference: ${(totalDebit - totalCredit).toFixed(2)}`
      }, { status: 400 });
    }

    try {
      const created = await prisma.journalEntry.create({
        data: {
          entryNumber,
          date,
          reference: reference || null,
          description,
          status: status || 'Posted',
          poNo: poNo || null,
          lines: {
            create: lines.map((l: any) => ({
              accountId: l.accountId,
              description: l.description || null,
              debit: Number(l.debit) || 0,
              credit: Number(l.credit) || 0
            }))
          }
        },
        include: {
          lines: {
            include: { account: true }
          }
        }
      });
      return NextResponse.json({ success: true, entry: created });
    } catch (dbErr: any) {
      // Return memory object if offline
      return NextResponse.json({
        success: true,
        entry: {
          id: id || 'jv-' + Date.now(),
          entryNumber,
          date,
          reference,
          description,
          status: status || 'Posted',
          poNo,
          lines
        }
      });
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
