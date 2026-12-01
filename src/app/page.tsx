"use client";

import React, { useState, useEffect, useCallback } from "react";

type User = {
  id: number;
  name: string;
  username: string;
  role: "BENDAHARA" | "ANGGOTA";
};

type Pocket = {
  id: number;
  name: string;
  target_amount: string;
  balance: string;
};

type Transaction = {
  id: number;
  pocket_id: number;
  pocket_name?: string;
  type: "IN" | "OUT";
  category: string;
  amount: string;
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
  status: "DRAFT" | "DISETUJUI" | "TEREALISASI";
  created_at: string;
  items: RabItem[];
};

type Due = {
  id: number;
  member_name: string;
  period: string;
  amount: string;
  is_paid: boolean;
  paid_at: string | null;
};

const formatRp = (val: number | string) => {
  const num = Number(val) || 0;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(num);
};

export default function BendaharaProApp() {
  const [user, setUser] = useState<User | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [authMode, setAuthMode] = useState<"LOGIN" | "REGISTER">("LOGIN");
  const [authError, setAuthError] = useState("");
  const [authSuccess, setAuthSuccess] = useState("");

  // Form Auth
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState("");

  // Navigasi Tab
  const [activeTab, setActiveTab] = useState<
    "RINGKASAN" | "POS" | "RAB" | "IURAN" | "BUKU_KAS" | "ANGGOTA"
  >("RINGKASAN");

  // Data Aplikasi
  const [pockets, setPockets] = useState<Pocket[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [rabs, setRabs] = useState<Rab[]>([]);
  const [dues, setDues] = useState<Due[]>([]);
  const [members, setMembers] = useState<User[]>([]);

  // Form Pos Tabungan
  const [pocketName, setPocketName] = useState("");
  const [pocketTarget, setPocketTarget] = useState("");

  // Form Transaksi
  const [txPocketId, setTxPocketId] = useState("");
  const [txType, setTxType] = useState<"IN" | "OUT">("IN");
  const [txCategory, setTxCategory] = useState("Iuran Anggota");
  const [txAmount, setTxAmount] = useState("");
  const [txDesc, setTxDesc] = useState("");

  // Form RAB
  const [rabTitle, setRabTitle] = useState("");
  const [rabItems, setRabItems] = useState<RabItem[]>([
    { item_name: "", volume: 1, unit: "pcs", unit_price: 0 },
  ]);
  const [realizePocketId, setRealizePocketId] = useState<{ [key: number]: string }>({});

  // Form Iuran
  const [dueMember, setDueMember] = useState("");
  const [duePeriod, setDuePeriod] = useState("Bulan Ini");
  const [dueAmount, setDueAmount] = useState("");

  const loadData = useCallback(async () => {
    try {
      const [pRes, tRes, rRes, dRes, mRes] = await Promise.all([
        fetch("/api/pockets"),
        fetch("/api/transactions"),
        fetch("/api/rabs"),
        fetch("/api/dues"),
        fetch("/api/users"),
      ]);

      if (pRes.ok) {
        const pData = await pRes.json();
        setPockets(pData);
        if (pData.length > 0) {
          setTxPocketId((prev) => prev || String(pData[0].id));
        }
      }
      if (tRes.ok) setTransactions(await tRes.json());
      if (rRes.ok) setRabs(await rRes.json());
      if (dRes.ok) setDues(await dRes.json());
      if (mRes.ok) setMembers(await mRes.json());
    } catch (err) {
      console.error("Gagal memuat data:", err);
    }
  }, []);

  useEffect(() => {
    const checkSession = async () => {
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
          await loadData();
        }
      } catch {
        // Belum login
      } finally {
        setLoadingAuth(false);
      }
    };
    checkSession();
  }, [loadData]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthSuccess("");

    const endpoint = authMode === "LOGIN" ? "/api/auth/login" : "/api/auth/register";
    const payload =
      authMode === "LOGIN"
        ? { username, password }
        : { name, username, password, inviteCode };

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok) {
      setAuthError(data.error || "Terjadi kesalahan");
      return;
    }

    if (authMode === "REGISTER") {
      setAuthSuccess(`Akun berhasil dibuat sebagai ${data.role}! Silakan login.`);
      setAuthMode("LOGIN");
      setPassword("");
    } else {
      setUser(data.user);
      await loadData();
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
  };

  const handleCreatePocket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pocketName) return;
    const res = await fetch("/api/pockets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: pocketName,
        target_amount: Number(pocketTarget) || 0,
      }),
    });
    if (res.ok) {
      setPocketName("");
      setPocketTarget("");
      loadData();
    }
  };

  const handleTxSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!txPocketId || !txAmount) return;
    const res = await fetch("/api/transactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pocket_id: Number(txPocketId),
        type: txType,
        category: txCategory,
        amount: Number(txAmount),
        description: txDesc,
      }),
    });
    if (res.ok) {
      setTxAmount("");
      setTxDesc("");
      loadData();
    } else {
      const err = await res.json();
      alert(err.error || "Gagal menyimpan transaksi");
    }
  };

  const handleDeleteTx = async (id: number) => {
    if (
      !confirm(
        "Yakin ingin menghapus transaksi ini? Saldo pos tabungan akan otomatis disesuaikan."
      )
    )
      return;

    const res = await fetch(`/api/transactions/${id}`, {
      method: "DELETE",
    });

    if (res.ok) {
      loadData();
    } else {
      const err = await res.json();
      alert(err.error || "Gagal menghapus transaksi");
    }
  };

  const handleAddRabItem = () => {
    setRabItems([...rabItems, { item_name: "", volume: 1, unit: "pcs", unit_price: 0 }]);
  };

  const handleRabItemChange = (index: number, field: keyof RabItem, value: string | number) => {
    const updated = [...rabItems];
    updated[index] = { ...updated[index], [field]: value };
    setRabItems(updated);
  };

  const handleCreateRab = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rabTitle) return;
    const validItems = rabItems.filter((i) => i.item_name.trim() !== "");
    if (validItems.length === 0) return alert("Minimal isi 1 rincian barang/kegiatan");

    const res = await fetch("/api/rabs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: rabTitle, items: validItems }),
    });
    if (res.ok) {
      setRabTitle("");
      setRabItems([{ item_name: "", volume: 1, unit: "pcs", unit_price: 0 }]);
      loadData();
    }
  };

  const handleRealizeRab = async (rabId: number) => {
    const selectedPocket = realizePocketId[rabId] || (pockets[0]?.id ? String(pockets[0].id) : "");
    if (!selectedPocket) return alert("Pilih pos tabungan sumber dana terlebih dahulu");

    if (!confirm("Realisasikan RAB ini? Total biaya RAB akan otomatis dipotong dari pos yang dipilih."))
      return;

    const res = await fetch(`/api/rabs/${rabId}/realize`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pocket_id: Number(selectedPocket) }),
    });

    if (res.ok) {
      loadData();
    } else {
      const err = await res.json();
      alert(err.error || "Gagal merealisasikan RAB");
    }
  };

  const handleCreateDue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dueMember || !dueAmount) return;
    const res = await fetch("/api/dues", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        member_name: dueMember,
        period: duePeriod,
        amount: Number(dueAmount),
      }),
    });
    if (res.ok) {
      setDueMember("");
      setDueAmount("");
      loadData();
    }
  };

  const handleToggleDue = async (id: number, currentStatus: boolean) => {
    const res = await fetch(`/api/dues/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_paid: !currentStatus }),
    });
    if (res.ok) loadData();
  };

  const handleChangeRole = async (targetUserId: number, newRole: "BENDAHARA" | "ANGGOTA") => {
    const res = await fetch(`/api/users/${targetUserId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: newRole }),
    });
    if (res.ok) loadData();
  };

  if (loadingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600">
        Memuat aplikasi...
      </div>
    );
  }

  // HALAMAN LOGIN / REGISTER
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-7 border border-slate-200">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-xl">
              Rp
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800">BendaharaPro</h1>
              <p className="text-xs text-slate-500">Sistem Keuangan & RAB Kelompok</p>
            </div>
          </div>

          <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl mb-5">
            <button
              type="button"
              onClick={() => {
                setAuthMode("LOGIN");
                setAuthError("");
              }}
              className={`py-2 text-sm font-semibold rounded-lg transition ${
                authMode === "LOGIN"
                  ? "bg-white text-emerald-700 shadow-sm"
                  : "text-slate-600"
              }`}
            >
              Masuk Akun
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode("REGISTER");
                setAuthError("");
              }}
              className={`py-2 text-sm font-semibold rounded-lg transition ${
                authMode === "REGISTER"
                  ? "bg-white text-emerald-700 shadow-sm"
                  : "text-slate-600"
              }`}
            >
              Daftar Anggota
            </button>
          </div>

          {authError && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">
              {authError}
            </div>
          )}
          {authSuccess && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
              {authSuccess}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authMode === "REGISTER" && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Ahmad Fauzi"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Username
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Username untuk login"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
              />
            </div>

            {authMode === "REGISTER" && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kode Undangan Kelompok
                </label>
                <input
                  type="text"
                  required
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  placeholder="Masukkan kode undangan"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  *Pendaftar pertama otomatis menjadi Bendahara.
                </p>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition"
            >
              {authMode === "LOGIN" ? "Masuk ke Dashboard" : "Daftar Sekarang"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // KALKULASI RINGKASAN
  const totalBalance = pockets.reduce((acc, p) => acc + Number(p.balance), 0);
  const totalIn = transactions
    .filter((t) => t.type === "IN")
    .reduce((acc, t) => acc + Number(t.amount), 0);
  const totalOut = transactions
    .filter((t) => t.type === "OUT")
    .reduce((acc, t) => acc + Number(t.amount), 0);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {/* NAVBAR */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold">
              Rp
            </div>
            <div>
              <h1 className="font-bold text-slate-900 leading-tight">BendaharaPro</h1>
              <p className="text-[11px] text-slate-500">Transparansi Keuangan Kelompok</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-semibold text-slate-800">{user.name}</p>
              <span
                className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  user.role === "BENDAHARA"
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {user.role}
              </span>
            </div>
            <button
              onClick={handleLogout}
              className="text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700"
            >
              Keluar
            </button>
          </div>
        </div>

        {/* MENU TABS */}
        <div className="max-w-6xl mx-auto px-4 flex gap-1 overflow-x-auto border-t border-slate-100">
          {[
            { id: "RINGKASAN", label: "Ringkasan" },
            { id: "POS", label: "Pos Tabungan" },
            { id: "RAB", label: "Kalkulator RAB" },
            { id: "IURAN", label: "Iuran Anggota" },
            { id: "BUKU_KAS", label: "Buku Kas" },
            { id: "ANGGOTA", label: "Akun Anggota" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition ${
                activeTab === tab.id
                  ? "border-emerald-600 text-emerald-700"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* KONTEN UTAMA */}
      <main className="max-w-6xl mx-auto px-4 py-6">
        {/* TAB 1: RINGKASAN */}
        {activeTab === "RINGKASAN" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-emerald-600 text-white rounded-2xl p-5 shadow-sm">
                <p className="text-xs uppercase tracking-wider text-emerald-100">
                  Total Saldo Kas Keseluruhan
                </p>
                <p className="text-2xl font-bold mt-1">{formatRp(totalBalance)}</p>
              </div>
              <div className="bg-white rounded-2xl p-5 border border-slate-200">
                <p className="text-xs uppercase tracking-wider text-slate-400">
                  Total Pemasukan
                </p>
                <p className="text-2xl font-bold text-emerald-600 mt-1">
                  +{formatRp(totalIn)}
                </p>
              </div>
              <div className="bg-white rounded-2xl p-5 border border-slate-200">
                <p className="text-xs uppercase tracking-wider text-slate-400">
                  Total Pengeluaran
                </p>
                <p className="text-2xl font-bold text-rose-600 mt-1">
                  -{formatRp(totalOut)}
                </p>
              </div>
            </div>

            {/* FORM INPUT TRANSAKSI CEPAT (KHUSUS BENDAHARA) */}
            {user.role === "BENDAHARA" && (
              <div className="bg-white rounded-2xl p-5 border border-slate-200">
                <h2 className="font-bold text-slate-800 mb-4">Catat Pemasukan / Pengeluaran</h2>
                <form onSubmit={handleTxSubmit} className="grid grid-cols-1 md:grid-cols-5 gap-3">
                  <select
                    value={txPocketId}
                    onChange={(e) => setTxPocketId(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  >
                    {pockets.map((p) => (
                      <option key={p.id} value={p.id}>
                        Pos: {p.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={txType}
                    onChange={(e) => setTxType(e.target.value as "IN" | "OUT")}
                    className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  >
                    <option value="IN">Pemasukan (+)</option>
                    <option value="OUT">Pengeluaran (-)</option>
                  </select>

                  <input
                    type="text"
                    required
                    value={txCategory}
                    onChange={(e) => setTxCategory(e.target.value)}
                    placeholder="Kategori (mis. Iuran/Konsumsi)"
                    className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />

                  <input
                    type="number"
                    required
                    min={1}
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    placeholder="Nominal (Rp)"
                    className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={txDesc}
                      onChange={(e) => setTxDesc(e.target.value)}
                      placeholder="Keterangan"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm whitespace-nowrap"
                    >
                      Simpan
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* DAFTAR POS RINGKAS */}
            <div>
              <h2 className="font-bold text-slate-800 mb-3">Saldo Per Pos Tabungan</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {pockets.map((p) => {
                  const target = Number(p.target_amount);
                  const bal = Number(p.balance);
                  const pct = target > 0 ? Math.min(100, Math.round((bal / target) * 100)) : 0;
                  return (
                    <div key={p.id} className="bg-white rounded-2xl p-5 border border-slate-200">
                      <div className="flex justify-between items-start">
                        <h3 className="font-bold text-slate-800">{p.name}</h3>
                        {target > 0 && (
                          <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                            {pct}%
                          </span>
                        )}
                      </div>
                      <p className="text-xl font-bold text-slate-900 mt-2">{formatRp(bal)}</p>
                      {target > 0 && (
                        <>
                          <div className="w-full bg-slate-100 h-2 rounded-full mt-3 overflow-hidden">
                            <div
                              className="bg-emerald-600 h-full rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <p className="text-xs text-slate-400 mt-1.5">
                            Target: {formatRp(target)}
                          </p>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: POS TABUNGAN */}
        {activeTab === "POS" && (
          <div className="space-y-6">
            {user.role === "BENDAHARA" && (
              <div className="bg-white rounded-2xl p-5 border border-slate-200 max-w-xl">
                <h2 className="font-bold text-slate-800 mb-3">Buat Pos Tabungan / Anggaran Baru</h2>
                <form onSubmit={handleCreatePocket} className="space-y-3">
                  <input
                    type="text"
                    required
                    value={pocketName}
                    onChange={(e) => setPocketName(e.target.value)}
                    placeholder="Nama Pos (mis. Dana Acara, Kas Konsumsi)"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  <input
                    type="number"
                    min={0}
                    value={pocketTarget}
                    onChange={(e) => setPocketTarget(e.target.value)}
                    placeholder="Target Dana Opsional (Rp)"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold"
                  >
                    + Tambah Pos
                  </button>
                </form>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {pockets.map((p) => (
                <div key={p.id} className="bg-white rounded-2xl p-5 border border-slate-200">
                  <h3 className="font-bold text-slate-800">{p.name}</h3>
                  <p className="text-2xl font-bold text-emerald-700 mt-2">
                    {formatRp(p.balance)}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Target: {Number(p.target_amount) > 0 ? formatRp(p.target_amount) : "Tanpa Target"}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: KALKULATOR RAB */}
        {activeTab === "RAB" && (
          <div className="space-y-6">
            {user.role === "BENDAHARA" && (
              <div className="bg-white rounded-2xl p-5 border border-slate-200">
                <h2 className="font-bold text-slate-800 mb-3">Buat Rencana Anggaran Biaya (RAB)</h2>
                <form onSubmit={handleCreateRab} className="space-y-4">
                  <input
                    type="text"
                    required
                    value={rabTitle}
                    onChange={(e) => setRabTitle(e.target.value)}
                    placeholder="Judul Kegiatan / Proyek RAB"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-medium"
                  />

                  <div className="space-y-2">
                    {rabItems.map((item, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-2">
                        <input
                          type="text"
                          placeholder="Nama Item"
                          value={item.item_name}
                          onChange={(e) => handleRabItemChange(idx, "item_name", e.target.value)}
                          className="col-span-5 px-3 py-2 rounded-xl border border-slate-300 text-sm"
                        />
                        <input
                          type="number"
                          min={1}
                          placeholder="Vol"
                          value={item.volume}
                          onChange={(e) =>
                            handleRabItemChange(idx, "volume", Number(e.target.value))
                          }
                          className="col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-sm"
                        />
                        <input
                          type="text"
                          placeholder="Satuan"
                          value={item.unit}
                          onChange={(e) => handleRabItemChange(idx, "unit", e.target.value)}
                          className="col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-sm"
                        />
                        <input
                          type="number"
                          min={0}
                          placeholder="Harga Satuan"
                          value={item.unit_price || ""}
                          onChange={(e) =>
                            handleRabItemChange(idx, "unit_price", Number(e.target.value))
                          }
                          className="col-span-3 px-3 py-2 rounded-xl border border-slate-300 text-sm"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <button
                      type="button"
                      onClick={handleAddRabItem}
                      className="text-sm font-semibold text-emerald-700 hover:underline"
                    >
                      + Tambah Baris Item
                    </button>
                    <div className="text-sm font-bold text-slate-800">
                      Estimasi Total:{" "}
                      {formatRp(
                        rabItems.reduce(
                          (sum, i) => sum + (Number(i.volume) || 0) * (Number(i.unit_price) || 0),
                          0
                        )
                      )}
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold"
                  >
                    Simpan RAB
                  </button>
                </form>
              </div>
            )}

            <div className="space-y-4">
              {rabs.map((rab) => {
                const totalRab = (rab.items || []).reduce(
                  (sum, it) => sum + Number(it.volume) * Number(it.unit_price),
                  0
                );
                return (
                  <div key={rab.id} className="bg-white rounded-2xl p-5 border border-slate-200">
                    <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
                      <div>
                        <h3 className="font-bold text-slate-800 text-lg">{rab.title}</h3>
                        <p className="text-xs text-slate-500">
                          Total Anggaran: <strong className="text-slate-800">{formatRp(totalRab)}</strong>
                        </p>
                      </div>
                      <span
                        className={`text-xs font-bold px-3 py-1 rounded-full ${
                          rab.status === "TEREALISASI"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {rab.status}
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left border-t border-slate-100">
                        <thead className="text-xs text-slate-500 bg-slate-50">
                          <tr>
                            <th className="px-3 py-2">Item</th>
                            <th className="px-3 py-2">Volume</th>
                            <th className="px-3 py-2">Harga Satuan</th>
                            <th className="px-3 py-2 text-right">Subtotal</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {(rab.items || []).map((it, i) => (
                            <tr key={i}>
                              <td className="px-3 py-2">{it.item_name}</td>
                              <td className="px-3 py-2">
                                {it.volume} {it.unit}
                              </td>
                              <td className="px-3 py-2">{formatRp(it.unit_price)}</td>
                              <td className="px-3 py-2 text-right font-medium">
                                {formatRp(Number(it.volume) * Number(it.unit_price))}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {user.role === "BENDAHARA" && rab.status !== "TEREALISASI" && (
                      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2 justify-end">
                        <select
                          value={realizePocketId[rab.id] || (pockets[0]?.id ? String(pockets[0].id) : "")}
                          onChange={(e) =>
                            setRealizePocketId({ ...realizePocketId, [rab.id]: e.target.value })
                          }
                          className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs"
                        >
                          {pockets.map((p) => (
                            <option key={p.id} value={p.id}>
                              Potong dari: {p.name}
                            </option>
                          ))}
                        </select>
                        <button
                          onClick={() => handleRealizeRab(rab.id)}
                          className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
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

        {/* TAB 4: IURAN ANGGOTA */}
        {activeTab === "IURAN" && (
          <div className="space-y-6">
            {user.role === "BENDAHARA" && (
              <div className="bg-white rounded-2xl p-5 border border-slate-200">
                <h2 className="font-bold text-slate-800 mb-3">Tambah Tagihan Iuran Anggota</h2>
                <form onSubmit={handleCreateDue} className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <input
                    type="text"
                    required
                    value={dueMember}
                    onChange={(e) => setDueMember(e.target.value)}
                    placeholder="Nama Anggota"
                    className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={duePeriod}
                    onChange={(e) => setDuePeriod(e.target.value)}
                    placeholder="Periode (mis. Minggu 1)"
                    className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  <input
                    type="number"
                    required
                    min={1}
                    value={dueAmount}
                    onChange={(e) => setDueAmount(e.target.value)}
                    placeholder="Nominal Iuran (Rp)"
                    className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold"
                  >
                    + Tambah Tagihan
                  </button>
                </form>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-500 text-xs">
                  <tr>
                    <th className="px-4 py-3">Nama Anggota</th>
                    <th className="px-4 py-3">Periode</th>
                    <th className="px-4 py-3">Nominal</th>
                    <th className="px-4 py-3">Status</th>
                    {user.role === "BENDAHARA" && <th className="px-4 py-3 text-right">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dues.map((d) => (
                    <tr key={d.id}>
                      <td className="px-4 py-3 font-medium">{d.member_name}</td>
                      <td className="px-4 py-3 text-slate-600">{d.period}</td>
                      <td className="px-4 py-3">{formatRp(d.amount)}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                            d.is_paid
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-rose-100 text-rose-700"
                          }`}
                        >
                          {d.is_paid ? "LUNAS" : "BELUM LUNAS"}
                        </span>
                      </td>
                      {user.role === "BENDAHARA" && (
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => handleToggleDue(d.id, d.is_paid)}
                            className="text-xs font-semibold text-emerald-700 hover:underline"
                          >
                            {d.is_paid ? "Batalkan Lunas" : "Tandai Lunas"}
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: BUKU KAS (DENGAN FITUR HAPUS TRANSAKSI) */}
        {activeTab === "BUKU_KAS" && (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center">
              <h2 className="font-bold text-slate-800">Riwayat Buku Kas Umum</h2>
              <span className="text-xs text-slate-500">Total {transactions.length} transaksi</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-500 text-xs">
                  <tr>
                    <th className="px-4 py-3">Tanggal</th>
                    <th className="px-4 py-3">Pos</th>
                    <th className="px-4 py-3">Kategori & Keterangan</th>
                    <th className="px-4 py-3">Dicatat Oleh</th>
                    <th className="px-4 py-3 text-right">Nominal</th>
                    {user.role === "BENDAHARA" && <th className="px-4 py-3 text-right">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {transactions.length === 0 ? (
                    <tr>
                      <td
                        colSpan={user.role === "BENDAHARA" ? 6 : 5}
                        className="px-4 py-8 text-center text-slate-400"
                      >
                        Belum ada transaksi tercatat.
                      </td>
                    </tr>
                  ) : (
                    transactions.map((t) => (
                      <tr key={t.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                          {new Date(t.created_at).toLocaleDateString("id-ID", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-700">
                          {t.pocket_name || "-"}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-800">{t.category}</p>
                          {t.description && (
                            <p className="text-xs text-slate-500">{t.description}</p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">{t.created_by}</td>
                        <td
                          className={`px-4 py-3 text-right font-bold whitespace-nowrap ${
                            t.type === "IN" ? "text-emerald-600" : "text-rose-600"
                          }`}
                        >
                          {t.type === "IN" ? "+" : "-"}
                          {formatRp(t.amount)}
                        </td>
                        {user.role === "BENDAHARA" && (
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <button
                              onClick={() => handleDeleteTx(t.id)}
                              className="text-xs font-semibold text-rose-600 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 px-2.5 py-1 rounded-lg transition"
                            >
                              Hapus
                            </button>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 6: AKUN ANGGOTA */}
        {activeTab === "ANGGOTA" && (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-100">
              <h2 className="font-bold text-slate-800">Daftar Akun Terdaftar</h2>
            </div>
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 text-xs">
                <tr>
                  <th className="px-4 py-3">Nama</th>
                  <th className="px-4 py-3">Username</th>
                  <th className="px-4 py-3">Hak Akses</th>
                  {user.role === "BENDAHARA" && <th className="px-4 py-3 text-right">Ubah Peran</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {members.map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-3 font-medium">{m.name}</td>
                    <td className="px-4 py-3 text-slate-500">@{m.username}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                          m.role === "BENDAHARA"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {m.role}
                      </span>
                    </td>
                    {user.role === "BENDAHARA" && (
                      <td className="px-4 py-3 text-right">
                        {m.id !== user.id && (
                          <button
                            onClick={() =>
                              handleChangeRole(
                                m.id,
                                m.role === "BENDAHARA" ? "ANGGOTA" : "BENDAHARA"
                              )
                            }
                            className="text-xs font-semibold text-emerald-700 hover:underline"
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
    </div>
  );
}