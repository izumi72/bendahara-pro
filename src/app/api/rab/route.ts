import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const rabs = await sql`SELECT * FROM rabs ORDER BY created_at DESC`;
  const items = await sql`SELECT * FROM rab_items ORDER BY id ASC`;

  const data = rabs.map((r) => ({
    ...r,
    items: items.filter((i) => i.rab_id === r.id),
  }));

  return NextResponse.json(data);
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.role !== 'BENDAHARA') {
    return NextResponse.json({ error: 'Hanya Bendahara yang dapat mengelola RAB' }, { status: 403 });
  }

  const body = await req.json();

  if (body.action === 'REALIZE') {
    const { rab_id, pocket_id, total_amount, title } = body;
    const numTotal = Number(total_amount);

    const pocket = await sql`SELECT balance FROM pockets WHERE id = ${pocket_id}`;
    if (!pocket.length || Number(pocket[0].balance) < numTotal) {
      return NextResponse.json({ error: 'Saldo pos tabungan tidak cukup untuk realisasi RAB' }, { status: 400 });
    }

    await sql`UPDATE pockets SET balance = balance - ${numTotal} WHERE id = ${pocket_id}`;
    await sql`UPDATE rabs SET status = 'REALIZED' WHERE id = ${rab_id}`;
    await sql`
      INSERT INTO transactions (pocket_id, type, category, amount, description, created_by)
      VALUES (${pocket_id}, 'OUT', 'Realisasi RAB', ${numTotal}, ${'Realisasi RAB: ' + title}, ${session.name})
    `;
    return NextResponse.json({ success: true });
  }

  const { title, items } = body;
  if (!title || !Array.isArray(items) || items.length === 0) {
    return NextResponse.json({ error: 'Judul dan item RAB wajib diisi' }, { status: 400 });
  }

  const newRab = await sql`INSERT INTO rabs (title) VALUES (${title}) RETURNING *`;
  const rabId = newRab[0].id;

  for (const item of items) {
    await sql`
      INSERT INTO rab_items (rab_id, item_name, volume, unit, unit_price)
      VALUES (${rabId}, ${item.item_name}, ${Number(item.volume)}, ${item.unit}, ${Number(item.unit_price)})
    `;
  }

  return NextResponse.json(newRab[0]);
}
