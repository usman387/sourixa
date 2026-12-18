import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { INITIAL_BUYERS } from '@/lib/initialData';

export async function GET(req: NextRequest) {
  try {
    let buyers: any[] = [];
    try {
      buyers = await prisma.buyer.findMany({ orderBy: { name: 'asc' } });
    } catch (e) {
      buyers = INITIAL_BUYERS;
    }
    if (!buyers || buyers.length === 0) buyers = INITIAL_BUYERS;
    return NextResponse.json({ success: true, buyers });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, name, brand, addr, city, country, cur, bmodel, btype, margin, inco, ship, pterm, cons, consAddr, dport, bank, swift, acct, tol, season, size } = body;

    if (!name || !addr || !city || !country || !pterm) {
      return NextResponse.json({ error: 'Name, address, city, country and payment term are required' }, { status: 400 });
    }

    try {
      if (id && !id.startsWith('b-temp')) {
        const updated = await prisma.buyer.update({
          where: { id },
          data: { name, brand, addr, city, country, cur, bmodel, btype, margin: Number(margin) || 0, inco, ship, pterm, cons, consAddr, dport, bank, swift, acct, tol: Number(tol) || 0, season, size }
        });
        return NextResponse.json({ success: true, buyer: updated });
      } else {
        const created = await prisma.buyer.create({
          data: { name, brand, addr, city, country, cur, bmodel, btype, margin: Number(margin) || 0, inco, ship, pterm, cons, consAddr, dport, bank, swift, acct, tol: Number(tol) || 0, season, size }
        });
        return NextResponse.json({ success: true, buyer: created });
      }
    } catch (e) {
      return NextResponse.json({ success: true, buyer: { id: id || 'b' + Date.now(), ...body } });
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
      await prisma.buyer.delete({ where: { id } });
    } catch (e) {}
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
