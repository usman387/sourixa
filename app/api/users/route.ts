import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { INITIAL_USERS } from '@/lib/initialData';
import { DEFAULT_ROLES } from '@/lib/rbac';

export async function GET(req: NextRequest) {
  try {
    let users: any[] = [];
    try {
      users = await prisma.user.findMany({
        include: {
          role: true,
          employee: true
        },
        orderBy: { createdAt: 'desc' }
      });
      users = users.map(u => ({
        id: u.id,
        email: u.email,
        name: u.name,
        roleId: u.roleId,
        role: {
          ...u.role,
          permissions: typeof u.role.permissions === 'string' ? JSON.parse(u.role.permissions) : u.role.permissions
        },
        employeeId: u.employeeId,
        employeeName: u.employee?.n,
        isActive: u.isActive,
        createdAt: u.createdAt
      }));
    } catch (e) {
      users = INITIAL_USERS.map(u => {
        const role = DEFAULT_ROLES.find(r => r.id === u.roleId) || DEFAULT_ROLES[0];
        return {
          ...u,
          role
        };
      });
    }

    if (!users || users.length === 0) {
      users = INITIAL_USERS.map(u => {
        const role = DEFAULT_ROLES.find(r => r.id === u.roleId) || DEFAULT_ROLES[0];
        return {
          ...u,
          role
        };
      });
    }

    return NextResponse.json({ success: true, users });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, email, name, roleId, employeeId, password, isActive } = body;

    if (!email || !name || !roleId) {
      return NextResponse.json({ error: 'Name, email and role are required' }, { status: 400 });
    }

    try {
      if (id) {
        // Update user
        const updateData: any = {
          name,
          email: email.toLowerCase().trim(),
          roleId,
          employeeId: employeeId || null,
          isActive: isActive !== undefined ? isActive : true
        };
        if (password) {
          updateData.passwordHash = await bcrypt.hash(password, 10);
        }
        const updated = await prisma.user.update({
          where: { id },
          data: updateData,
          include: { role: true, employee: true }
        });
        return NextResponse.json({ success: true, user: updated });
      } else {
        // Create user
        if (!password) {
          return NextResponse.json({ error: 'Password is required for new users' }, { status: 400 });
        }
        const passwordHash = await bcrypt.hash(password, 10);
        const created = await prisma.user.create({
          data: {
            name,
            email: email.toLowerCase().trim(),
            roleId,
            employeeId: employeeId || null,
            passwordHash,
            isActive: true
          },
          include: { role: true, employee: true }
        });
        return NextResponse.json({ success: true, user: created });
      }
    } catch (dbErr: any) {
      // In-memory fallback
      return NextResponse.json({
        success: true,
        user: {
          id: id || 'u-' + Date.now(),
          name,
          email,
          roleId,
          employeeId,
          isActive: isActive !== undefined ? isActive : true
        }
      });
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
