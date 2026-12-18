import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/lib/auth';
import { INITIAL_USERS } from '@/lib/initialData';
import { DEFAULT_ROLES } from '@/lib/rbac';
import prisma from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const session = getSessionFromRequest(req);
    if (!session || !session.id) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    let user: any = null;

    try {
      user = await prisma.user.findUnique({
        where: { id: session.id },
        include: { role: true, employee: true }
      });
    } catch (e) {
      // Fallback
    }

    if (!user) {
      const seedUser = INITIAL_USERS.find(u => u.id === session.id || u.email === session.email);
      if (seedUser) {
        const role = DEFAULT_ROLES.find(r => r.id === seedUser.roleId) || DEFAULT_ROLES[0];
        user = {
          ...seedUser,
          role
        };
      }
    }

    if (!user) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    if (user.role && typeof user.role.permissions === 'string') {
      try {
        user.role.permissions = JSON.parse(user.role.permissions);
      } catch (e) {
        user.role.permissions = [];
      }
    }

    return NextResponse.json({
      authenticated: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        roleId: user.roleId,
        role: user.role,
        employeeId: user.employeeId,
        isActive: user.isActive
      }
    });
  } catch (error: any) {
    return NextResponse.json({ authenticated: false, error: error.message }, { status: 500 });
  }
}
