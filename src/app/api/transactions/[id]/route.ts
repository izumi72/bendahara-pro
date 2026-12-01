import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "BENDAHARA") {
      return NextResponse.json(
        { error: "Hanya Bendahara yang dapat menghapus transaksi" },
        { status: 403 }
      );
    }

    const { id } = await context.params;

    const existing = await sql`SELECT * FROM transactions WHERE id = ${id}`;
    if (existing.length === 0) {
      return NextResponse.json(
        { error: "Transaksi tidak ditemukan" },
        { status: 404 }
      );
    }

    const tx = existing[0];

    if (tx.pocket_id) {
      if (tx.type === "IN") {
        await sql`UPDATE pockets SET balance = balance - ${Number(tx.amount)} WHERE id = ${tx.pocket_id}`;
      } else {
        await sql`UPDATE pockets SET balance = balance + ${Number(tx.amount)} WHERE id = ${tx.pocket_id}`;
      }
    }

    await sql`DELETE FROM transactions WHERE id = ${id}`;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete transaction error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus transaksi" },
      { status: 500 }
    );
  }
}