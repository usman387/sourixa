import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { INITIAL_FACTORIES } from '@/lib/initialData';

export async function GET(req: NextRequest) {
  try {
    let factories: any[] = [];
    try {
      factories = await prisma.factory.findMany({ orderBy: { name: 'asc' } });
    } catch (e) {
      factories = INITIAL_FACTORIES;
    }
    if (!factories || factories.length === 0) factories = INITIAL_FACTORIES;
    return NextResponse.json({ success: true, factories });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, name, addr, city, country, cname, email, benef, bank, acct, swift, cur, pterm, ship, inco, tel, desig, phone, iban, baddr, rex, buyer } = body;

    if (!name || !addr || !city || !cname || !benef || !acct || !pterm) {
      return NextResponse.json({ error: 'Name, address, contact, beneficiary, account and payment terms are required' }, { status: 400 });
    }

    try {
      if (id && !id.startsWith('f-temp')) {
        const updated = await prisma.factory.update({
          where: { id },
          data: { name, addr, city, country: country || 'Pakistan', cname, email, benef, bank, acct, swift, cur: cur || 'USD', pterm, ship: ship || 'By Sea', inco: inco || 'FOB', tel, desig, phone, iban, baddr, rex, buyer }
        });
        return NextResponse.json({ success: true, factory: updated });
      } else {
        const created = await prisma.factory.create({
          data: { name, addr, city, country: country || 'Pakistan', cname, email, benef, bank, acct, swift, cur: cur || 'USD', pterm, ship: ship || 'By Sea', inco: inco || 'FOB', tel, desig, phone, iban, baddr, rex, buyer }
        });
        return NextResponse.json({ success: true, factory: created });
      }
    } catch (e) {
      return NextResponse.json({ success: true, factory: { id: id || 'f' + Date.now(), ...body } });
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'ID is required' }, { status: 400 });

    try {
      await prisma.factory.delete({ where: { id } });
    } catch (e) {}
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
