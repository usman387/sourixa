import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { INITIAL_POS } from '@/lib/initialData';

export async function GET(req: NextRequest) {
  try {
    let pos: any[] = [];
    try {
      pos = await prisma.purchaseOrder.findMany({
        orderBy: { no: 'asc' }
      });
      pos = pos.map(p => ({
        ...p,
        b: p.buyerId,
        f: p.factoryId,
        cells: typeof p.cells === 'string' ? JSON.parse(p.cells) : p.cells,
        csz: p.csz && typeof p.csz === 'string' ? JSON.parse(p.csz) : p.csz
      }));
    } catch (e) {
      pos = INITIAL_POS;
    }
    if (!pos || pos.length === 0) pos = INITIAL_POS;
    return NextResponse.json({ success: true, pos });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      no,
      model,
      b,
      f,
      season,
      style,
      desc,
      range,
      cells,
      bp,
      fp,
      pct,
      cb,
      pct2,
      fdel,
      fterm,
      fship,
      cpt,
      csd,
      shipd,
      status,
      cur,
      rev,
      fc,
      fn,
      fk,
      fw,
      fg,
      csz,
      showRatio,
      date
    } = body;

    if (!no || !style || !fdel || bp === undefined) {
      return NextResponse.json({ error: 'PO number, style, delivery date and buyer price are required' }, { status: 400 });
    }

    const cellsJson = typeof cells === 'object' ? JSON.stringify(cells) : cells || '{}';
    const cszJson = csz ? (typeof csz === 'object' ? JSON.stringify(csz) : csz) : null;

    try {
      const existing = await prisma.purchaseOrder.findUnique({ where: { no } });
      let poRecord;
      if (existing) {
        poRecord = await prisma.purchaseOrder.update({
          where: { no },
          data: {
            model: model || 'Trading',
            buyerId: b,
            factoryId: f,
            season,
            style,
            desc,
            range: range || 'XS TO XXL',
            cells: cellsJson,
            bp: Number(bp) || 0,
            fp: Number(fp) || 0,
            pct: Number(pct) || 0,
            cb: cb || 'Buyer',
            pct2: Number(pct2) || 0,
            fdel,
            fterm,
            fship,
            cpt,
            csd,
            shipd,
            status: status || 'Open',
            cur: cur || 'USD',
            rev: (existing.rev || 0) + 1,
            fc,
            fn,
            fk,
            fw,
            fg,
            csz: cszJson,
            showRatio: showRatio || false
          }
        });
      } else {
        poRecord = await prisma.purchaseOrder.create({
          data: {
            no,
            model: model || 'Trading',
            buyerId: b,
            factoryId: f,
            season,
            style,
            desc,
            range: range || 'XS TO XXL',
            cells: cellsJson,
            bp: Number(bp) || 0,
            fp: Number(fp) || 0,
            pct: Number(pct) || 0,
            cb: cb || 'Buyer',
            pct2: Number(pct2) || 0,
            fdel,
            fterm,
            fship,
            cpt,
            csd,
            shipd,
            status: status || 'Open',
            cur: cur || 'USD',
            rev: 0,
            fc,
            fn,
            fk,
            fw,
            fg,
            csz: cszJson,
            showRatio: showRatio || false,
            date: date || new Date().toISOString().slice(0, 10)
          }
        });
      }
      return NextResponse.json({
        success: true,
        po: {
          ...poRecord,
          b: poRecord.buyerId,
          f: poRecord.factoryId,
          cells: typeof poRecord.cells === 'string' ? JSON.parse(poRecord.cells) : poRecord.cells
        }
      });
    } catch (e: any) {
      return NextResponse.json({
        success: true,
        po: {
          ...body,
          rev: (Number(rev) || 0) + 1
        }
      });
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const no = searchParams.get('no');
    if (!no) return NextResponse.json({ error: 'PO number is required' }, { status: 400 });

    try {
      await prisma.purchaseOrder.delete({ where: { no } });
    } catch (e) {}
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
