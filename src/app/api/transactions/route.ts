import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const rows = await sql`
    SELECT t.*, p.name AS pocket_name
    FROM transactions t
    JOIN pockets p ON t.pocket_id = p.id
    ORDER BY t.created_at DESC
  `;
  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.role !== 'BENDAHARA') {
    return NextResponse.json({ error: 'Hanya Bendahara yang dapat mencatat transaksi' }, { status: 403 });
  }

  const { pocket_id, type, category, amount, description } = await req.json();
  const numAmount = Number(amount);

  if (!pocket_id || !['IN', 'OUT'].includes(type) || numAmount <= 0) {
    return NextResponse.json({ error: 'Data transaksi tidak valid' }, { status: 400 });
  }

  const pocket = await sql`SELECT balance FROM pockets WHERE id = ${pocket_id}`;
  if (!pocket.length) {
    return NextResponse.json({ error: 'Pos tabungan tidak ditemukan' }, { status: 404 });
  }

  if (type === 'OUT' && Number(pocket[0].balance) < numAmount) {
    return NextResponse.json({ error: 'Saldo pada pos tabungan ini tidak mencukupi!' }, { status: 400 });
  }

  const delta = type === 'IN' ? numAmount : -numAmount;
  await sql`UPDATE pockets SET balance = balance + ${delta} WHERE id = ${pocket_id}`;

  const tx = await sql`
    INSERT INTO transactions (pocket_id, type, category, amount, description, created_by)
    VALUES (${pocket_id}, ${type}, ${category || 'Umum'}, ${numAmount}, ${description || ''}, ${session.name})
    RETURNING *
  `;

  return NextResponse.json(tx[0]);
}
