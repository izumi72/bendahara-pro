import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const dues = await sql`SELECT * FROM member_dues ORDER BY id DESC`;
  return NextResponse.json(dues);
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.role !== 'BENDAHARA') {
    return NextResponse.json({ error: 'Hanya Bendahara yang dapat mengelola iuran' }, { status: 403 });
  }

  const body = await req.json();

  if (body.action === 'PAY') {
    const { due_id, pocket_id } = body;
    const dueRows = await sql`SELECT * FROM member_dues WHERE id = ${due_id}`;
    if (!dueRows.length || dueRows[0].is_paid) {
      return NextResponse.json({ error: 'Tagihan tidak valid atau sudah lunas' }, { status: 400 });
    }

    const due = dueRows[0];
    await sql`UPDATE member_dues SET is_paid = TRUE, paid_at = CURRENT_TIMESTAMP WHERE id = ${due_id}`;
    await sql`UPDATE pockets SET balance = balance + ${Number(due.amount)} WHERE id = ${pocket_id}`;
    await sql`
      INSERT INTO transactions (pocket_id, type, category, amount, description, created_by)
      VALUES (${pocket_id}, 'IN', 'Iuran Anggota', ${Number(due.amount)}, ${'Iuran ' + due.member_name + ' (' + due.period + ')'}, ${session.name})
    `;

    return NextResponse.json({ success: true });
  }

  const { member_name, period, amount } = body;
  const created = await sql`
    INSERT INTO member_dues (member_name, period, amount, is_paid)
    VALUES (${member_name}, ${period}, ${Number(amount)}, FALSE)
    RETURNING *
  `;
  return NextResponse.json(created[0]);
}
