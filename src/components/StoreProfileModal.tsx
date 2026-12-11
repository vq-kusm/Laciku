import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Plus,
  RotateCcw,
  ShieldCheck,
  Store,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { StoreProfile, UserAccount, UserRole } from '../types/pos';
import { generateId } from '../utils/formatters';
import { INITIAL_STORE_PROFILE } from '../utils/seedData';

interface StoreProfileModalProps {
  isOpen: boolean;
  storeProfile: StoreProfile;
  accounts: UserAccount[];
  currentUserId: string;
  onClose: () => void;
  onSaveProfile: (profile: StoreProfile) => void;
  onSaveAccounts: (accounts: UserAccount[]) => void;
}

export const StoreProfileModal: React.FC<StoreProfileModalProps> = ({
  isOpen,
  storeProfile,
  accounts,
  currentUserId,
  onClose,
  onSaveProfile,
  onSaveAccounts,
}) => {
  const [activeTab, setActiveTab] = useState<'profile' | 'accounts'>('profile');

  // Store profile form state
  const [name, setName] = useState(storeProfile.name);
  const [tagline, setTagline] = useState(storeProfile.tagline);
  const [address, setAddress] = useState(storeProfile.address);
  const [phone, setPhone] = useState(storeProfile.phone);
  const [receiptFooterNote, setReceiptFooterNote] = useState(
    storeProfile.receiptFooterNote
  );

  // Account management state
  const [draftAccounts, setDraftAccounts] = useState<UserAccount[]>(accounts);
  const [newUsername, setNewUsername] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('kasir');
  const [newPin, setNewPin] = useState('');
  const [accountError, setAccountError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab('profile');
      setName(storeProfile.name);
      setTagline(storeProfile.tagline);
      setAddress(storeProfile.address);
      setPhone(storeProfile.phone);
      setReceiptFooterNote(storeProfile.receiptFooterNote);
      setDraftAccounts(accounts.map((a) => ({ ...a })));
      setNewUsername('');
      setNewDisplayName('');
      setNewRole('kasir');
      setNewPin('');
      setAccountError(null);
    }
  }, [isOpen, storeProfile, accounts]);

  if (!isOpen) return null;

  const handleSubmitProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;

    onSaveProfile({
      name: cleanName,
      tagline: tagline.trim(),
      address: address.trim(),
      phone: phone.trim(),
      receiptFooterNote: receiptFooterNote.trim(),
    });
    onClose();
  };

  const handleResetDefault = () => {
    setName(INITIAL_STORE_PROFILE.name);
    setTagline(INITIAL_STORE_PROFILE.tagline);
    setAddress(INITIAL_STORE_PROFILE.address);
    setPhone(INITIAL_STORE_PROFILE.phone);
    setReceiptFooterNote(INITIAL_STORE_PROFILE.receiptFooterNote);
  };

  const handleAddAccount = () => {
    const cleanUser = newUsername.trim().toLowerCase();
    const cleanName = newDisplayName.trim();
    const cleanPin = newPin.trim();

    if (!cleanUser || !cleanName || cleanPin.length < 4) {
      setAccountError(
        'Username, Nama Tampilan, dan PIN (minimal 4 karakter) wajib diisi.'
      );
      return;
    }

    if (/\s/.test(cleanUser)) {
      setAccountError('Username tidak boleh mengandung spasi.');
      return;
    }

    if (draftAccounts.some((a) => a.username.toLowerCase() === cleanUser)) {
      setAccountError(`Username "${cleanUser}" sudah digunakan.`);
      return;
    }

    setAccountError(null);
    const updated = [
      ...draftAccounts,
      {
        id: generateId('usr'),
        username: cleanUser,
        displayName: cleanName,
        role: newRole,
        pin: cleanPin,
      },
    ];
    setDraftAccounts(updated);
    onSaveAccounts(updated);
    setNewUsername('');
    setNewDisplayName('');
    setNewPin('');
  };

  const handleUpdateAccountField = (
    id: string,
    field: keyof UserAccount,
    value: string
  ) => {
    setAccountError(null);
    setDraftAccounts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, [field]: value } : a))
    );
  };

  const handleSaveAccountsChanges = () => {
    for (const acc of draftAccounts) {
      if (!acc.username.trim() || !acc.displayName.trim() || acc.pin.trim().length < 4) {
        setAccountError(
          `Pastikan akun "${acc.username || 'tanpa nama'}" memiliki username, nama, dan PIN minimal 4 karakter.`
        );
        return;
      }
    }

    const usernames = draftAccounts.map((a) => a.username.trim().toLowerCase());
    if (new Set(usernames).size !== usernames.length) {
      setAccountError('Terdapat username ganda. Setiap akun harus unik.');
      return;
    }

    const ownerCount = draftAccounts.filter((a) => a.role === 'owner').length;
    if (ownerCount === 0) {
      setAccountError('Minimal harus ada 1 akun dengan peran Owner.');
      return;
    }

    onSaveAccounts(
      draftAccounts.map((a) => ({
        ...a,
        username: a.username.trim().toLowerCase(),
        displayName: a.displayName.trim(),
        pin: a.pin.trim(),
      }))
    );
    onClose();
  };

  const handleDeleteAccount = (acc: UserAccount) => {
    if (acc.id === currentUserId) {
      setAccountError('Tidak dapat menghapus akun yang sedang digunakan login.');
      return;
    }
    const ownerCount = draftAccounts.filter((a) => a.role === 'owner').length;
    if (acc.role === 'owner' && ownerCount <= 1) {
      setAccountError('Minimal harus menyisakan 1 akun Owner.');
      return;
    }
    const updated = draftAccounts.filter((a) => a.id !== acc.id);
    setDraftAccounts(updated);
    onSaveAccounts(updated);
    setAccountError(null);
  };

  const previewAddressLine = [
    address.trim(),
    phone.trim() ? `Telp ${phone.trim()}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
      <div className="my-6 w-full max-w-2xl rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Pengaturan Profil Toko & Akun Pengguna
              </h3>
              <p className="text-xs text-slate-500">
                Atur identitas toko pada struk cetak serta kelola akun login Owner & Kasir.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Tutup pengaturan toko"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-slate-200 bg-slate-50 px-6 py-2.5">
          <div className="inline-flex rounded-lg bg-slate-200/70 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-bold transition-colors ${
                activeTab === 'profile'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Store className="h-3.5 w-3.5" />
              <span>Profil Toko & Struk</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('accounts')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-bold transition-colors ${
                activeTab === 'accounts'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>Kelola Akun ({draftAccounts.length})</span>
            </button>
          </div>
        </div>

        {activeTab === 'profile' ? (
          <form onSubmit={handleSubmitProfile}>
            <div className="max-h-[64vh] space-y-4 overflow-y-auto p-6">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Nama Toko Bangunan *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: TB. Karya Jaya"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Slogan / Jenis Dagangan (Opsional)
                </label>
                <input
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="Contoh: Bahan Bangunan · Alat Listrik · Cat & Besi"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Alamat Toko
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Jl. Raya Kalimalang No. 45"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    No. Telepon / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(021) 864-2190 / 0812-xxxx"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 font-mono text-sm text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Catatan Kaki Struk / Nota
                </label>
                <textarea
                  rows={2}
                  value={receiptFooterNote}
                  onChange={(e) => setReceiptFooterNote(e.target.value)}
                  placeholder="Contoh: Barang yang sudah dibeli dapat diretur sesuai syarat nota."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="mb-2 text-[11px] font-semibold text-slate-500">
                  Pratinjau Tampilan Header & Footer Struk
                </div>
                <div className="rounded-md border border-dashed border-slate-300 bg-white p-3 text-center font-mono text-xs text-slate-900">
                  <div className="text-sm font-bold tracking-tight uppercase">
                    {name.trim() || 'NAMA TOKO ANDA'}
                  </div>
                  {tagline.trim() && (
                    <div className="mt-0.5 text-[11px] text-slate-600">
                      {tagline.trim()}
                    </div>
                  )}
                  {previewAddressLine && (
                    <div className="mt-0.5 text-[11px] text-slate-600">
                      {previewAddressLine}
                    </div>
                  )}
                  <div className="mt-3 border-t border-dashed border-slate-200 pt-2 text-[11px] text-slate-500">
                    <div>
                      Terima kasih telah berbelanja di{' '}
                      {name.trim() || 'toko kami'}.
                    </div>
                    {receiptFooterNote.trim() && (
                      <div className="mt-0.5">{receiptFooterNote.trim()}</div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-6 py-4">
              <button
                type="button"
                onClick={handleResetDefault}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Bawaan</span>
              </button>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-amber-600 px-5 py-2 text-sm font-bold text-white hover:bg-amber-700"
                >
                  Simpan Profil Toko
                </button>
              </div>
            </div>
          </form>
        ) : (
          <div>
            <div className="max-h-[64vh] space-y-5 overflow-y-auto p-6">
              {accountError && (
                <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{accountError}</span>
                </div>
              )}

              <div className="space-y-2.5">
                <h4 className="text-xs font-bold text-slate-700">
                  Daftar Akun Aktif (Ubah Nama atau PIN langsung di bawah)
                </h4>

                {draftAccounts.map((acc) => (
                  <div
                    key={acc.id}
                    className="grid grid-cols-1 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-12"
                  >
                    <div className="sm:col-span-3">
                      <label className="block text-[10px] font-semibold text-slate-500">
                        Username
                      </label>
                      <input
                        type="text"
                        value={acc.username}
                        onChange={(e) =>
                          handleUpdateAccountField(acc.id, 'username', e.target.value)
                        }
                        className="mt-0.5 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900"
                      />
                    </div>

                    <div className="sm:col-span-4">
                      <label className="block text-[10px] font-semibold text-slate-500">
                        Nama Tampilan
                      </label>
                      <input
                        type="text"
                        value={acc.displayName}
                        onChange={(e) =>
                          handleUpdateAccountField(acc.id, 'displayName', e.target.value)
                        }
                        className="mt-0.5 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-semibold text-slate-500">
                        Peran
                      </label>
                      <select
                        value={acc.role}
                        onChange={(e) =>
                          handleUpdateAccountField(acc.id, 'role', e.target.value)
                        }
                        className="mt-0.5 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-900"
                      >
                        <option value="owner">Owner</option>
                        <option value="kasir">Kasir</option>
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-semibold text-slate-500">
                        PIN
                      </label>
                      <input
                        type="text"
                        value={acc.pin}
                        onChange={(e) =>
                          handleUpdateAccountField(acc.id, 'pin', e.target.value)
                        }
                        className="mt-0.5 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900"
                      />
                    </div>

                    <div className="flex justify-end sm:col-span-1 sm:pt-4">
                      <button
                        type="button"
                        onClick={() => handleDeleteAccount(acc)}
                        disabled={acc.id === currentUserId}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                        title={
                          acc.id === currentUserId
                            ? 'Sedang digunakan login'
                            : 'Hapus Akun'
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="mb-3 flex items-center gap-2 text-xs font-bold text-slate-900">
                  <Plus className="h-4 w-4 text-amber-600" />
                  <span>Tambah Akun Kasir / Owner Baru</span>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                  <input
                    type="text"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder="Username (tanpa spasi)"
                    className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 sm:col-span-3"
                  />
                  <input
                    type="text"
                    value={newDisplayName}
                    onChange={(e) => setNewDisplayName(e.target.value)}
                    placeholder="Nama Kasir / Staf"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 sm:col-span-4"
                  />
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as UserRole)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-900 sm:col-span-2"
                  >
                    <option value="kasir">Kasir</option>
                    <option value="owner">Owner</option>
                  </select>
                  <input
                    type="text"
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value)}
                    placeholder="PIN (min 4)"
                    className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 sm:col-span-3"
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
                      Owner: Akses Penuh
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <UserCheck className="h-3.5 w-3.5 text-slate-600" />
                      Kasir: POS, Cek Stok & Struk
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddAccount}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Tambah Akun</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-200 px-6 py-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={handleSaveAccountsChanges}
                className="rounded-lg bg-amber-600 px-5 py-2 text-sm font-bold text-white hover:bg-amber-700"
              >
                Simpan Perubahan Akun
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
