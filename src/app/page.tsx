"use client";

import React, { useEffect, useState } from "react";
import {
  Wallet,
  PlusCircle,
  ArrowUpCircle,
  ArrowDownCircle,
  Calculator,
  Users,
  Receipt,
  LogOut,
  ShieldCheck,
  Eye,
  Printer,
  CheckCircle2,
  Trash2,
} from "lucide-react";

type User = {
  id: number;
  name: string;
  username: string;
  role: "BENDAHARA" | "ANGGOTA";
};

type Pocket = {
  id: number;
  name: string;
  target_amount: string | number;
  balance: string | number;
};

type Transaction = {
  id: number;
  pocket_id: number;
  pocket_name: string;
  type: "IN" | "OUT";
  category: string;
  amount: string | number;
  description: string;
  created_by: string;
  created_at: string;
};

type RabItem = {
  id?: number;
  item_name: string;
  volume: number;
  unit: string;
  unit_price: number;
};

type Rab = {
  id: number;
  title: string;
  status: "DRAFT" | "REALIZED";
  created_at: string;
  items: RabItem[];
};

type Due = {
  id: number;
  member_name: string;
  period: string;
  amount: string | number;
  is_paid: boolean;
  paid_at: string | null;
};

const formatRp = (val: string | number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(val || 0));

