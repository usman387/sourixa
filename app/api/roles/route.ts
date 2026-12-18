import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { DEFAULT_ROLES } from '@/lib/rbac';
import { getSessionFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    let roles: any[] = [];
    try {
      roles = await prisma.role.findMany({
        include: { _count: { select: { users: true } } },
        orderBy: { name: 'asc' }
      });
      roles = roles.map(r => ({
        ...r,
        permissions: typeof r.permissions === 'string' ? JSON.parse(r.permissions) : r.permissions,
        userCount: r._count?.users || 0
      }));
    } catch (e) {
      roles = DEFAULT_ROLES.map(r => ({ ...r, userCount: 1 }));
    }

    if (!roles || roles.length === 0) {
      roles = DEFAULT_ROLES.map(r => ({ ...r, userCount: 1 }));
    }

    return NextResponse.json({ success: true, roles });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = getSessionFromRequest(req);
    // Role check if needed
    const body = await req.json();
    const { id, name, description, permissions, isSystem } = body;

    if (!name) {
      return NextResponse.json({ error: 'Role name is required' }, { status: 400 });
    }

    const permJson = JSON.stringify(permissions || []);

    try {
      if (id) {
        const updated = await prisma.role.update({
          where: { id },
          data: {
            name,
            description,
            permissions: permJson
          }
        });
        return NextResponse.json({ success: true, role: updated });
      } else {
        const created = await prisma.role.create({
          data: {
            name,
            description,
            permissions: permJson,
            isSystem: isSystem || false
          }
        });
        return NextResponse.json({ success: true, role: created });
      }
    } catch (dbErr: any) {
      // In-memory response if offline
      return NextResponse.json({
        success: true,
        role: {
          id: id || 'role-' + Date.now(),
          name,
          description,
          permissions: permissions || [],
          isSystem: false
        }
      });
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
