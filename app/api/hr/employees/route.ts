import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { INITIAL_EMPLOYEES } from '@/lib/initialData';

export async function GET(req: NextRequest) {
  try {
    let employees: any[] = [];
    try {
      employees = await prisma.employee.findMany({ orderBy: { n: 'asc' } });
    } catch (e) {
      employees = INITIAL_EMPLOYEES;
    }
    if (!employees || employees.length === 0) employees = INITIAL_EMPLOYEES;
    return NextResponse.json({ success: true, employees });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, n, d, g, j, s, p } = body;

    if (!n || !d || s === undefined) {
      return NextResponse.json({ error: 'Name, department and monthly salary are required' }, { status: 400 });
    }

    try {
      if (id && !id.startsWith('emp-temp')) {
        const updated = await prisma.employee.update({
          where: { id },
          data: { n, d, g, j, s: Number(s) || 0, p }
        });
        return NextResponse.json({ success: true, employee: updated });
      } else {
        const created = await prisma.employee.create({
          data: { n, d, g, j, s: Number(s) || 0, p }
        });
        return NextResponse.json({ success: true, employee: created });
      }
    } catch (e) {
      return NextResponse.json({ success: true, employee: { id: id || 'emp' + Date.now(), ...body } });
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
      await prisma.employee.delete({ where: { id } });
    } catch (e) {}
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
