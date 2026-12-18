import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { INITIAL_LEAVES } from '@/lib/initialData';

export async function GET(req: NextRequest) {
  try {
    let leaves: any[] = [];
    try {
      leaves = await prisma.leaveRequest.findMany({ orderBy: { f: 'desc' } });
    } catch (e) {
      leaves = INITIAL_LEAVES;
    }
    if (!leaves || leaves.length === 0) leaves = INITIAL_LEAVES;
    return NextResponse.json({ success: true, leaves });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, e, d, t, f, to, r, st } = body;

    if (!e || !f || !to) {
      return NextResponse.json({ error: 'Employee, from date and to date are required' }, { status: 400 });
    }

    try {
      if (id && !id.startsWith('lv-temp')) {
        const updated = await prisma.leaveRequest.update({
          where: { id },
          data: { e, d, t, f, to, r, st: st || 'Pending' }
        });
        return NextResponse.json({ success: true, leave: updated });
      } else {
        const created = await prisma.leaveRequest.create({
          data: { e, d, t, f, to, r, st: st || 'Pending' }
        });
        return NextResponse.json({ success: true, leave: created });
      }
    } catch (err) {
      return NextResponse.json({ success: true, leave: { id: id || 'lv' + Date.now(), ...body } });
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
      await prisma.leaveRequest.delete({ where: { id } });
    } catch (e) {}
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
