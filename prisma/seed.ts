import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { INITIAL_ACCOUNTS } from '../lib/initialData';
import { DEFAULT_ROLES } from '../lib/rbac';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Sourix ERP for PRODUCTION (fresh database)...');

  // 1. Seed System Roles (required for RBAC)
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

  // 2. Seed ONLY the single Super Admin account
  // Override password in production using ADMIN_PASSWORD env variable.
  console.log('2. Seeding Super Admin user...');
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@sourix.com').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
  const adminName = process.env.ADMIN_NAME || 'System Administrator';
  const adminPasswordHash = await bcrypt.hash(adminPassword, 10);

  const adminRole = await prisma.role.findUnique({ where: { name: 'Admin' } });
  const roleId = adminRole ? adminRole.id : 'role-admin';

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: adminName,
      roleId,
      isActive: true,
      employeeId: null
    },
    create: {
      id: 'u-admin',
      email: adminEmail,
      name: adminName,
      passwordHash: adminPasswordHash,
      roleId,
      employeeId: null,
      isActive: true
    }
  });

  // 3. Seed base Chart of Accounts (structural setup only — zero transactions)
  console.log('3. Seeding base Chart of Accounts...');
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

  console.log('Production seed completed! Only Roles, 1 Super Admin, and base Chart of Accounts were created.');
  console.log(`Super Admin Email: ${adminEmail}`);
}

main()
  .catch(e => {
    console.error('Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });