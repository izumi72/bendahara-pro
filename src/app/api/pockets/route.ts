import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const pockets = await sql`SELECT * FROM pockets ORDER BY id ASC`;
  return NextResponse.json(pockets);
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.role !== 'BENDAHARA') {
    return NextResponse.json({ error: 'Hanya Bendahara yang dapat membuat pos tabungan' }, { status: 403 });
  }

  const { name, target_amount } = await req.json();
  if (!name) return NextResponse.json({ error: 'Nama pos wajib diisi' }, { status: 400 });

  const result = await sql`
    INSERT INTO pockets (name, target_amount, balance)
    VALUES (${name}, ${Number(target_amount) || 0}, 0)
    RETURNING *
  `;
  return NextResponse.json(result[0]);
}
