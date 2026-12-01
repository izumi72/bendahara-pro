import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const users = await sql`
    SELECT id, name, username, role, created_at 
    FROM users 
    ORDER BY id ASC
  `;
  return NextResponse.json(users);
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session || session.role !== 'BENDAHARA') {
    return NextResponse.json({ error: 'Hanya Bendahara yang dapat mengubah peran' }, { status: 403 });
  }

  const { user_id, role } = await req.json();
  if (!['BENDAHARA', 'ANGGOTA'].includes(role)) {
    return NextResponse.json({ error: 'Role tidak valid' }, { status: 400 });
  }

  await sql`UPDATE users SET role = ${role} WHERE id = ${user_id}`;
  return NextResponse.json({ success: true });
}
