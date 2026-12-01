import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { sql } from '@/lib/db';
import { createSession, getSession } from '@/lib/auth';

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }
  return NextResponse.json({ user: session });
}

export async function POST(req: Request) {
  try {
    const { username, password } = await req.json();
    const cleanUsername = (username || '').trim().toLowerCase();

    const users = await sql`SELECT * FROM users WHERE username = ${cleanUsername}`;
    if (!users.length) {
      return NextResponse.json({ error: 'Username atau password salah' }, { status: 401 });
    }

    const user = users[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return NextResponse.json({ error: 'Username atau password salah' }, { status: 401 });
    }

    const payload = {
      id: user.id,
      name: user.name,
      username: user.username,
      role: user.role,
    };

    await createSession(payload);
    return NextResponse.json({ user: payload });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Gagal memproses login' }, { status: 500 });
  }
}
