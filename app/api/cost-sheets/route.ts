import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { INITIAL_COST_SHEETS } from '@/lib/initialData';

export async function GET(req: NextRequest) {
  try {
    let costSheets: any[] = [];
    try {
      costSheets = await prisma.costSheet.findMany({ orderBy: { date: 'desc' } });
      costSheets = costSheets.map(c => ({
        ...c,
        dt: c.date,
        sec: typeof c.sec === 'string' ? JSON.parse(c.sec) : c.sec
      }));
    } catch (e) {
      costSheets = INITIAL_COST_SHEETS;
    }
    if (!costSheets || costSheets.length === 0) costSheets = INITIAL_COST_SHEETS;
    return NextResponse.json({ success: true, costSheets });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, ref, dt, date, buyer, style, desc, season, po, qty, oh, pf, mg, cm, tp, qc, mdl, cb, fac, img, sec } = body;

    const secJson = typeof sec === 'object' ? JSON.stringify(sec) : sec || '[]';
    const dateVal = dt || date || new Date().toISOString().slice(0, 10);

    try {
      if (id && !id.startsWith('cs-temp')) {
        const updated = await prisma.costSheet.update({
          where: { id },
          data: {
            ref,
            date: dateVal,
            buyer,
            style,
            desc,
            season,
            po,
            qty: Number(qty) || 1000,
            oh: Number(oh) || 8,
            pf: Number(pf) || 10,
            mg: Number(mg) || 10,
            cm: Number(cm) || 10,
            tp: tp ? Number(tp) : null,
            qc: qc || 'USD',
            mdl: mdl || 'Trading',
            cb: cb || 'Buyer',
            fac,
            img,
            sec: secJson
          }
        });
        return NextResponse.json({ success: true, costSheet: { ...updated, dt: updated.date, sec: JSON.parse(updated.sec) } });
      } else {
        const created = await prisma.costSheet.create({
          data: {
            ref: ref || 'CS-' + Date.now().toString().slice(-4),
            date: dateVal,
            buyer,
            style,
            desc,
            season,
            po,
            qty: Number(qty) || 1000,
            oh: Number(oh) || 8,
            pf: Number(pf) || 10,
            mg: Number(mg) || 10,
            cm: Number(cm) || 10,
            tp: tp ? Number(tp) : null,
            qc: qc || 'USD',
            mdl: mdl || 'Trading',
            cb: cb || 'Buyer',
            fac,
            img,
            sec: secJson
          }
        });
        return NextResponse.json({ success: true, costSheet: { ...created, dt: created.date, sec: JSON.parse(created.sec) } });
      }
    } catch (e) {
      return NextResponse.json({ success: true, costSheet: { id: id || 'cs' + Date.now(), ...body } });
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
      await prisma.costSheet.delete({ where: { id } });
    } catch (e) {}
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
