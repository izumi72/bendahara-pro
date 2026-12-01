import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { sql } from '@/lib/db';

export async function POST(req: Request) {
  try {
    const { name, username, password, invite_code } = await req.json();

    if (!name || !username || !password) {
      return NextResponse.json({ error: 'Semua kolom wajib diisi' }, { status: 400 });
    }

    const expectedCode = process.env.GROUP_INVITE_CODE || 'KELOMPOK9';
    if (invite_code !== expectedCode) {
      return NextResponse.json({ error: 'Kode undangan kelompok salah!' }, { status: 403 });
    }

    const cleanUsername = username.trim().toLowerCase();
    const existing = await sql`SELECT id FROM users WHERE username = ${cleanUsername}`;
    if (existing.length > 0) {
      return NextResponse.json({ error: 'Username sudah digunakan anggota lain' }, { status: 400 });
    }

    const countUsers = await sql`SELECT COUNT(*) FROM users`;
    const role = Number(countUsers[0].count) === 0 ? 'BENDAHARA' : 'ANGGOTA';
    const passwordHash = await bcrypt.hash(password, 10);

    await sql`
      INSERT INTO users (name, username, password_hash, role)
      VALUES (${name.trim()}, ${cleanUsername}, ${passwordHash}, ${role})
    `;

    return NextResponse.json({ success: true, role });
  } catch (error) {
    console.error('Register error:', error);
    return NextResponse.json({ error: 'Terjadi kesalahan saat mendaftar' }, { status: 500 });
  }
}
