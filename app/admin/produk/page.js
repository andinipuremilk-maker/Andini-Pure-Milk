'use client';
import { useState, useEffect } from 'react';
import { useResponsivePagination } from '../../../lib/useResponsivePagination';
import { DAFTAR_KEMASAN, hargaKemasan } from '../../../lib/produk';
import {
  IconSearch,
  IconPlus,
  IconTag,
  IconArchive,
  IconEdit,
  IconTrash,
  IconX,
  IconAlertCircle,
  IconRefresh,
  IconImage,
  IconMilk,
  IconPackage,
  IconClock
} from '../../../components/ui/icons';

export default function ProdukPage() {
  const [produk, setProduk] = useState([]);
  const [kategori, setKategori] = useState([]);
  const [loading, setLoading] = useState(true);

  // Product Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [formData, setFormData] = useState({});
  const [processing, setProcessing] = useState(false);

  // Category Modal State
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  const [newCatName, setNewCatName] = useState('');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [showArchived, setShowArchived] = useState(false);

  // Responsive Pagination (5 di Mobile, 8 di Tablet, 12 di Desktop)
  const ITEMS_PER_PAGE = useResponsivePagination(5, 8, 12);
  const [currentPage, setCurrentPage] = useState(0);

  // Kembali ke halaman pertama saat filter berubah (disesuaikan saat render, bukan di effect)
  const kunciFilter = `${searchQuery}|${selectedCategory}|${showArchived}`;
  const [kunciFilterSebelumnya, setKunciFilterSebelumnya] = useState(kunciFilter);
  if (kunciFilter !== kunciFilterSebelumnya) {
    setKunciFilterSebelumnya(kunciFilter);
    setCurrentPage(0);
  }

  // Modal Kelola Stok (Barang Masuk / Koreksi Stok) + riwayatnya
  const ALASAN_KOREKSI = [
    'Hasil hitung ulang (stock opname)',
    'Barang rusak / tumpah',
    'Kedaluwarsa',
    'Barang hilang',
    'Salah input sebelumnya',
    'Lainnya'
  ];
  const [stokItem, setStokItem] = useState(null);
  const [stokTipe, setStokTipe] = useState('masuk');
  const [stokNilai, setStokNilai] = useState('');
  const [stokAlasan, setStokAlasan] = useState(ALASAN_KOREKSI[0]);
  const [stokCatatan, setStokCatatan] = useState('');
  const [stokError, setStokError] = useState('');
  const [riwayatStok, setRiwayatStok] = useState([]);
  const [riwayatLoading, setRiwayatLoading] = useState(false);
  const [riwayatError, setRiwayatError] = useState('');

  // Custom Alert / Confirm Modal
  const [confirmModal, setConfirmModal] = useState({
    visible: false,
    title: '',
    message: '',
    confirmText: 'YA, PROSES',
    confirmVariant: 'danger',
    onConfirm: null
  });

  const loadData = () => {
    setLoading(true);
    Promise.all([
      fetch('/api/produk?include_archived=true').then(r => r.json()),
      fetch('/api/kategori').then(r => r.json())
    ]).then(([p, k]) => {
      setProduk(Array.isArray(p) ? p : []);
      setKategori(Array.isArray(k) ? k : []);
      setLoading(false);
    });
  };

  useEffect(() => {
    let isMounted = true;
    Promise.all([
      fetch('/api/produk?include_archived=true').then(r => r.json()),
      fetch('/api/kategori').then(r => r.json())
    ]).then(([p, k]) => {
      if (isMounted) {
        setProduk(Array.isArray(p) ? p : []);
        setKategori(Array.isArray(k) ? k : []);
        setLoading(false);
      }
    });
    return () => { isMounted = false; };
  }, []);

  const openProductModal = (item = null) => {
    setEditItem(item);
    const hasVariants = Boolean(
      item?.has_variants === true ||
      (Array.isArray(item?.variants) && item.variants.length > 0)
    );
    setFormData(
      item 
        ? { 
            ...item, 
            harga_jual: item.harga_jual ?? '',
            harga_modal: item.harga_modal ?? '',
            stok: item.stok ?? 100,
            image_url: item.image_url || '',
            has_variants: hasVariants,
            harga_jual_kcl: item.variants?.find(v => v.id === 'v_kcl')?.harga_jual ?? item.harga_jual ?? '',
            harga_modal_kcl: item.variants?.find(v => v.id === 'v_kcl')?.harga_modal ?? item.harga_modal ?? '',
            harga_jual_bsr: item.variants?.find(v => v.id === 'v_bsr')?.harga_jual ?? item.harga_jual ?? '',
            harga_modal_bsr: item.variants?.find(v => v.id === 'v_bsr')?.harga_modal ?? item.harga_modal ?? ''
          } 
        : { 
            nama: '', 
            sku: '', 
            harga_jual: '', 
            harga_modal: '', 
            stok: 100, 
            kategori_id: kategori[0]?.id || '', 
            image_url: '',
            has_variants: false
          }
    );
    setModalVisible(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setProcessing(true);

    const num = (v) => parseInt(v, 10) || 0;
    const variantsPayload = formData.has_variants
      ? [
          { id: 'v_kcl', nama: 'Botol Kecil (250ml)', harga_jual: num(formData.harga_jual_kcl), harga_modal: num(formData.harga_modal_kcl) },
          { id: 'v_bsr', nama: 'Botol Besar (1 Liter)', harga_jual: num(formData.harga_jual_bsr), harga_modal: num(formData.harga_modal_bsr) }
        ]
      : [];

    const method = editItem ? 'PUT' : 'POST';
    const payload = { 
      ...formData, 
      // Produk bervarian: harga dasar mengikuti Botol Kecil
      harga_jual: formData.has_variants ? num(formData.harga_jual_kcl) : num(formData.harga_jual),
      harga_modal: formData.has_variants ? num(formData.harga_modal_kcl) : num(formData.harga_modal),
      stok: parseInt(formData.stok, 10) || 0,
      has_variants: Boolean(formData.has_variants),
      variants: variantsPayload
    };

    try {
      const res = await fetch('/api/produk', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan produk');
      
      setModalVisible(false);
      loadData();
    } catch (err) {
      alert(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const muatRiwayatStok = async (produkId) => {
    setRiwayatLoading(true);
    setRiwayatError('');
    try {
      const res = await fetch(`/api/stok?produk_id=${encodeURIComponent(produkId)}&limit=15`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat riwayat stok');
      setRiwayatStok(Array.isArray(data.riwayat) ? data.riwayat : []);
    } catch (err) {
      setRiwayatStok([]);
      setRiwayatError(err.message);
    } finally {
      setRiwayatLoading(false);
    }
  };

  const openStokModal = (item, tipe = 'masuk') => {
    setStokItem(item);
    setStokTipe(tipe);
    setStokNilai('');
    setStokAlasan(ALASAN_KOREKSI[0]);
    setStokCatatan('');
    setStokError('');
    setRiwayatStok([]);
    muatRiwayatStok(item.id);
  };

  const gantiTipeStok = (tipe) => {
    setStokTipe(tipe);
    setStokNilai('');
    setStokError('');
  };

  const handleSaveStok = async (e) => {
    e.preventDefault();
    if (!stokItem) return;
    const nilai = parseInt(stokNilai, 10);
    if (!Number.isInteger(nilai) || nilai < 0 || (stokTipe === 'masuk' && nilai === 0)) {
      setStokError(stokTipe === 'masuk' ? 'Isi jumlah barang masuk (minimal 1).' : 'Isi stok fisik sebenarnya (0 atau lebih).');
      return;
    }
    if (stokTipe === 'koreksi' && nilai === Number(stokItem.stok ?? 0)) {
      setStokError('Stok fisik sama dengan stok tercatat, tidak ada yang perlu dikoreksi.');
      return;
    }
    const catatan = stokCatatan.trim();
    const keterangan = stokTipe === 'koreksi'
      ? (stokAlasan === 'Lainnya' ? catatan : [stokAlasan, catatan].filter(Boolean).join(' — '))
      : catatan;
    if (stokTipe === 'koreksi' && !keterangan) {
      setStokError('Tuliskan alasan koreksi stok.');
      return;
    }

    setProcessing(true);
    setStokError('');
    try {
      const res = await fetch('/api/stok', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ produk_id: stokItem.id, tipe: stokTipe, nilai, keterangan })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan perubahan stok');
      const stokBaru = data.riwayat?.stok_sesudah ?? nilai;
      setProduk(prev => prev.map(p => (p.id === stokItem.id ? { ...p, stok: stokBaru } : p)));
      setStokItem(prev => (prev ? { ...prev, stok: stokBaru } : prev));
      setStokNilai('');
      setStokCatatan('');
      if (data.riwayat) setRiwayatStok(prev => [data.riwayat, ...prev]);
    } catch (err) {
      setStokError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setProcessing(true);

    try {
      const res = await fetch('/api/kategori', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nama: newCatName.trim() })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan kategori');

      setNewCatName('');
      loadData();
    } catch (err) {
      alert(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const requestDeleteCategory = (cat) => {
    setConfirmModal({
      visible: true,
      title: 'Hapus Kategori',
      message: `Apakah Anda yakin ingin menghapus kategori "${cat.nama}"? Produk yang terkait akan tetap tersimpan namun kehilangan relasi kategorinya.`,
      confirmText: 'Hapus Kategori',
      confirmVariant: 'danger',
      onConfirm: async () => {
        setProcessing(true);
        try {
          const res = await fetch(`/api/kategori?id=${cat.id}`, { method: 'DELETE' });
          if (!res.ok) throw new Error('Gagal menghapus kategori');
          loadData();
        } catch (err) {
          alert(err.message);
        } finally {
          setProcessing(false);
        }
      }
    });
  };

  const requestToggleArchive = (item) => {
    const isArchived = item.is_active === false;
    const actionText = isArchived ? 'mengaktifkan kembali' : 'mengarsipkan';
    setConfirmModal({
      visible: true,
      title: isArchived ? 'Buka Arsip Produk' : 'Arsipkan Produk',
      message: `Apakah Anda yakin ingin ${actionText} produk "${item.nama}"? ${!isArchived ? 'Produk yang diarsipkan tidak akan muncul di katalog kasir.' : 'Produk akan kembali aktif dan dapat dijual di kasir.'}`,
      confirmText: isArchived ? 'Buka Arsip' : 'Arsipkan Produk',
      confirmVariant: 'primary',
      onConfirm: () => executeToggleArchive(item)
    });
  };

  const executeToggleArchive = async (item) => {
    const isArchived = item.is_active === false;
    setLoading(true);
    try {
      const res = await fetch('/api/produk', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, is_active: isArchived ? true : false })
      });
      if (!res.ok) throw new Error('Gagal memperbarui status');
      loadData();
    } catch (err) {
      alert(err.message);
      setLoading(false);
    }
  };

  const requestDeleteProduct = (item) => {
    setConfirmModal({
      visible: true,
      title: 'Hapus Permanen Produk',
      message: `Apakah Anda yakin ingin menghapus produk "${item.nama}" secara permanen? Data yang telah dihapus tidak dapat dikembalikan.`,
      confirmText: 'Hapus Permanen',
      confirmVariant: 'danger',
      onConfirm: async () => {
        setProcessing(true);
        try {
          const res = await fetch(`/api/produk?id=${item.id}`, { method: 'DELETE' });
          if (!res.ok) throw new Error('Gagal menghapus produk');
          setModalVisible(false);
          loadData();
        } catch (err) {
          alert(err.message);
        } finally {
          setProcessing(false);
        }
      }
    });
  };

  // Map category id to name helper
  const categoryMap = kategori.reduce((acc, k) => {
    acc[k.id] = k.nama;
    return acc;
  }, {});

  // Filter products
  const filteredProducts = produk.filter(p => {
    const matchSearch = !searchQuery || 
      p.nama.toLowerCase().includes(searchQuery.toLowerCase()) || 
      (p.sku && p.sku.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchCat = selectedCategory === 'ALL' || p.kategori_id === selectedCategory;
    const matchArchived = showArchived ? p.is_active === false : p.is_active !== false;
    return matchSearch && matchCat && matchArchived;
  });

  const paginatedData = filteredProducts.slice(currentPage * ITEMS_PER_PAGE, (currentPage + 1) * ITEMS_PER_PAGE);
  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);

  return (
    <div className="admin-page-container">
      
      {/* Header Bar */}
      <div className="page-header">
        <div>
          <span className="page-kicker">Inventori</span>
          <h1 className="page-title">Katalog Produk</h1>
          <p className="page-subtitle">Kelola master produk, harga, persediaan stok, dan kategori</p>
        </div>
        <div className="page-actions">
          <button 
            type="button"
            className="btn-secondary" 
            onClick={() => setCategoryModalVisible(true)}
            style={{ padding: '0.55rem 0.95rem', fontSize: '0.8125rem' }}
          >
            <IconTag size={15} />
            <span>Kelola Kategori ({kategori.length})</span>
          </button>
          <button 
            type="button"
            className="btn-primary" 
            onClick={() => openProductModal()}
            style={{ padding: '0.55rem 1rem', fontSize: '0.8125rem' }}
          >
            <IconPlus size={15} />
            <span>Tambah Produk</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="card" style={{ marginBottom: '1.25rem', padding: '1rem' }}>
        <div className="responsive-filter-bar">
          
          <div style={{ flex: 2, minWidth: '180px' }}>
            <label style={{ display: 'block', fontSize: '0.6875rem', fontWeight: 600, marginBottom: '0.35rem', letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Pencarian</label>
            <div style={{ position: 'relative' }}>
              <input 
                type="text" 
                className="input-field" 
                placeholder="Cari nama produk atau kode SKU..." 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{ paddingLeft: '2.1rem', fontSize: '0.8125rem' }}
              />
              <div style={{ position: 'absolute', left: '0.65rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)', display: 'flex', pointerEvents: 'none' }}>
                <IconSearch size={14} />
              </div>
            </div>
          </div>

          <div style={{ flex: 1.2, minWidth: '160px' }}>
            <label style={{ display: 'block', fontSize: '0.6875rem', fontWeight: 600, marginBottom: '0.35rem', letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Kategori</label>
            <select 
              className="input-field"
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value)}
              style={{ fontSize: '0.8125rem' }}
            >
              <option value="ALL">Semua Kategori</option>
              {kategori.map(k => (
                <option key={k.id} value={k.id}>{k.nama}</option>
              ))}
            </select>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.5rem' }}>
            <button 
              type="button"
              className={showArchived ? 'btn-primary' : 'btn-secondary'}
              onClick={() => setShowArchived(!showArchived)}
              style={{ padding: '0.55rem 0.95rem', fontSize: '0.75rem', whiteSpace: 'nowrap' }}
            >
              <IconArchive size={13} />
              <span>{showArchived ? 'Tampilkan Aktif' : 'Lihat Arsip'}</span>
            </button>

            {(searchQuery || selectedCategory !== 'ALL' || showArchived) && (
              <button 
                type="button"
                className="btn-secondary" 
                onClick={() => { setSearchQuery(''); setSelectedCategory('ALL'); setShowArchived(false); }}
                style={{ padding: '0.55rem 0.85rem', fontSize: '0.75rem' }}
              >
                <IconRefresh size={13} />
                <span>Reset</span>
              </button>
            )}
          </div>

        </div>
      </div>

      {/* Table Section */}
      {loading ? (
        <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Memuat katalog produk...</div>
      ) : (
        <div className="table-responsive">
          <table style={{ width: '100%', minWidth: '700px', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.8125rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', backgroundColor: 'var(--surface-subtle)' }}>
                <th style={{ padding: '0.65rem 0.85rem', fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.6875rem', letterSpacing: '0.04em' }}>NAMA PRODUK</th>
                <th style={{ padding: '0.65rem 0.85rem', fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.6875rem', letterSpacing: '0.04em' }}>SKU</th>
                <th style={{ padding: '0.65rem 0.85rem', fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.6875rem', letterSpacing: '0.04em', textAlign: 'right' }}>HARGA JUAL</th>
                <th style={{ padding: '0.65rem 0.85rem', fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.6875rem', letterSpacing: '0.04em', textAlign: 'center' }}>STOK</th>
                <th style={{ padding: '0.65rem 0.85rem', fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.6875rem', letterSpacing: '0.04em', textAlign: 'center' }}>STATUS</th>
                <th style={{ padding: '0.65rem 0.85rem', fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.6875rem', letterSpacing: '0.04em', textAlign: 'right' }}>AKSI</th>
              </tr>
            </thead>
            <tbody>
              {paginatedData.map(item => {
                const isArchived = item.is_active === false;
                const catName = categoryMap[item.kategori_id];
                const hasPackaging = Boolean(item.has_variants === true || (Array.isArray(item.variants) && item.variants.length > 0));

                return (
                  <tr key={item.id} style={{ borderBottom: '1px solid var(--border-subtle)', opacity: isArchived ? 0.65 : 1, transition: 'background-color 0.15s ease' }}>
                    
                    {/* Nama & Kategori */}
                    <td style={{ padding: '0.75rem 0.85rem', verticalAlign: 'middle' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                        <div style={{ 
                          width: '36px', 
                          height: '36px', 
                          borderRadius: 'var(--radius-sm)', 
                          backgroundColor: 'var(--surface-subtle)', 
                          border: '1px solid var(--border-subtle)', 
                          overflow: 'hidden', 
                          display: 'flex', 
                          alignItems: 'center', 
                          justifyContent: 'center',
                          flexShrink: 0
                        }}>
                          {item.image_url ? (
                            // eslint-disable-next-line @next/next/no-img-element -- sumber gambar dinamis (URL bebas/data URL hasil upload & pratinjau PDF), tidak cocok untuk next/image
                            <img 
                              src={item.image_url} 
                              alt={item.nama} 
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              loading="lazy"
                              onError={(e) => { e.currentTarget.style.display = 'none'; }}
                            />
                          ) : (
                            <IconMilk size={16} style={{ color: 'var(--text-tertiary)' }} />
                          )}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                            <span>{item.nama}</span>
                            {hasPackaging && (
                              <span className="badge-chocolate" style={{ fontSize: '0.625rem', padding: '0.05rem 0.35rem', borderRadius: 'var(--radius-sm)', whiteSpace: 'nowrap', flexShrink: 0 }} title="Botol Kecil (BK) & Botol Besar (BB)">
                                BK & BB
                              </span>
                            )}
                          </div>
                          {catName && (
                            <span className="badge-neutral" style={{ fontSize: '0.65rem', marginTop: '0.15rem', padding: '0.05rem 0.4rem' }}>
                              {catName}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* SKU */}
                    <td style={{ padding: '0.75rem 0.85rem', verticalAlign: 'middle' }}>
                      <span className="font-mono" style={{ 
                        fontWeight: 600, 
                        fontSize: '0.75rem', 
                        backgroundColor: 'var(--surface-subtle)', 
                        padding: '0.2rem 0.45rem', 
                        borderRadius: 'var(--radius-sm)', 
                        border: '1px solid var(--border-subtle)',
                        color: 'var(--text-primary)'
                      }}>
                        {item.sku || '-'}
                      </span>
                    </td>

                    {/* Harga Jual */}
                    <td className="tabular" style={{ padding: '0.75rem 0.85rem', textAlign: 'right', verticalAlign: 'middle' }}>
                      {hasPackaging ? (
                        // Produk BK/BB: tampilkan harga jual tiap kemasan
                        <div style={{ display: 'inline-flex', flexDirection: 'column', gap: '0.2rem', alignItems: 'flex-end' }}>
                          {DAFTAR_KEMASAN.map(k => (
                            <div key={k.key} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }} title={k.label}>
                              <span className="badge-neutral" style={{ fontSize: '0.6rem', padding: '0.02rem 0.3rem', fontWeight: 700 }}>{k.kode}</span>
                              <span style={{ fontWeight: 700, color: 'var(--terracotta)', fontSize: '0.8125rem', whiteSpace: 'nowrap' }}>
                                Rp {hargaKemasan(item, k.key).harga_jual.toLocaleString('id-ID')}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div style={{ fontWeight: 700, color: 'var(--terracotta)', fontSize: '0.875rem', whiteSpace: 'nowrap' }}>
                          Rp {Number(item.harga_jual || 0).toLocaleString('id-ID')}
                        </div>
                      )}
                    </td>

                    {/* Stok */}
                    <td className="tabular" style={{ padding: '0.75rem 0.85rem', textAlign: 'center', verticalAlign: 'middle' }}>
                      <span style={{ 
                        fontWeight: 600,
                        color: (item.stok ?? 100) <= 10 ? 'var(--status-danger)' : 'var(--text-primary)'
                      }}>
                        {item.stok ?? 100}
                      </span>
                    </td>

                    {/* Status */}
                    <td style={{ padding: '0.75rem 0.85rem', textAlign: 'center', verticalAlign: 'middle' }}>
                      {isArchived ? (
                        <span className="badge-neutral" style={{ fontSize: '0.65rem' }}>Arsip</span>
                      ) : (
                        <span className="badge-success" style={{ fontSize: '0.65rem' }}>Aktif</span>
                      )}
                    </td>

                    {/* Aksi */}
                    <td style={{ padding: '0.75rem 0.85rem', textAlign: 'right', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                        <button 
                          type="button"
                          onClick={() => openStokModal(item)} 
                          className="btn-secondary"
                          style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
                          title="Barang Masuk / Koreksi Stok"
                        >
                          <IconPackage size={13} />
                          <span>Stok</span>
                        </button>
                        <button 
                          type="button"
                          onClick={() => openProductModal(item)} 
                          className="btn-secondary"
                          style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
                          title="Edit Produk"
                        >
                          <IconEdit size={13} />
                          <span>Edit</span>
                        </button>
                        <button 
                          type="button"
                          onClick={() => requestToggleArchive(item)} 
                          className="btn-secondary"
                          style={{ 
                            padding: '0.35rem 0.65rem', 
                            fontSize: '0.75rem',
                            color: isArchived ? 'var(--text-primary)' : 'var(--text-secondary)'
                          }}
                          title={isArchived ? 'Aktifkan Produk' : 'Arsipkan Produk'}
                        >
                          <IconArchive size={13} />
                          <span>{isArchived ? 'Buka' : 'Arsip'}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan="6" style={{ padding: '3rem 1rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                    Tidak ada produk ditemukan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {/* Pagination Controls */}
          {filteredProducts.length > ITEMS_PER_PAGE && (
            <div className="responsive-pagination" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
              <button 
                type="button"
                onClick={() => setCurrentPage(prev => Math.max(0, prev - 1))} 
                disabled={currentPage === 0}
                className="btn-secondary"
                style={{ padding: '0.45rem 0.85rem', fontSize: '0.8125rem' }}
              >
                &larr; Sebelumnya
              </button>
              <span className="tabular" style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--text-secondary)', textAlign: 'center' }}>
                Menampilkan {filteredProducts.length === 0 ? 0 : currentPage * ITEMS_PER_PAGE + 1} - {Math.min((currentPage + 1) * ITEMS_PER_PAGE, filteredProducts.length)} dari {filteredProducts.length} data &bull; Halaman {currentPage + 1} dari {totalPages}
              </span>
              <button 
                type="button"
                onClick={() => setCurrentPage(prev => Math.min(totalPages - 1, prev + 1))} 
                disabled={currentPage >= totalPages - 1}
                className="btn-secondary"
                style={{ padding: '0.45rem 0.85rem', fontSize: '0.8125rem' }}
              >
                Selanjutnya &rarr;
              </button>
            </div>
          )}
        </div>
      )}

      {/* Modal Tambah / Edit Produk */}
      {modalVisible && (
        <div className="modal-overlay" style={{ zIndex: 1100 }}>
          <div className="modal-content" style={{ maxWidth: '480px', width: '92%', padding: '1.5rem' }}>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.85rem' }}>
              <div>
                <h2 style={{ fontSize: '1.125rem', fontWeight: 700, margin: 0, letterSpacing: '-0.01em', color: 'var(--text-primary)' }}>
                  {editItem ? 'Edit Produk' : 'Tambah Produk Baru'}
                </h2>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0 0' }}>Lengkapi rincian informasi katalog produk</p>
              </div>
              <button 
                type="button"
                onClick={() => setModalVisible(false)}
                style={{ color: 'var(--text-secondary)', padding: '0.35rem', borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center' }}
                aria-label="Tutup modal"
              >
                <IconX size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              
              <div>
                <label style={{ display: 'block', fontSize: '0.6875rem', fontWeight: 600, marginBottom: '0.35rem', letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Nama Produk</label>
                <input required className="input-field" placeholder="Contoh: Susu Murni Original 1L" value={formData.nama || ''} onChange={e => setFormData({...formData, nama: e.target.value})} />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.6875rem', fontWeight: 600, marginBottom: '0.35rem', letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Kode SKU</label>
                <input required className="input-field font-mono" placeholder="Contoh: APM-SUSU-ORI" value={formData.sku || ''} onChange={e => setFormData({...formData, sku: e.target.value})} />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.6875rem', fontWeight: 600, marginBottom: '0.35rem', letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Kategori</label>
                <select required className="input-field" value={formData.kategori_id || ''} onChange={e => setFormData({...formData, kategori_id: e.target.value})}>
                  <option value="">Pilih Kategori...</option>
                  {kategori.map(k => <option key={k.id} value={k.id}>{k.nama}</option>)}
                </select>
              </div>

              {/* Opsi Pilihan Kemasan Botol Kecil & Botol Besar (Manual oleh Admin, Tanpa Setting Harga Terpisah) */}
              <div style={{ padding: '0.75rem', backgroundColor: 'var(--surface-subtle)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.78125rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(formData.has_variants)}
                    onChange={e => setFormData({ ...formData, has_variants: e.target.checked })}
                    style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                  />
                  <span>Punya Pilihan Kemasan BK (Botol Kecil 250ml) & BB (Botol Besar 1L)</span>
                </label>
                {formData.has_variants && (
                  <p style={{ margin: '0.35rem 0 0 1.5rem', fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                    Kartu kasir akan menampilkan harga BK & BB, dan kasir memilih kemasannya saat menjual. Isi harga jual & modal untuk tiap kemasan di bawah.
                  </p>
                )}
              </div>

              {formData.has_variants ? (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.6875rem', fontWeight: 600, marginBottom: '0.35rem', letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Harga Jual BK (Rp)</label>
                  <input required type="number" className="input-field tabular" value={formData.harga_jual_kcl ?? ''} onChange={e => setFormData({...formData, harga_jual_kcl: e.target.value})} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.6875rem', fontWeight: 600, marginBottom: '0.35rem', letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Modal BK (Rp)</label>
                  <input type="number" className="input-field tabular" value={formData.harga_modal_kcl ?? ''} onChange={e => setFormData({...formData, harga_modal_kcl: e.target.value})} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.6875rem', fontWeight: 600, marginBottom: '0.35rem', letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Harga Jual BB (Rp)</label>
                  <input required type="number" className="input-field tabular" value={formData.harga_jual_bsr ?? ''} onChange={e => setFormData({...formData, harga_jual_bsr: e.target.value})} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.6875rem', fontWeight: 600, marginBottom: '0.35rem', letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Modal BB (Rp)</label>
                  <input type="number" className="input-field tabular" value={formData.harga_modal_bsr ?? ''} onChange={e => setFormData({...formData, harga_modal_bsr: e.target.value})} />
                </div>
              </div>
              ) : (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.6875rem', fontWeight: 600, marginBottom: '0.35rem', letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Harga Jual (Rp)</label>
                  <input required type="number" className="input-field tabular" placeholder="15000" value={formData.harga_jual || ''} onChange={e => setFormData({...formData, harga_jual: e.target.value})} />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.6875rem', fontWeight: 600, marginBottom: '0.35rem', letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Harga Modal (Rp)</label>
                  <input type="number" className="input-field tabular" placeholder="10000" value={formData.harga_modal || ''} onChange={e => setFormData({...formData, harga_modal: e.target.value})} />
                </div>
              </div>
              )}

              {editItem ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', padding: '0.65rem 0.75rem', backgroundColor: 'var(--surface-subtle)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
                  <div>
                    <div style={{ fontSize: '0.6875rem', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Stok Persediaan</div>
                    <div className="tabular" style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--text-primary)' }}>{editItem.stok ?? 0}</div>
                    <div style={{ fontSize: '0.6875rem', color: 'var(--text-tertiary)' }}>Ubah lewat Barang Masuk / Koreksi agar tercatat di riwayat</div>
                  </div>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ padding: '0.45rem 0.75rem', fontSize: '0.75rem', whiteSpace: 'nowrap' }}
                    onClick={() => { setModalVisible(false); openStokModal(editItem); }}
                  >
                    <IconPackage size={13} />
                    <span>Kelola Stok</span>
                  </button>
                </div>
              ) : (
              <div>
                <label style={{ display: 'block', fontSize: '0.6875rem', fontWeight: 600, marginBottom: '0.35rem', letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Stok Awal</label>
                <input required min="0" type="number" className="input-field tabular" placeholder="100" value={formData.stok ?? ''} onChange={e => setFormData({...formData, stok: e.target.value})} />
                <p style={{ margin: '0.3rem 0 0', fontSize: '0.6875rem', color: 'var(--text-tertiary)' }}>Tercatat sebagai stok awal di riwayat stok.</p>
              </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '0.6875rem', fontWeight: 600, marginBottom: '0.35rem', letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Foto Produk (Khusus Admin)</label>
                {formData.image_url ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem', backgroundColor: 'var(--surface-subtle)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- sumber gambar dinamis (URL bebas/data URL hasil upload & pratinjau PDF), tidak cocok untuk next/image */}
                    <img 
                      src={formData.image_url} 
                      alt="Preview Foto" 
                      style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}
                      onError={(e) => { e.currentTarget.style.display = 'none'; }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        Foto Terpasang
                      </div>
                      <button 
                        type="button" 
                        onClick={() => setFormData({ ...formData, image_url: '' })}
                        style={{ fontSize: '0.6875rem', color: 'var(--status-danger)', fontWeight: 600, marginTop: '0.15rem', cursor: 'pointer' }}
                      >
                        Hapus / Ganti Foto
                      </button>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                    <input 
                      type="text" 
                      className="input-field" 
                      placeholder="Tempel tautan URL gambar (https://...)..." 
                      value={formData.image_url || ''} 
                      onChange={e => setFormData({ ...formData, image_url: e.target.value })} 
                    />
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <label className="btn-secondary" style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem', cursor: 'pointer' }}>
                        <IconImage size={13} />
                        <span>Pilih File Gambar</span>
                        <input 
                          type="file" 
                          accept="image/*" 
                          style={{ display: 'none' }} 
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              if (file.size > 2 * 1024 * 1024) {
                                alert('Ukuran foto maksimal 2MB.');
                                return;
                              }
                              const reader = new FileReader();
                              reader.onload = (event) => {
                                setFormData({ ...formData, image_url: event.target.result });
                              };
                              reader.readAsDataURL(file);
                            }
                          }} 
                        />
                      </label>
                      <span style={{ fontSize: '0.6875rem', color: 'var(--text-tertiary)' }}>Maks. 2MB atau gunakan URL</span>
                    </div>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.75rem', alignItems: 'center' }}>
                {editItem && (
                  <button 
                    type="button" 
                    className="btn-danger"
                    style={{ padding: '0.65rem 0.85rem' }}
                    onClick={() => requestDeleteProduct(editItem)}
                    disabled={processing}
                  >
                    <IconTrash size={14} />
                    <span>Hapus</span>
                  </button>
                )}
                <button type="button" className="btn-secondary" style={{ flex: 1, padding: '0.65rem' }} onClick={() => setModalVisible(false)} disabled={processing}>Batal</button>
                <button type="submit" className="btn-primary" style={{ flex: 1.3, padding: '0.65rem' }} disabled={processing}>{processing ? 'Menyimpan...' : 'Simpan Produk'}</button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Modal Kelola Stok: Barang Masuk / Koreksi Stok + Riwayat */}
      {stokItem && (() => {
        const stokSekarang = Number(stokItem.stok ?? 0);
        const nilai = parseInt(stokNilai, 10);
        const nilaiValid = Number.isInteger(nilai) && nilai >= 0;
        const stokSetelah = !nilaiValid ? null : (stokTipe === 'masuk' ? stokSekarang + nilai : nilai);
        const selisih = stokSetelah === null ? null : stokSetelah - stokSekarang;
        const labelGaya = { display: 'block', fontSize: '0.6875rem', fontWeight: 600, marginBottom: '0.35rem', letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-secondary)' };
        const labelTipe = { awal: 'Stok Awal', masuk: 'Barang Masuk', koreksi: 'Koreksi' };
        const badgeTipe = { awal: 'badge-neutral', masuk: 'badge-success', koreksi: 'badge-warning' };
        const formatWaktu = (iso) => new Date(iso).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
        return (
        <div className="modal-overlay" style={{ zIndex: 1100 }}>
          <div className="modal-content" style={{ maxWidth: '520px', width: '92%', padding: '1.5rem', maxHeight: '92vh', overflowY: 'auto' }}>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.85rem', gap: '0.75rem' }}>
              <div style={{ minWidth: 0 }}>
                <h2 style={{ fontSize: '1.125rem', fontWeight: 700, margin: 0, letterSpacing: '-0.01em', color: 'var(--text-primary)' }}>Kelola Stok</h2>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0 0' }}>{stokItem?.nama || '-'}{stokItem?.sku ? ` · ${stokItem.sku}` : ''}</p>
              </div>
              <button
                type="button"
                onClick={() => setStokItem(null)}
                style={{ color: 'var(--text-secondary)', padding: '0.35rem', borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center' }}
                aria-label="Tutup modal"
              >
                <IconX size={18} />
              </button>
            </div>

            {/* Stok saat ini */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 0.9rem', backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', borderRadius: 'var(--radius-md)', marginBottom: '1rem' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Stok tercatat saat ini</span>
              <span className="tabular" style={{ fontSize: '1.375rem', fontWeight: 700, color: stokSekarang <= 10 ? 'var(--status-danger)' : 'var(--text-primary)' }}>{stokSekarang}</span>
            </div>

            {/* Pilihan jenis perubahan */}
            <div role="tablist" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem', padding: '0.25rem', backgroundColor: 'var(--surface-subtle)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', marginBottom: '1rem' }}>
              {[
                { id: 'masuk', judul: 'Barang Masuk', sub: 'Tambah stok dari kiriman / produksi' },
                { id: 'koreksi', judul: 'Koreksi Stok', sub: 'Samakan dengan hitungan fisik' }
              ].map(opsi => {
                const aktif = stokTipe === opsi.id;
                return (
                  <button
                    key={opsi.id}
                    type="button"
                    role="tab"
                    aria-selected={aktif}
                    onClick={() => gantiTipeStok(opsi.id)}
                    style={{
                      padding: '0.55rem 0.6rem',
                      borderRadius: 'var(--radius-sm)',
                      textAlign: 'left',
                      backgroundColor: aktif ? 'var(--surface-panel-strong, #fff)' : 'transparent',
                      border: aktif ? '1px solid var(--accent-border)' : '1px solid transparent',
                      boxShadow: aktif ? 'var(--shadow-sm)' : 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: aktif ? 'var(--accent-primary)' : 'var(--text-primary)' }}>{opsi.judul}</div>
                    <div style={{ fontSize: '0.6875rem', color: 'var(--text-secondary)', marginTop: '0.1rem' }}>{opsi.sub}</div>
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleSaveStok} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {stokTipe === 'masuk' ? (
                <>
                  <div>
                    <label style={labelGaya}>Jumlah Barang Masuk</label>
                    <input autoFocus required min="1" type="number" inputMode="numeric" className="input-field tabular" placeholder="Contoh: 24" value={stokNilai} onChange={e => setStokNilai(e.target.value)} />
                  </div>
                  <div>
                    <label style={labelGaya}>Keterangan (Opsional)</label>
                    <input className="input-field" maxLength={200} placeholder="Contoh: Kiriman peternakan mitra, nota #123" value={stokCatatan} onChange={e => setStokCatatan(e.target.value)} />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label style={labelGaya}>Stok Fisik Sebenarnya</label>
                    <input autoFocus required min="0" type="number" inputMode="numeric" className="input-field tabular" placeholder="Hasil hitung di rak / gudang" value={stokNilai} onChange={e => setStokNilai(e.target.value)} />
                  </div>
                  <div>
                    <label style={labelGaya}>Alasan Koreksi</label>
                    <select className="input-field" value={stokAlasan} onChange={e => setStokAlasan(e.target.value)}>
                      {ALASAN_KOREKSI.map(a => <option key={a} value={a}>{a}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={labelGaya}>{stokAlasan === 'Lainnya' ? 'Tuliskan Alasan' : 'Catatan (Opsional)'}</label>
                    <input required={stokAlasan === 'Lainnya'} className="input-field" maxLength={200} placeholder="Contoh: 2 botol bocor saat pengiriman" value={stokCatatan} onChange={e => setStokCatatan(e.target.value)} />
                  </div>
                </>
              )}

              {/* Pratinjau hasil */}
              {stokSetelah !== null && stokNilai !== '' && (
                <div className="tabular" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', padding: '0.6rem 0.8rem', backgroundColor: 'var(--surface-subtle)', border: '1px dashed var(--border-default, var(--border-subtle))', borderRadius: 'var(--radius-md)', fontSize: '0.8125rem' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>
                    {stokSekarang} → <strong style={{ color: 'var(--text-primary)' }}>{stokSetelah}</strong>
                  </span>
                  <span style={{ fontWeight: 700, color: selisih > 0 ? 'var(--status-success)' : selisih < 0 ? 'var(--status-danger)' : 'var(--text-tertiary)' }}>
                    {selisih > 0 ? `+${selisih}` : selisih}
                  </span>
                </div>
              )}

              {stokError && (
                <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'flex-start', padding: '0.55rem 0.7rem', backgroundColor: 'var(--status-danger-bg)', border: '1px solid var(--status-danger-border)', borderRadius: 'var(--radius-md)', color: 'var(--status-danger)', fontSize: '0.75rem', fontWeight: 600 }}>
                  <IconAlertCircle size={14} style={{ flexShrink: 0, marginTop: '0.05rem' }} />
                  <span>{stokError}</span>
                </div>
              )}

              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button type="button" className="btn-secondary" style={{ flex: 1, padding: '0.65rem' }} onClick={() => setStokItem(null)} disabled={processing}>Tutup</button>
                <button type="submit" className="btn-primary" style={{ flex: 1.4, padding: '0.65rem' }} disabled={processing}>
                  {processing ? 'Menyimpan...' : stokTipe === 'masuk' ? 'Simpan Barang Masuk' : 'Simpan Koreksi'}
                </button>
              </div>
            </form>

            {/* Riwayat stok produk */}
            <div style={{ marginTop: '1.25rem', borderTop: '1px solid var(--border-subtle)', paddingTop: '1rem' }}>
              <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.6875rem', fontWeight: 600, margin: '0 0 0.6rem', letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
                <IconClock size={13} />
                <span>Riwayat Stok Terakhir</span>
              </h3>
              {riwayatLoading ? (
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', margin: 0 }}>Memuat riwayat...</p>
              ) : riwayatError ? (
                <p style={{ fontSize: '0.75rem', color: 'var(--status-danger)', margin: 0 }}>{riwayatError}</p>
              ) : riwayatStok.length === 0 ? (
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-tertiary)', margin: 0 }}>Belum ada catatan perubahan stok untuk produk ini.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', maxHeight: '240px', overflowY: 'auto' }}>
                  {riwayatStok.map(r => (
                    <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', padding: '0.55rem 0.7rem', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--surface-subtle)' }}>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                          <span className={badgeTipe[r.tipe] || 'badge-neutral'} style={{ fontSize: '0.625rem' }}>{labelTipe[r.tipe] || r.tipe}</span>
                          <span style={{ fontSize: '0.6875rem', color: 'var(--text-tertiary)' }}>{formatWaktu(r.created_at)}{r.pj ? ` · ${r.pj}` : ''}</span>
                        </div>
                        {r.keterangan && (
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.2rem', overflowWrap: 'anywhere' }}>{r.keterangan}</div>
                        )}
                      </div>
                      <div className="tabular" style={{ textAlign: 'right', flexShrink: 0 }}>
                        <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: r.jumlah > 0 ? 'var(--status-success)' : r.jumlah < 0 ? 'var(--status-danger)' : 'var(--text-tertiary)' }}>
                          {r.jumlah > 0 ? `+${r.jumlah}` : r.jumlah}
                        </div>
                        <div style={{ fontSize: '0.6875rem', color: 'var(--text-tertiary)' }}>{r.stok_sebelum} → {r.stok_sesudah}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        );
      })()}

      {/* Modal Management Kategori */}
      {categoryModalVisible && (
        <div className="modal-overlay" style={{ zIndex: 1100 }}>
          <div className="modal-content" style={{ maxWidth: '480px', width: '92%', padding: '1.5rem' }}>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.85rem' }}>
              <div>
                <h2 style={{ fontSize: '1.125rem', fontWeight: 700, margin: 0, letterSpacing: '-0.01em', color: 'var(--text-primary)' }}>Kelola Kategori Produk</h2>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0 0' }}>Tambah kategori baru atau hapus yang tidak digunakan</p>
              </div>
              <button 
                type="button"
                onClick={() => setCategoryModalVisible(false)} 
                style={{ color: 'var(--text-secondary)', padding: '0.35rem', borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center' }}
                aria-label="Tutup modal"
              >
                <IconX size={18} />
              </button>
            </div>

            {/* Form Tambah Kategori */}
            <form onSubmit={handleSaveCategory} style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontSize: '0.6875rem', fontWeight: 600, marginBottom: '0.35rem', letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Tambah Kategori Baru</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input 
                  type="text" 
                  className="input-field" 
                  placeholder="Nama kategori baru..." 
                  value={newCatName}
                  onChange={e => setNewCatName(e.target.value)}
                  required
                />
                <button type="submit" className="btn-primary" style={{ padding: '0.55rem 1rem', whiteSpace: 'nowrap' }} disabled={processing}>
                  <IconPlus size={14} />
                  <span>Tambah</span>
                </button>
              </div>
            </form>

            {/* Daftar Kategori */}
            <h3 style={{ fontSize: '0.6875rem', fontWeight: 600, marginBottom: '0.5rem', letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Daftar Kategori ({kategori.length})</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', maxHeight: '220px', overflowY: 'auto' }}>
              {kategori.map(cat => (
                <div key={cat.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.55rem 0.85rem', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--surface-subtle)' }}>
                  <span style={{ fontWeight: 600, fontSize: '0.8125rem', color: 'var(--text-primary)' }}>{cat.nama}</span>
                  <button 
                    type="button" 
                    onClick={() => requestDeleteCategory(cat)}
                    className="btn-secondary"
                    style={{ padding: '0.25rem 0.5rem', fontSize: '0.72rem', color: 'var(--status-danger)', borderColor: 'var(--border-subtle)' }}
                    title="Hapus Kategori"
                  >
                    <IconTrash size={12} />
                    <span>Hapus</span>
                  </button>
                </div>
              ))}
              {kategori.length === 0 && (
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.8125rem', textAlign: 'center', padding: '1rem' }}>Belum ada kategori.</p>
              )}
            </div>

            <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="btn-secondary" onClick={() => setCategoryModalVisible(false)} style={{ padding: '0.55rem 1.25rem' }}>
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Theme Confirmation Alert Modal */}
      {confirmModal.visible && (
        <div className="modal-overlay" style={{ zIndex: 1200 }}>
          <div className="modal-content" style={{ maxWidth: '420px', width: '92%', textAlign: 'center', padding: '1.5rem' }}>
            <div style={{ 
              width: '44px', 
              height: '44px', 
              borderRadius: '50%', 
              backgroundColor: confirmModal.confirmVariant === 'danger' ? 'var(--status-danger-bg)' : 'var(--accent-subtle)', 
              border: `1px solid ${confirmModal.confirmVariant === 'danger' ? 'var(--status-danger-border)' : 'var(--accent-border)'}`, 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center', 
              margin: '0 auto 1rem', 
              color: confirmModal.confirmVariant === 'danger' ? 'var(--status-danger)' : 'var(--accent-primary)' 
            }}>
              <IconAlertCircle size={24} />
            </div>

            <h3 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--text-primary)' }}>{confirmModal.title}</h3>
            
            <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '1.5rem' }}>
              {confirmModal.message}
            </p>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button 
                type="button" 
                className="btn-secondary" 
                style={{ flex: 1, padding: '0.65rem' }}
                onClick={() => setConfirmModal({ ...confirmModal, visible: false })}
                disabled={processing}
              >
                Batal
              </button>
              <button 
                type="button" 
                className={confirmModal.confirmVariant === 'danger' ? 'btn-danger' : 'btn-primary'}
                style={{ flex: 1, padding: '0.65rem' }}
                onClick={async () => {
                  if (confirmModal.onConfirm) await confirmModal.onConfirm();
                  setConfirmModal({ ...confirmModal, visible: false });
                }}
                disabled={processing}
              >
                {confirmModal.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
