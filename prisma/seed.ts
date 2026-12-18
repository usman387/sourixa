import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import {
  INITIAL_BUYERS,
  INITIAL_FACTORIES,
  INITIAL_POS,
  INITIAL_EMPLOYEES,
  INITIAL_LEAVES,
  INITIAL_COST_SHEETS,
  INITIAL_ACCOUNTS,
  INITIAL_JOURNAL_ENTRIES
} from '../lib/initialData';
import { DEFAULT_ROLES } from '../lib/rbac';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Sourix ERP PostgreSQL database...');

  // 1. Seed Roles
  console.log('1. Seeding Roles...');
  for (const role of DEFAULT_ROLES) {
    await prisma.role.upsert({
      where: { name: role.name },
      update: {
        description: role.description,
        permissions: JSON.stringify(role.permissions),
        isSystem: role.isSystem
      },
      create: {
        id: role.id,
        name: role.name,
        description: role.description,
        permissions: JSON.stringify(role.permissions),
        isSystem: role.isSystem
      }
    });
  }

  // 2. Seed Employees
  console.log('2. Seeding Employees...');
  for (const emp of INITIAL_EMPLOYEES) {
    await prisma.employee.upsert({
      where: { id: emp.id! },
      update: {
        n: emp.n,
        d: emp.d,
        g: emp.g,
        j: emp.j,
        s: emp.s
      },
      create: {
        id: emp.id!,
        n: emp.n,
        d: emp.d,
        g: emp.g,
        j: emp.j,
        s: emp.s
      }
    });
  }

  // 3. Seed Users
  console.log('3. Seeding Users...');
  const adminPasswordHash = await bcrypt.hash('admin123', 10);
  const userPasswordHash = await bcrypt.hash('user123', 10);

  const usersToSeed = [
    {
      id: 'u-admin',
      email: 'admin@sourix.com',
      name: 'System Administrator',
      passwordHash: adminPasswordHash,
      roleId: 'role-admin',
      employeeId: null
    },
    {
      id: 'u-merchandiser',
      email: 'hina@sourix.com',
      name: 'Hina Malik',
      passwordHash: userPasswordHash,
      roleId: 'role-merchandiser',
      employeeId: 'emp1'
    },
    {
      id: 'u-qa',
      email: 'omar@sourix.com',
      name: 'Omar Farooq',
      passwordHash: userPasswordHash,
      roleId: 'role-qa',
      employeeId: 'emp2'
    },
    {
      id: 'u-shipping',
      email: 'ayesha@sourix.com',
      name: 'Ayesha Noor',
      passwordHash: userPasswordHash,
      roleId: 'role-shipping',
      employeeId: 'emp3'
    },
    {
      id: 'u-accounts',
      email: 'zain@sourix.com',
      name: 'Zain Ali',
      passwordHash: userPasswordHash,
      roleId: 'role-accounts',
      employeeId: 'emp4'
    }
  ];

  for (const u of usersToSeed) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {
        name: u.name,
        roleId: u.roleId,
        employeeId: u.employeeId
      },
      create: {
        id: u.id,
        email: u.email,
        name: u.name,
        passwordHash: u.passwordHash,
        roleId: u.roleId,
        employeeId: u.employeeId,
        isActive: true
      }
    });
  }

  // 4. Seed Buyers
  console.log('4. Seeding Buyers...');
  for (const b of INITIAL_BUYERS) {
    await prisma.buyer.upsert({
      where: { id: b.id },
      update: { ...b },
      create: { ...b }
    });
  }

  // 5. Seed Factories
  console.log('5. Seeding Factories...');
  for (const f of INITIAL_FACTORIES) {
    await prisma.factory.upsert({
      where: { id: f.id },
      update: { ...f },
      create: { ...f }
    });
  }

  // 6. Seed Purchase Orders
  console.log('6. Seeding Purchase Orders...');
  for (const po of INITIAL_POS) {
    await prisma.purchaseOrder.upsert({
      where: { no: po.no },
      update: {
        model: po.model,
        buyerId: po.b,
        factoryId: po.f,
        season: po.season,
        style: po.style,
        desc: po.desc,
        range: po.range,
        cells: JSON.stringify(po.cells),
        bp: po.bp,
        fp: po.fp,
        pct: po.pct,
        cb: po.cb,
        fdel: po.fdel,
        fterm: po.fterm,
        fship: po.fship,
        cpt: po.cpt,
        csd: po.csd,
        shipd: po.shipd,
        status: po.status,
        cur: po.cur,
        fc: po.fc,
        fn: po.fn,
        fk: po.fk,
        fw: po.fw,
        fg: po.fg,
        date: po.date
      },
      create: {
        no: po.no,
        model: po.model,
        buyerId: po.b,
        factoryId: po.f,
        season: po.season,
        style: po.style,
        desc: po.desc,
        range: po.range,
        cells: JSON.stringify(po.cells),
        bp: po.bp,
        fp: po.fp,
        pct: po.pct,
        cb: po.cb,
        fdel: po.fdel,
        fterm: po.fterm,
        fship: po.fship,
        cpt: po.cpt,
        csd: po.csd,
        shipd: po.shipd,
        status: po.status,
        cur: po.cur,
        fc: po.fc,
        fn: po.fn,
        fk: po.fk,
        fw: po.fw,
        fg: po.fg,
        date: po.date
      }
    });
  }

  // 7. Seed Cost Sheets
  console.log('7. Seeding Cost Sheets...');
  for (const cs of INITIAL_COST_SHEETS) {
    await prisma.costSheet.upsert({
      where: { ref: cs.ref },
      update: {
        date: cs.dt,
        buyer: cs.buyer,
        style: cs.style,
        desc: cs.desc,
        season: cs.season,
        po: cs.po,
        qty: cs.qty,
        oh: cs.oh,
        pf: cs.pf,
        mg: cs.mg,
        cm: cs.cm,
        tp: cs.tp,
        qc: cs.qc,
        mdl: cs.mdl,
        cb: cs.cb,
        fac: cs.fac,
        sec: JSON.stringify(cs.sec)
      },
      create: {
        id: cs.id,
        ref: cs.ref,
        date: cs.dt,
        buyer: cs.buyer,
        style: cs.style,
        desc: cs.desc,
        season: cs.season,
        po: cs.po,
        qty: cs.qty,
        oh: cs.oh,
        pf: cs.pf,
        mg: cs.mg,
        cm: cs.cm,
        tp: cs.tp,
        qc: cs.qc,
        mdl: cs.mdl,
        cb: cs.cb,
        fac: cs.fac,
        sec: JSON.stringify(cs.sec)
      }
    });
  }

  // 8. Seed Accounts (Chart of Accounts)
  console.log('8. Seeding Chart of Accounts...');
  for (const acc of INITIAL_ACCOUNTS) {
    await prisma.account.upsert({
      where: { code: acc.code },
      update: {
        name: acc.name,
        type: acc.type,
        category: acc.category,
        currency: acc.currency,
        isActive: acc.isActive
      },
      create: {
        id: acc.id,
        code: acc.code,
        name: acc.name,
        type: acc.type,
        category: acc.category,
        currency: acc.currency,
        isActive: acc.isActive
      }
    });
  }

  // 9. Seed Journal Entries
  console.log('9. Seeding Journal Entries...');
  for (const jv of INITIAL_JOURNAL_ENTRIES) {
    const existing = await prisma.journalEntry.findUnique({ where: { entryNumber: jv.entryNumber } });
    if (!existing) {
      await prisma.journalEntry.create({
        data: {
          id: jv.id,
          entryNumber: jv.entryNumber,
          date: jv.date,
          reference: jv.reference,
          description: jv.description,
          status: jv.status,
          poNo: jv.poNo,
          lines: {
            create: jv.lines.map(line => ({
              accountId: line.accountId,
              description: line.description,
              debit: line.debit,
              credit: line.credit
            }))
          }
        }
      });
    }
  }

  // 10. Seed Leave Requests
  console.log('10. Seeding Leaves...');
  for (const lv of INITIAL_LEAVES) {
    await prisma.leaveRequest.create({
      data: {
        id: lv.id,
        e: lv.e,
        d: lv.d,
        t: lv.t,
        f: lv.f,
        to: lv.to,
        r: lv.r,
        st: lv.st
      }
    });
  }

  console.log('Seed completed successfully!');
}

main()
  .catch(e => {
    console.error('Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
