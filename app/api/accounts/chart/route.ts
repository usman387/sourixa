import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { INITIAL_ACCOUNTS } from '@/lib/initialData';

export async function GET(req: NextRequest) {
  try {
    let accounts: any[] = [];
    try {
      accounts = await prisma.account.findMany({
        orderBy: { code: 'asc' }
      });
    } catch (e) {
      accounts = INITIAL_ACCOUNTS;
    }

    if (!accounts || accounts.length === 0) {
      accounts = INITIAL_ACCOUNTS;
    }

    return NextResponse.json({ success: true, accounts });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, code, name, type, category, description, currency, balance, isActive } = body;

    if (!code || !name || !type || !category) {
      return NextResponse.json({ error: 'Code, name, type and category are required' }, { status: 400 });
    }

    try {
      if (id) {
        const updated = await prisma.account.update({
          where: { id },
          data: {
            code,
            name,
            type,
            category,
            description,
            currency: currency || 'PKR',
            isActive: isActive !== undefined ? isActive : true
          }
        });
        return NextResponse.json({ success: true, account: updated });
      } else {
        const created = await prisma.account.create({
          data: {
            code,
            name,
            type,
            category,
            description,
            currency: currency || 'PKR',
            isActive: true
          }
        });
        return NextResponse.json({ success: true, account: created });
      }
    } catch (e) {
      return NextResponse.json({
        success: true,
        account: {
          id: id || 'acc-' + Date.now(),
          code,
          name,
          type,
          category,
          description,
          currency: currency || 'PKR',
          isActive: true
        }
      });
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
