import { NextRequest, NextResponse } from 'next/server';
import { signToken, comparePassword } from '@/lib/auth';
import { INITIAL_USERS } from '@/lib/initialData';
import { DEFAULT_ROLES } from '@/lib/rbac';
import prisma from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const cleanEmail = email.toLowerCase().trim();
    let user: any = null;

    // 1. Try finding in PostgreSQL database via Prisma
    try {
      user = await prisma.user.findUnique({
        where: { email: cleanEmail },
        include: { role: true, employee: true }
      });
    } catch (dbErr) {
      // In case DB is not yet running or table not migrated, fallback to memory/seed users
      console.warn('DB connection attempt fallback to seed data:', dbErr);
    }

    // 2. Fallback to Initial Users if DB is offline or user not found
    if (!user) {
      const seedUser = INITIAL_USERS.find(u => u.email.toLowerCase() === cleanEmail);
      if (seedUser) {
        const role = DEFAULT_ROLES.find(r => r.id === seedUser.roleId) || DEFAULT_ROLES[0];
        // Default passwords: 'admin123' for admin, 'user123' for other employees
        const validPassword =
          cleanEmail === 'admin@sourix.com'
            ? password === 'admin123'
            : password === 'user123' || password === 'admin123';

        if (validPassword) {
          user = {
            id: seedUser.id,
            email: seedUser.email,
            name: seedUser.name,
            roleId: seedUser.roleId,
            role: role,
            employeeId: seedUser.employeeId,
            isActive: seedUser.isActive
          };
        }
      }
    } else {
      // User found in DB, check password hash
      const isMatch = await comparePassword(password, user.passwordHash);
      if (!isMatch) {
        return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
      }
    }

    if (!user) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    if (!user.isActive) {
      return NextResponse.json({ error: 'Your account has been deactivated. Please contact the administrator.' }, { status: 403 });
    }

    // Parse role permissions if stored as JSON string in DB
    if (user.role && typeof user.role.permissions === 'string') {
      try {
        user.role.permissions = JSON.parse(user.role.permissions);
      } catch (e) {
        user.role.permissions = [];
      }
    }

    const token = signToken(user);

    const safeUser = {
      id: user.id,
      email: user.email,
      name: user.name,
      roleId: user.roleId,
      role: user.role,
      employeeId: user.employeeId,
      isActive: user.isActive
    };

    const response = NextResponse.json({
      success: true,
      user: safeUser,
      token
    });

    // Set HTTP-only cookie
    response.cookies.set({
      name: 'sourix_token',
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7 // 7 days
    });

    return response;
  } catch (error: any) {
    console.error('Login error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