export default function BendaharaProApp() {
  const [user, setUser] = useState<User | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [authTab, setAuthTab] = useState<"LOGIN" | "REGISTER">("LOGIN");
  const [authForm, setAuthForm] = useState({
    name: "",
    username: "",
    password: "",
    invite_code: "",
  });
  const [authMsg, setAuthMsg] = useState<{ type: "err" | "ok"; text: string } | null>(null);

  const [activeTab, setActiveTab] = useState<"POCKETS" | "RAB" | "DUES" | "LEDGER" | "MEMBERS">("POCKETS");
  const [pockets, setPockets] = useState<Pocket[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [rabs, setRabs] = useState<Rab[]>([]);
  const [dues, setDues] = useState<Due[]>([]);
  const [members, setMembers] = useState<User[]>([]);

  // Form States
  const [newPocket, setNewPocket] = useState({ name: "", target_amount: "" });
  const [txModal, setTxModal] = useState<{
    open: boolean;
    pocket: Pocket | null;
    type: "IN" | "OUT";
  }>({ open: false, pocket: null, type: "IN" });
  const [txForm, setTxForm] = useState({ category: "", amount: "", description: "" });

  // RAB Builder State
  const [rabTitle, setRabTitle] = useState("");
  const [rabItems, setRabItems] = useState<RabItem[]>([
    { item_name: "", volume: 1, unit: "pcs", unit_price: 0 },
  ]);
  const [realizePocketMap, setRealizePocketMap] = useState<Record<number, number>>({});

  // Dues State
  const [dueForm, setDueForm] = useState({ member_name: "", period: "Minggu 1", amount: "20000" });
  const [duePocketId, setDuePocketId] = useState<number>(0);

  const isBendahara = user?.role === "BENDAHARA";

  const checkSession = async () => {
    try {
      const res = await fetch("/api/auth/login");
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
      }
    } finally {
      setLoadingAuth(false);
    }
  };

  const loadAllData = async () => {
    const [pRes, tRes, rRes, dRes, uRes] = await Promise.all([
      fetch("/api/pockets"),
      fetch("/api/transactions"),
      fetch("/api/rab"),
      fetch("/api/dues"),
      fetch("/api/users"),
    ]);
    if (pRes.ok) {
      const pData = await pRes.json();
      setPockets(pData);
      if (pData.length > 0 && !duePocketId) setDuePocketId(pData[0].id);
    }
    if (tRes.ok) setTransactions(await tRes.json());
    if (rRes.ok) setRabs(await rRes.json());
    if (dRes.ok) setDues(await dRes.json());
    if (uRes.ok) setMembers(await uRes.json());
  };

  useEffect(() => {
    checkSession();
  }, []);

  useEffect(() => {
    if (user) loadAllData();
  }, [user]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthMsg(null);
    const endpoint = authTab === "LOGIN" ? "/api/auth/login" : "/api/auth/register";
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(authForm),
    });
    const data = await res.json();
    if (!res.ok) {
      setAuthMsg({ type: "err", text: data.error || "Gagal memproses" });
      return;
    }
    if (authTab === "REGISTER") {
      setAuthMsg({
        type: "ok",
        text: `Akun berhasil dibuat sebagai ${data.role}! Silakan login.`,
      });
      setAuthTab("LOGIN");
    } else {
      setUser(data.user);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
  };

  const handleCreatePocket = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/pockets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newPocket),
    });
    if (res.ok) {
      setNewPocket({ name: "", target_amount: "" });
      loadAllData();
    }
  };

  const handleTxSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!txModal.pocket) return;
    const res = await fetch("/api/transactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pocket_id: txModal.pocket.id,
        type: txModal.type,
        category: txForm.category || (txModal.type === "IN" ? "Setoran Kas" : "Penarikan Dana"),
        amount: Number(txForm.amount),
        description: txForm.description,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error);
      return;
    }
    setTxModal({ open: false, pocket: null, type: "IN" });
    setTxForm({ category: "", amount: "", description: "" });
    loadAllData();
  };

  const handleSaveRab = async (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = rabItems.filter((i) => i.item_name.trim() !== "");
    if (!rabTitle || validItems.length === 0) return;
    const res = await fetch("/api/rab", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: rabTitle, items: validItems }),
    });
    if (res.ok) {
      setRabTitle("");
      setRabItems([{ item_name: "", volume: 1, unit: "pcs", unit_price: 0 }]);
      loadAllData();
    }
  };

  const handleRealizeRab = async (rab: Rab) => {
    const total = rab.items.reduce((acc, i) => acc + Number(i.volume) * Number(i.unit_price), 0);
    const selectedPocket = realizePocketMap[rab.id] || pockets[0]?.id;
    if (!selectedPocket) return alert("Pilih pos tabungan terlebih dahulu");

    const res = await fetch("/api/rab", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "REALIZE",
        rab_id: rab.id,
        pocket_id: selectedPocket,
        total_amount: total,
        title: rab.title,
      }),
    });
    const data = await res.json();
    if (!res.ok) return alert(data.error);
    loadAllData();
  };

  const handleCreateDue = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/dues", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dueForm),
    });
    if (res.ok) {
      setDueForm({ ...dueForm, member_name: "" });
      loadAllData();
    }
  };

  const handlePayDue = async (dueId: number) => {
    const targetPocket = duePocketId || pockets[0]?.id;
    if (!targetPocket) return alert("Buat pos tabungan dulu");
    const res = await fetch("/api/dues", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "PAY", due_id: dueId, pocket_id: targetPocket }),
    });
    if (res.ok) loadAllData();
  };

  const handleRoleChange = async (userId: number, role: "BENDAHARA" | "ANGGOTA") => {
    const res = await fetch("/api/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userId, role }),
    });
    if (res.ok) loadAllData();
  };

  if (loadingAuth) {
    return <div className="min-h-screen flex items-center justify-center text-slate-500">Memuat aplikasi...</div>;
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-6 border border-slate-200">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-emerald-600 text-white rounded-xl">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">BendaharaPro</h1>
              <p className="text-xs text-slate-500">Sistem Keuangan & RAB Kelompok</p>
            </div>
          </div>

          <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl mb-5">
            <button
              onClick={() => setAuthTab("LOGIN")}
              className={`py-2 text-sm font-semibold rounded-lg transition ${
                authTab === "LOGIN" ? "bg-white text-emerald-700 shadow-sm" : "text-slate-600"
              }`}
            >
              Masuk Akun
            </button>
            <button
              onClick={() => setAuthTab("REGISTER")}
              className={`py-2 text-sm font-semibold rounded-lg transition ${
                authTab === "REGISTER" ? "bg-white text-emerald-700 shadow-sm" : "text-slate-600"
              }`}
            >
              Daftar Anggota
            </button>
          </div>

          {authMsg && (
            <div
              className={`p-3 rounded-lg text-sm mb-4 ${
                authMsg.type === "err" ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"
              }`}
            >
              {authMsg.text}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authTab === "REGISTER" && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Lalu Muhammad Tarmizi"
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                  value={authForm.name}
                  onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Username</label>
              <input
                type="text"
                required
                placeholder="username_kamu"
                className="w-full px-3 py-2 border rounded-lg text-sm"
                value={authForm.username}
                onChange={(e) => setAuthForm({ ...authForm, username: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                placeholder="••••••••"
                className="w-full px-3 py-2 border rounded-lg text-sm"
                value={authForm.password}
                onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
              />
            </div>

            {authTab === "REGISTER" && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kode Undangan Kelompok
                </label>
                <input
                  type="text"
                  required
                  placeholder="Masukkan kode undangan"
                  className="w-full px-3 py-2 border rounded-lg text-sm uppercase"
                  value={authForm.invite_code}
                  onChange={(e) => setAuthForm({ ...authForm, invite_code: e.target.value.toUpperCase() })}
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  *Pendaftar pertama otomatis menjadi Bendahara.
                </p>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-sm transition"
            >
              {authTab === "LOGIN" ? "Masuk ke Dashboard" : "Daftar Sekarang"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const totalBalance = pockets.reduce((acc, p) => acc + Number(p.balance), 0);

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20 no-print">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-600 text-white rounded-lg">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-slate-900 leading-tight">BendaharaPro</h1>
              <span className="text-xs text-slate-500">Cloud Sync • Neon PostgreSQL</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <div className="text-sm font-semibold text-slate-800">{user.name}</div>
              <span
                className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full font-medium ${
                  isBendahara ? "bg-emerald-100 text-emerald-800" : "bg-blue-100 text-blue-800"
                }`}
              >
                {isBendahara ? <ShieldCheck className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                {user.role}
              </span>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
              title="Keluar"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 pt-6">
        {!isBendahara && (
          <div className="mb-5 p-3.5 bg-blue-50 border border-blue-200 rounded-xl text-sm text-blue-800 flex items-center gap-2 no-print">
            <Eye className="w-4 h-4 shrink-0" />
            <span>
              Anda masuk dalam <strong>Mode Transparansi Anggota</strong>. Anda dapat memantau seluruh saldo pos, RAB, dan buku kas secara real-time.
            </span>
          </div>
        )}

        {/* Total Saldo Banner */}
        <div className="bg-gradient-to-r from-emerald-700 to-teal-600 text-white rounded-2xl p-6 mb-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-emerald-100 text-sm">Total Keseluruhan Kas Kelompok</p>
            <h2 className="text-3xl font-bold mt-1">{formatRp(totalBalance)}</h2>
            <p className="text-xs text-emerald-100 mt-1">Tersebar di {pockets.length} pos tabungan aktif</p>
          </div>
          <button
            onClick={() => window.print()}
            className="no-print inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 px-4 py-2 rounded-xl text-sm font-medium transition self-start sm:self-center"
          >
            <Printer className="w-4 h-4" />
            Cetak Laporan PDF
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-6 no-print">
          {[
            { id: "POCKETS", label: "Pos Tabungan", icon: Wallet },
            { id: "RAB", label: "Perhitungan RAB", icon: Calculator },
            { id: "DUES", label: "Iuran Anggota", icon: CheckCircle2 },
            { id: "LEDGER", label: "Buku Kas Umum", icon: Receipt },
            { id: "MEMBERS", label: "Akun Anggota", icon: Users },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition ${
                  activeTab === tab.id
                    ? "bg-slate-900 text-white"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: POS TABUNGAN */}
        {activeTab === "POCKETS" && (
          <div className="space-y-6">
            {isBendahara && (
              <form
                onSubmit={handleCreatePocket}
                className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row gap-3 no-print"
              >
                <input
                  type="text"
                  required
                  placeholder="Nama Pos Tabungan Baru (misal: Pos Konsumsi)"
                  className="flex-1 px-3 py-2 border rounded-lg text-sm"
                  value={newPocket.name}
                  onChange={(e) => setNewPocket({ ...newPocket, name: e.target.value })}
                />
                <input
                  type="number"
                  placeholder="Target Dana Rp (opsional)"
                  className="sm:w-56 px-3 py-2 border rounded-lg text-sm"
                  value={newPocket.target_amount}
                  onChange={(e) => setNewPocket({ ...newPocket, target_amount: e.target.value })}
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-semibold"
                >
                  <PlusCircle className="w-4 h-4" />
                  Tambah Pos
                </button>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {pockets.map((p) => {
                const bal = Number(p.balance);
                const target = Number(p.target_amount);
                const pct = target > 0 ? Math.min(100, Math.round((bal / target) * 100)) : 0;

                return (
                  <div key={p.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start">
                        <h3 className="font-bold text-slate-800">{p.name}</h3>
                        {target > 0 && (
                          <span className="text-xs font-semibold px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-full">
                            {pct}%
                          </span>
                        )}
                      </div>
                      <div className="text-2xl font-bold text-slate-900 mt-2">{formatRp(bal)}</div>
                      {target > 0 && (
                        <div className="mt-3">
                          <div className="flex justify-between text-xs text-slate-500 mb-1">
                            <span>Target</span>
                            <span>{formatRp(target)}</span>
                          </div>
                          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      )}
                    </div>

                    {isBendahara && (
                      <div className="grid grid-cols-2 gap-2 mt-5 pt-4 border-t border-slate-100 no-print">
                        <button
                          onClick={() => setTxModal({ open: true, pocket: p, type: "IN" })}
                          className="flex items-center justify-center gap-1.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-semibold"
                        >
                          <ArrowUpCircle className="w-4 h-4" />
                          Setor
                        </button>
                        <button
                          onClick={() => setTxModal({ open: true, pocket: p, type: "OUT" })}
                          className="flex items-center justify-center gap-1.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-semibold"
                        >
                          <ArrowDownCircle className="w-4 h-4" />
                          Tarik Uang
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: RAB */}
        {activeTab === "RAB" && (
          <div className="space-y-6">
            {isBendahara && (
              <form onSubmit={handleSaveRab} className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4 no-print">
                <h3 className="font-bold text-slate-800">Buat Rencana Anggaran Biaya (RAB) Baru</h3>
                <input
                  type="text"
                  required
                  placeholder="Nama Program Kerja / Kegiatan (misal: Seminar Desa)"
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                  value={rabTitle}
                  onChange={(e) => setRabTitle(e.target.value)}
                />

                <div className="space-y-2">
                  {rabItems.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        required
                        placeholder="Nama Barang / Kebutuhan"
                        className="col-span-5 px-3 py-2 border rounded-lg text-sm"
                        value={item.item_name}
                        onChange={(e) => {
                          const copy = [...rabItems];
                          copy[idx].item_name = e.target.value;
                          setRabItems(copy);
                        }}
                      />
                      <input
                        type="number"
                        min={1}
                        required
                        placeholder="Vol"
                        className="col-span-2 px-3 py-2 border rounded-lg text-sm"
                        value={item.volume}
                        onChange={(e) => {
                          const copy = [...rabItems];
                          copy[idx].volume = Number(e.target.value);
                          setRabItems(copy);
                        }}
                      />
                      <input
                        type="text"
                        required
                        placeholder="Satuan"
                        className="col-span-2 px-3 py-2 border rounded-lg text-sm"
                        value={item.unit}
                        onChange={(e) => {
                          const copy = [...rabItems];
                          copy[idx].unit = e.target.value;
                          setRabItems(copy);
                        }}
                      />
                      <input
                        type="number"
                        min={0}
                        required
                        placeholder="Harga Satuan"
                        className="col-span-2 px-3 py-2 border rounded-lg text-sm"
                        value={item.unit_price || ""}
                        onChange={(e) => {
                          const copy = [...rabItems];
                          copy[idx].unit_price = Number(e.target.value);
                          setRabItems(copy);
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setRabItems(rabItems.filter((_, i) => i !== idx))}
                        className="col-span-1 text-slate-400 hover:text-red-600 flex justify-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap justify-between items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      setRabItems([...rabItems, { item_name: "", volume: 1, unit: "pcs", unit_price: 0 }])
                    }
                    className="text-sm text-emerald-700 font-semibold hover:underline"
                  >
                    + Tambah Baris Item
                  </button>
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-bold text-slate-800">
                      Estimasi Total:{" "}
                      {formatRp(rabItems.reduce((acc, i) => acc + i.volume * i.unit_price, 0))}
                    </span>
                    <button
                      type="submit"
                      className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-semibold"
                    >
                      Simpan RAB
                    </button>
                  </div>
                </div>
              </form>
            )}

            <div className="space-y-4">
              {rabs.map((rab) => {
                const total = rab.items.reduce(
                  (acc, i) => acc + Number(i.volume) * Number(i.unit_price),
                  0
                );
                return (
                  <div key={rab.id} className="bg-white p-5 rounded-2xl border border-slate-200">
                    <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
                      <div>
                        <h4 className="font-bold text-lg text-slate-900">{rab.title}</h4>
                        <span
                          className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                            rab.status === "REALIZED"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {rab.status === "REALIZED" ? "Sudah Direalisasikan" : "Perencanaan (Draft)"}
                        </span>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-slate-500">Total Anggaran</div>
                        <div className="text-xl font-bold text-emerald-700">{formatRp(total)}</div>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left border-t border-slate-100">
                        <thead className="text-xs text-slate-500 bg-slate-50">
                          <tr>
                            <th className="py-2 px-3">Item Kebutuhan</th>
                            <th className="py-2 px-3">Volume</th>
                            <th className="py-2 px-3">Harga Satuan</th>
                            <th className="py-2 px-3 text-right">Subtotal</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rab.items.map((it, i) => (
                            <tr key={i} className="border-t border-slate-100">
                              <td className="py-2 px-3">{it.item_name}</td>
                              <td className="py-2 px-3">
                                {it.volume} {it.unit}
                              </td>
                              <td className="py-2 px-3">{formatRp(it.unit_price)}</td>
                              <td className="py-2 px-3 text-right font-medium">
                                {formatRp(Number(it.volume) * Number(it.unit_price))}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {isBendahara && rab.status === "DRAFT" && (
                      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2 no-print">
                        <select
                          className="px-3 py-2 border rounded-lg text-sm"
                          value={realizePocketMap[rab.id] || pockets[0]?.id || ""}
                          onChange={(e) =>
                            setRealizePocketMap({
                              ...realizePocketMap,
                              [rab.id]: Number(e.target.value),
                            })
                          }
                        >
                          {pockets.map((p) => (
                            <option key={p.id} value={p.id}>
                              Potong dari: {p.name} ({formatRp(p.balance)})
                            </option>
                          ))}
                        </select>
                        <button
                          onClick={() => handleRealizeRab(rab)}
                          className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg text-sm font-semibold"
                        >
                          Realisasikan ke Pengeluaran
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: IURAN ANGGOTA */}
        {activeTab === "DUES" && (
          <div className="space-y-5">
            {isBendahara && (
              <form
                onSubmit={handleCreateDue}
                className="bg-white p-4 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-3 no-print"
              >
                <input
                  type="text"
                  required
                  placeholder="Nama Anggota"
                  className="px-3 py-2 border rounded-lg text-sm"
                  value={dueForm.member_name}
                  onChange={(e) => setDueForm({ ...dueForm, member_name: e.target.value })}
                />
                <input
                  type="text"
                  required
                  placeholder="Periode (misal: Minggu 1)"
                  className="px-3 py-2 border rounded-lg text-sm"
                  value={dueForm.period}
                  onChange={(e) => setDueForm({ ...dueForm, period: e.target.value })}
                />
                <input
                  type="number"
                  required
                  placeholder="Nominal Rp"
                  className="px-3 py-2 border rounded-lg text-sm"
                  value={dueForm.amount}
                  onChange={(e) => setDueForm({ ...dueForm, amount: e.target.value })}
                />
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-semibold py-2"
                >
                  + Tambah Tagihan Iuran
                </button>
              </form>
            )}

            {isBendahara && pockets.length > 0 && (
              <div className="flex items-center gap-2 text-sm no-print">
                <span className="text-slate-600">Pos tujuan setoran iuran:</span>
                <select
                  className="px-3 py-1.5 bg-white border rounded-lg font-medium"
                  value={duePocketId}
                  onChange={(e) => setDuePocketId(Number(e.target.value))}
                >
                  {pockets.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs text-slate-500">
                  <tr>
                    <th className="py-3 px-4">Nama Anggota</th>
                    <th className="py-3 px-4">Periode</th>
                    <th className="py-3 px-4">Nominal</th>
                    <th className="py-3 px-4">Status</th>
                    {isBendahara && <th className="py-3 px-4 text-right no-print">Aksi</th>}
                  </tr>
                </thead>
                <tbody>
                  {dues.map((d) => (
                    <tr key={d.id} className="border-t border-slate-100">
                      <td className="py-3 px-4 font-medium">{d.member_name}</td>
                      <td className="py-3 px-4">{d.period}</td>
                      <td className="py-3 px-4">{formatRp(d.amount)}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            d.is_paid ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {d.is_paid ? "Lunas" : "Belum Bayar"}
                        </span>
                      </td>
                      {isBendahara && (
                        <td className="py-3 px-4 text-right no-print">
                          {!d.is_paid && (
                            <button
                              onClick={() => handlePayDue(d.id)}
                              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold"
                            >
                              Tandai Lunas
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: BUKU KAS UMUM */}
        {activeTab === "LEDGER" && (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs text-slate-500">
                  <tr>
                    <th className="py-3 px-4">Tanggal</th>
                    <th className="py-3 px-4">Pos Tabungan</th>
                    <th className="py-3 px-4">Kategori & Keterangan</th>
                    <th className="py-3 px-4">Pencatat</th>
                    <th className="py-3 px-4 text-right">Nominal</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((t) => (
                    <tr key={t.id} className="border-t border-slate-100">
                      <td className="py-3 px-4 text-xs text-slate-500">
                        {new Date(t.created_at).toLocaleDateString("id-ID")}
                      </td>
                      <td className="py-3 px-4 font-medium">{t.pocket_name}</td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800">{t.category}</div>
                        <div className="text-xs text-slate-500">{t.description}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">{t.created_by || "-"}</td>
                      <td
                        className={`py-3 px-4 text-right font-bold ${
                          t.type === "IN" ? "text-emerald-600" : "text-rose-600"
                        }`}
                      >
                        {t.type === "IN" ? "+" : "-"} {formatRp(t.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: AKUN ANGGOTA */}
        {activeTab === "MEMBERS" && (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="py-3 px-4">Nama</th>
                  <th className="py-3 px-4">Username</th>
                  <th className="py-3 px-4">Hak Akses</th>
                  {isBendahara && <th className="py-3 px-4 text-right">Ubah Peran</th>}
                </tr>
              </thead>
              <tbody>
                {members.map((m) => (
                  <tr key={m.id} className="border-t border-slate-100">
                    <td className="py-3 px-4 font-semibold">{m.name}</td>
                    <td className="py-3 px-4 text-slate-500">@{m.username}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          m.role === "BENDAHARA"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {m.role}
                      </span>
                    </td>
                    {isBendahara && (
                      <td className="py-3 px-4 text-right">
                        {m.id !== user.id && (
                          <button
                            onClick={() =>
                              handleRoleChange(
                                m.id,
                                m.role === "BENDAHARA" ? "ANGGOTA" : "BENDAHARA"
                              )
                            }
                            className="text-xs text-emerald-700 hover:underline font-semibold"
                          >
                            Jadikan {m.role === "BENDAHARA" ? "Anggota" : "Bendahara"}
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {/* Modal Setor / Tarik */}
      {txModal.open && txModal.pocket && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6">
            <h3 className="font-bold text-lg text-slate-900">
              {txModal.type === "IN" ? "Setor Dana ke" : "Tarik Uang dari"} {txModal.pocket.name}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Saldo saat ini: <strong>{formatRp(txModal.pocket.balance)}</strong>
            </p>

            <form onSubmit={handleTxSubmit} className="space-y-3 mt-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Nominal (Rp)</label>
                <input
                  type="number"
                  min={1}
                  required
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                  value={txForm.amount}
                  onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Kategori</label>
                <input
                  type="text"
                  placeholder={txModal.type === "IN" ? "Misal: Dana Usaha / Donasi" : "Misal: Beli Perlengkapan"}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                  value={txForm.category}
                  onChange={(e) => setTxForm({ ...txForm, category: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Keterangan</label>
                <input
                  type="text"
                  placeholder="Catatan tambahan..."
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                  value={txForm.description}
                  onChange={(e) => setTxForm({ ...txForm, description: e.target.value })}
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setTxModal({ open: false, pocket: null, type: "IN" })}
                  className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className={`px-4 py-2 text-sm text-white font-semibold rounded-lg ${
                    txModal.type === "IN"
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-rose-600 hover:bg-rose-700"
                  }`}
                >
                  Simpan Transaksi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
