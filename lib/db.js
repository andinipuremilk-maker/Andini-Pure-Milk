// Singleton mock database seeded with rich products, sellers, transactions, and expenses
const globalAny = global;

function generateDatabaseFromExcel() {
  const users = [
    { id: 'u1', nama: 'Admin Utama Andini', username: 'admin', password: 'admin', role: 'admin', shift: 'Pagi & Malam', tanggal_masuk: '2025-01-10', is_active: true },
    { id: 'u2', nama: 'Bu Andini (Owner)', username: 'andini_owner', password: 'password', role: 'admin', shift: 'Full Control', tanggal_masuk: '2025-01-01', is_active: true },
    { id: 'u3', nama: 'Kasir Outlet Andini', username: 'kasir', password: 'kasir', role: 'kasir', shift: 'Shift 1 (08:00 - 16:00)', tanggal_masuk: '2025-02-01', is_active: true },
    { id: 'u4', nama: 'Siti Rahma', username: 'siti_kasir', password: 'password', role: 'kasir', shift: 'Shift 2 (15:00 - 22:00)', tanggal_masuk: '2025-03-15', is_active: true },
    { id: 'u5', nama: 'Rina Anggraini', username: 'rina_kasir', password: 'password', role: 'kasir', shift: 'Shift 1 (08:00 - 16:00)', tanggal_masuk: '2025-04-01', is_active: true },
    { id: 'u6', nama: 'Dimas Setiawan', username: 'dimas_kasir', password: 'password', role: 'kasir', shift: 'Shift 2 (15:00 - 22:00)', tanggal_masuk: '2025-05-10', is_active: true },
    { id: 'u7', nama: 'Putri Lestari', username: 'putri_kasir', password: 'password', role: 'kasir', shift: 'Shift Weekend', tanggal_masuk: '2025-06-01', is_active: true },
    { id: 'u8', nama: 'Eko Prasetyo', username: 'eko_barista', password: 'password', role: 'barista', shift: 'Shift 1 (08:00 - 16:00)', tanggal_masuk: '2025-02-10', is_active: true },
    { id: 'u9', nama: 'Bayu Pratama', username: 'bayu_barista', password: 'password', role: 'barista', shift: 'Shift 2 (15:00 - 22:00)', tanggal_masuk: '2025-03-20', is_active: true },
    { id: 'u10', nama: 'Rizky Ramadhan', username: 'rizky_barista', password: 'password', role: 'barista', shift: 'Shift 1 (08:00 - 16:00)', tanggal_masuk: '2025-05-01', is_active: true },
    { id: 'u11', nama: 'Angga Wijaya', username: 'angga_barista', password: 'password', role: 'barista', shift: 'Shift 2 (15:00 - 22:00)', tanggal_masuk: '2025-06-15', is_active: true },
    { id: 'u12', nama: 'Nafis Abdullah', username: 'nafis_ops', password: 'password', role: 'staff', shift: 'Full Time', tanggal_masuk: '2025-01-20', is_active: true },
    { id: 'u13', nama: 'Hendra Saputra', username: 'hendra_ops', password: 'password', role: 'staff', shift: 'Full Time', tanggal_masuk: '2025-04-12', is_active: true },
    { id: 'u14', nama: 'Farhan Maulana', username: 'farhan_driver', password: 'password', role: 'kurir', shift: 'On Call / Shift', tanggal_masuk: '2025-04-05', is_active: true },
    { id: 'u15', nama: 'Budi Santoso', username: 'budi_driver', password: 'password', role: 'kurir', shift: 'Shift Siang & Sore', tanggal_masuk: '2025-05-18', is_active: true }
  ];

  const kategoriProduk = [
    { id: 'k1', nama: 'Susu Murni & Olahan' },
    { id: 'k2', nama: 'Minuman Rempah (STMJ)' },
    { id: 'k3', nama: 'Boba & Es Segar' },
    { id: 'k4', nama: 'Pie & Pastry' },
    { id: 'k5', nama: 'Yogurt & Olahan Dairy' },
    { id: 'k6', nama: 'Kopi Susu Tradisional' },
    { id: 'k7', nama: 'Camilan & Roti Panggang' }
  ];

  // Harga Botol Kecil (250ml) = harga produk; Botol Besar (1 Liter) harga & modal terpisah (dapat diatur admin)
  const milkVariants = (jual, modal) => [
    { id: 'v_kcl', nama: 'Botol Kecil (250ml)', harga_jual: jual, harga_modal: modal },
    { id: 'v_bsr', nama: 'Botol Besar (1 Liter)', harga_jual: jual * 3, harga_modal: modal * 3 }
  ];

  const produk = [
    // Susu Murni & Olahan (Memiliki opsi kemasan Botol Kecil & Botol Besar di Kasir yang dapat diatur oleh Admin)
    { id: 'p1', kategori_id: 'k1', nama: 'Susu Murni Segar', sku: 'SM-ORG', harga_jual: 15000, harga_modal: 10000, stok: 120, image_url: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400&auto=format&fit=crop&q=80', is_active: true, has_variants: true, variants: milkVariants(15000, 10000) },
    { id: 'p2', kategori_id: 'k1', nama: 'Susu Murni Hangat', sku: 'SM-HGT', harga_jual: 10000, harga_modal: 6000, stok: 150, image_url: 'https://images.unsplash.com/photo-1541658016709-82535e94bc69?w=400&auto=format&fit=crop&q=80', is_active: true },
    { id: 'p3', kategori_id: 'k1', nama: 'Sticky Milk Special', sku: 'STK-MLK', harga_jual: 8000, harga_modal: 5500, stok: 100, image_url: 'https://images.unsplash.com/photo-1528750997573-59b89d56f4f7?w=400&auto=format&fit=crop&q=80', is_active: true },
    { id: 'p4', kategori_id: 'k1', nama: 'Susu Coklat', sku: 'SC-ORG', harga_jual: 18000, harga_modal: 12000, stok: 80, image_url: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=400&auto=format&fit=crop&q=80', is_active: true, has_variants: true, variants: milkVariants(18000, 12000) },
    { id: 'p5', kategori_id: 'k1', nama: 'Susu Melon Segar', sku: 'SS-MLN', harga_jual: 18000, harga_modal: 11000, stok: 110, image_url: 'https://images.unsplash.com/photo-1556881286-fc6915169721?w=400&auto=format&fit=crop&q=80', is_active: true, has_variants: true, variants: milkVariants(18000, 11000) },
    { id: 'p6', kategori_id: 'k1', nama: 'Susu Strawberry', sku: 'SS-STR', harga_jual: 18000, harga_modal: 11000, stok: 110, image_url: 'https://images.unsplash.com/photo-1553530666-ba11a7da3888?w=400&auto=format&fit=crop&q=80', is_active: true, has_variants: true, variants: milkVariants(18000, 11000) },
    { id: 'p7', kategori_id: 'k1', nama: 'Susu Kurma Segar', sku: 'SM-KRM', harga_jual: 18000, harga_modal: 12000, stok: 90, image_url: 'https://images.unsplash.com/photo-1587314168485-3236d6710814?w=400&auto=format&fit=crop&q=80', is_active: true, has_variants: true, variants: milkVariants(18000, 12000) },
    { id: 'p8', kategori_id: 'k1', nama: 'Susu Matcha Green Tea', sku: 'SM-MTC', harga_jual: 18000, harga_modal: 12000, stok: 85, image_url: 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?w=400&auto=format&fit=crop&q=80', is_active: true, has_variants: true, variants: milkVariants(18000, 12000) },

    // Minuman Rempah (STMJ)
    { id: 'p9', kategori_id: 'k2', nama: 'STMJ (Susu Telur Madu Jahe)', sku: 'STMJ-ORG', harga_jual: 15000, harga_modal: 10000, stok: 140, image_url: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=400&auto=format&fit=crop&q=80', is_active: true },
    { id: 'p10', kategori_id: 'k2', nama: 'STMJ Telur Bebek Liar', sku: 'STMJ-BBK', harga_jual: 18000, harga_modal: 11500, stok: 75, image_url: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=400&auto=format&fit=crop&q=80', is_active: true },
    { id: 'p11', kategori_id: 'k2', nama: 'SMJ (Susu Madu Jahe)', sku: 'SMJ-ORG', harga_jual: 12000, harga_modal: 7500, stok: 130, image_url: 'https://images.unsplash.com/photo-1517578239113-b03992dcdd25?w=400&auto=format&fit=crop&q=80', is_active: true },
    { id: 'p12', kategori_id: 'k2', nama: 'Jahe Merah Ori Hangat', sku: 'JHM-ORG', harga_jual: 10000, harga_modal: 6000, stok: 100, image_url: 'https://images.unsplash.com/photo-1541658016709-82535e94bc69?w=400&auto=format&fit=crop&q=80', is_active: true },
    { id: 'p13', kategori_id: 'k2', nama: 'Susu Jahe Hangat Cup', sku: 'SJH-CUP', harga_jual: 8000, harga_modal: 4500, stok: 120, image_url: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=400&auto=format&fit=crop&q=80', is_active: true },

    // Boba & Es Segar
    { id: 'p14', kategori_id: 'k3', nama: 'BK (Boba Ketan Hitam)', sku: 'BB-KTN', harga_jual: 8000, harga_modal: 4500, stok: 100, image_url: 'https://images.unsplash.com/photo-1558857563-b371033873b8?w=400&auto=format&fit=crop&q=80', is_active: true },
    { id: 'p15', kategori_id: 'k3', nama: 'BB (Boba Brown Sugar)', sku: 'BB-BSG', harga_jual: 10000, harga_modal: 5500, stok: 120, image_url: 'https://images.unsplash.com/photo-1558857563-b371033873b8?w=400&auto=format&fit=crop&q=80', is_active: true },
    { id: 'p16', kategori_id: 'k3', nama: 'Kiko (Es Lilin Susu)', sku: 'KKO-ORG', harga_jual: 2000, harga_modal: 500, stok: 400, image_url: 'https://images.unsplash.com/photo-1501443762994-82bd5dace89a?w=400&auto=format&fit=crop&q=80', is_active: true },
    { id: 'p17', kategori_id: 'k3', nama: 'Es Krim & Puding Susu', sku: 'EKM-PDG', harga_jual: 5000, harga_modal: 2500, stok: 100, image_url: 'https://images.unsplash.com/photo-1501443762994-82bd5dace89a?w=400&auto=format&fit=crop&q=80', is_active: true },
    { id: 'p18', kategori_id: 'k3', nama: 'Es Tea Susu Andini', sku: 'ETS-SSU', harga_jual: 5000, harga_modal: 3000, stok: 150, image_url: 'https://images.unsplash.com/photo-1556881286-fc6915169721?w=400&auto=format&fit=crop&q=80', is_active: true },
    { id: 'p19', kategori_id: 'k3', nama: 'Susu Regal Caramel', sku: 'SM-RGL', harga_jual: 15000, harga_modal: 8500, stok: 95, image_url: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=400&auto=format&fit=crop&q=80', is_active: true },

    // Pie & Pastry
    { id: 'p20', kategori_id: 'k4', nama: 'Pie Susu Original', sku: 'PIE-ORG', harga_jual: 5000, harga_modal: 3000, stok: 200, image_url: 'https://images.unsplash.com/photo-1519869325930-281384150729?w=400&auto=format&fit=crop&q=80', is_active: true },
    { id: 'p21', kategori_id: 'k4', nama: 'Pie Susu Coklat', sku: 'PIE-CKL', harga_jual: 5500, harga_modal: 3200, stok: 180, image_url: 'https://images.unsplash.com/photo-1519869325930-281384150729?w=400&auto=format&fit=crop&q=80', is_active: true },
    { id: 'p22', kategori_id: 'k4', nama: 'Pie Susu Box Isi 6', sku: 'PIE-BOX', harga_jual: 25000, harga_modal: 15000, stok: 60, image_url: 'https://images.unsplash.com/photo-1519869325930-281384150729?w=400&auto=format&fit=crop&q=80', is_active: true },
    { id: 'p23', kategori_id: 'k4', nama: 'Brownies Slice Susu', sku: 'BRN-SLC', harga_jual: 15000, harga_modal: 9000, stok: 60, image_url: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=400&auto=format&fit=crop&q=80', is_active: true },

    // Yogurt & Olahan Dairy
    { id: 'p24', kategori_id: 'k5', nama: 'Yoghurt Bottle 250ml', sku: 'YGH-250', harga_jual: 15000, harga_modal: 9000, stok: 80, image_url: 'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=400&auto=format&fit=crop&q=80', is_active: true },
    { id: 'p25', kategori_id: 'k5', nama: 'Yoghurt Plain 500ml', sku: 'YGH-500', harga_jual: 25000, harga_modal: 15000, stok: 50, image_url: 'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=400&auto=format&fit=crop&q=80', is_active: true },
    { id: 'p26', kategori_id: 'k5', nama: 'Keju Mozzarella 200g', sku: 'KJ-MOZ', harga_jual: 35000, harga_modal: 22000, stok: 45, image_url: 'https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=400&auto=format&fit=crop&q=80', is_active: true },

    // Kopi Susu Tradisional
    { id: 'p27', kategori_id: 'k6', nama: 'Kopi Susu Gula Aren', sku: 'KPS-AREN', harga_jual: 13000, harga_modal: 7000, stok: 120, image_url: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=400&auto=format&fit=crop&q=80', is_active: true },
    { id: 'p28', kategori_id: 'k6', nama: 'Kopi Susu Vanilla Cream', sku: 'KPS-VNL', harga_jual: 14000, harga_modal: 7500, stok: 90, image_url: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=400&auto=format&fit=crop&q=80', is_active: true },

    // Camilan & Roti Panggang
    { id: 'p29', kategori_id: 'k7', nama: 'Roti Bakar Coklat Keju', sku: 'RTB-CKJ', harga_jual: 15000, harga_modal: 8000, stok: 70, image_url: 'https://images.unsplash.com/photo-1484723091739-30a097e8f929?w=400&auto=format&fit=crop&q=80', is_active: true },
    { id: 'p30', kategori_id: 'k7', nama: 'Roti Bakar Srikaya Susu', sku: 'RTB-KYA', harga_jual: 12000, harga_modal: 6500, stok: 70, image_url: 'https://images.unsplash.com/photo-1484723091739-30a097e8f929?w=400&auto=format&fit=crop&q=80', is_active: true },
    { id: 'p31', kategori_id: 'k7', nama: 'Puding Karamel Susu', sku: 'PDG-KRM', harga_jual: 8000, harga_modal: 4000, stok: 80, image_url: 'https://images.unsplash.com/photo-1501443762994-82bd5dace89a?w=400&auto=format&fit=crop&q=80', is_active: true },
    { id: 'p32', kategori_id: 'k7', nama: 'Keripik Susu Krispi', sku: 'KPK-SSU', harga_jual: 12000, harga_modal: 7000, stok: 100, image_url: 'https://images.unsplash.com/photo-1501443762994-82bd5dace89a?w=400&auto=format&fit=crop&q=80', is_active: true }
  ];

  const sellers = [
    { id: 's1', nama: 'Umum / Retail', is_active: true, created_at: '2025-01-01T00:00:00.000Z' },
    { id: 's2', nama: 'NAFIS', is_active: true, created_at: '2025-01-02T00:00:00.000Z' },
    { id: 's3', nama: 'EKO', is_active: true, created_at: '2025-01-03T00:00:00.000Z' },
    { id: 's4', nama: 'SD LATENG', is_active: true, created_at: '2025-01-04T00:00:00.000Z' },
    { id: 's5', nama: 'SD AL KHARIYAH', is_active: true, created_at: '2025-01-05T00:00:00.000Z' },
    { id: 's6', nama: 'PAK GOFAR', is_active: true, created_at: '2025-01-06T00:00:00.000Z' },
    { id: 's7', nama: 'FARHAN', is_active: true, created_at: '2025-01-07T00:00:00.000Z' },
    { id: 's8', nama: 'AIRIN', is_active: true, created_at: '2025-01-08T00:00:00.000Z' },
    { id: 's9', nama: 'PAK TOTOK', is_active: true, created_at: '2025-01-09T00:00:00.000Z' },
    { id: 's10', nama: 'TIM ANDINI', is_active: true, created_at: '2025-01-10T00:00:00.000Z' },
    { id: 's11', nama: 'KANTIN RSUD', is_active: true, created_at: '2025-02-01T00:00:00.000Z' },
    { id: 's12', nama: 'SD PERTIWI', is_active: true, created_at: '2025-02-15T00:00:00.000Z' },
    { id: 's13', nama: 'WARUNG BU SRI', is_active: true, created_at: '2025-03-01T00:00:00.000Z' },
    { id: 's14', nama: 'TOKO ROTI KENCANA', is_active: true, created_at: '2025-03-10T00:00:00.000Z' },
    { id: 's15', nama: 'CAFE OMAH SUSU', is_active: true, created_at: '2025-03-25T00:00:00.000Z' },
    { id: 's16', nama: 'RESELLER GENTENG', is_active: true, created_at: '2025-04-01T00:00:00.000Z' },
    { id: 's17', nama: 'KOPERASI AL-IKHLAS', is_active: true, created_at: '2025-04-10T00:00:00.000Z' }
  ];

  const booths = [
    { id: 'b1', nama: 'Booth 1 - Gerai Utama (Pusat)', lokasi: 'Outlet Pusat Andini', penanggung_jawab: 'Admin Utama Andini', is_active: true, created_at: '2025-01-01T08:00:00.000Z' },
    { id: 'b2', nama: 'Booth 2 - Alun-Alun Kota', lokasi: 'Kawasan Kuliner Alun-Alun', penanggung_jawab: 'Eko Prasetyo', is_active: true, created_at: '2025-01-05T08:00:00.000Z' },
    { id: 'b3', nama: 'Booth 3 - Pantai Boom', lokasi: 'Area Wisata Pantai Boom', penanggung_jawab: 'Siti Rahma', is_active: true, created_at: '2025-01-10T08:00:00.000Z' },
    { id: 'b4', nama: 'Booth 4 - Kampus & Sekolah', lokasi: 'Jl. Pendidikan No. 45', penanggung_jawab: 'Rizky Ramadhan', is_active: true, created_at: '2025-01-15T08:00:00.000Z' },
    { id: 'b5', nama: 'Booth 5 - RTH Maron Genteng', lokasi: 'Taman Hijau Genteng', penanggung_jawab: 'Angga Wijaya', is_active: true, created_at: '2025-01-20T08:00:00.000Z' },
    { id: 'b6', nama: 'Booth Event / Bazar Keliling', lokasi: 'Mobile / Event Outdoor', penanggung_jawab: 'Farhan Maulana', is_active: true, created_at: '2025-02-01T08:00:00.000Z' }
  ];

  const transaksi = [];
  const detailTransaksi = [];
  const methods = ['tunai', 'qris', 'transfer'];
  let trxSeq = 1;

  // Generate historical data for last 35 days up to TODAY (daysAgo = 0)
  for (let daysAgo = 34; daysAgo >= 0; daysAgo--) {
    const baseDate = new Date();
    baseDate.setDate(baseDate.getDate() - daysAgo);

    // Hari ini ada 6-8 transaksi, hari-hari sebelumnya ada 4-8 transaksi
    const numTrx = daysAgo === 0 ? 8 : (Math.floor(Math.random() * 5) + 4);

    for (let j = 0; j < numTrx; j++) {
      const trxDate = new Date(baseDate);
      const hour = daysAgo === 0 ? Math.min(8 + j * 2, 19) : (8 + Math.floor(Math.random() * 13));
      const minute = (j * 17 + daysAgo * 11) % 60;
      trxDate.setHours(hour, minute, 0, 0);

      const trxId = `t${trxDate.getTime()}_${j}`;
      const dateStr = trxDate.toISOString().slice(0, 10).replace(/-/g, '');
      const no_transaksi = `TRX-${dateStr}-${String(trxSeq++).padStart(4, '0')}`;
      const method = methods[Math.floor(Math.random() * methods.length)];
      const randSeller = sellers[Math.floor(Math.random() * sellers.length)];
      let sellerName = typeof randSeller === 'string' ? randSeller : randSeller.nama;
      if (sellerName === 'Umum / Retail' || Math.random() < 0.3) {
        sellerName = booths[Math.floor(Math.random() * booths.length)].nama;
      }

      const numItems = Math.floor(Math.random() * 3) + 1;
      let totalSetor = 0;
      let totalModal = 0;

      for (let k = 0; k < numItems; k++) {
        const prod = produk[Math.floor(Math.random() * produk.length)];
        const qty = Math.floor(Math.random() * 3) + 1;
        const subtotalSetor = qty * prod.harga_jual;
        const subtotalModal = qty * (prod.harga_modal || Math.round(prod.harga_jual * 0.6));

        totalSetor += subtotalSetor;
        totalModal += subtotalModal;

        detailTransaksi.push({
          id: `dt_${trxId}_${k}`,
          transaksi_id: trxId,
          produk_id: prod.id,
          nama_produk: prod.nama,
          qty: qty,
          harga_satuan: prod.harga_jual,
          harga_modal: prod.harga_modal || Math.round(prod.harga_jual * 0.6),
          subtotal: subtotalSetor,
          subtotal_modal: subtotalModal,
          laba: subtotalSetor - subtotalModal
        });
      }

      const totalLaba = totalSetor - totalModal;

      const kasirPool = [
        { id: 'u3', nama: 'Kasir Outlet Andini' },
        { id: 'u4', nama: 'Siti Rahma' },
        { id: 'u5', nama: 'Rina Anggraini' },
        { id: 'u6', nama: 'Dimas Setiawan' },
        { id: 'u7', nama: 'Putri Lestari' }
      ];
      const assignedKasir = kasirPool[(trxSeq + j + daysAgo) % kasirPool.length];

      const isPending = daysAgo === 0 && (j === numTrx - 1 || j === numTrx - 2);
      const sampleKeterangan = isPending 
        ? (j === numTrx - 1 ? 'Pesanan Meja 4 - Tunggu Rekan' : 'Pelanggan Ambil Uang Tunai di Parkiran')
        : (daysAgo === 0 && j === 0 ? 'Pesanan Pembuka Pagi Gerai' : '');

      transaksi.push({
        id: trxId,
        user_id: assignedKasir.id,
        kasir: assignedKasir.nama,
        no_transaksi,
        seller: sellerName,
        tanggal: trxDate.toISOString(),
        subtotal: totalSetor,
        diskon: 0,
        diskon_tipe: 'nominal',
        diskon_nilai: 0,
        total: totalSetor,
        total_setor: totalSetor,
        total_modal: totalModal,
        total_laba: totalLaba,
        bayar: isPending ? 0 : totalSetor + (method === 'tunai' ? (Math.floor(Math.random() * 3) * 5000) : 0),
        kembalian: isPending ? 0 : (method === 'tunai' ? (Math.floor(Math.random() * 3) * 5000) : 0),
        metode_bayar: isPending ? 'tunai' : method,
        keterangan: sampleKeterangan,
        status: isPending ? 'pending' : 'selesai'
      });
    }
  }

  const pengeluaran = [];
  const dummyExpensesData = [
    { kategori: 'Bahan Baku & Perlengkapan', deskripsi: 'Pembelian Es Batu Kristal 10 Kantong', nominal: 35000, pj: 'Kasir Outlet Andini', metode: 'tunai' },
    { kategori: 'Bahan Baku & Perlengkapan', deskripsi: 'Restok Cup Plastik 22oz & Tutup Sealer', nominal: 145000, pj: 'Admin Utama Andini', metode: 'qris' },
    { kategori: 'Bahan Baku & Perlengkapan', deskripsi: 'Pembelian Jahe Merah & Temulawak Segar', nominal: 95000, pj: 'Nafis Abdullah', metode: 'tunai' },
    { kategori: 'Bahan Baku & Perlengkapan', deskripsi: 'Restok Susu Murni dari Peternakan Mitra', nominal: 450000, pj: 'Admin Utama Andini', metode: 'transfer' },
    { kategori: 'Bahan Baku & Perlengkapan', deskripsi: 'Pembelian Gula Aren Murni 10 Kg', nominal: 180000, pj: 'Eko Prasetyo', metode: 'transfer' },
    { kategori: 'Bahan Baku & Perlengkapan', deskripsi: 'Bahan Boba Brown Sugar & Jelly Cincau', nominal: 85000, pj: 'Kasir Outlet Andini', metode: 'tunai' },
    { kategori: 'Bahan Baku & Perlengkapan', deskripsi: 'Pembelian Sedotan Steril & Kantong Kresek', nominal: 40000, pj: 'Siti Rahma', metode: 'tunai' },
    { kategori: 'Operasional', deskripsi: 'Pembayaran Tagihan Listrik PLN Outlet', nominal: 220000, pj: 'Admin Utama Andini', metode: 'transfer' },
    { kategori: 'Operasional', deskripsi: 'Iuran Kebersihan Lingkungan & Sampah', nominal: 35000, pj: 'Siti Rahma', metode: 'tunai' },
    { kategori: 'Operasional', deskripsi: 'Langganan WiFi & Internet Kasir Gerai', nominal: 150000, pj: 'Admin Utama Andini', metode: 'transfer' },
    { kategori: 'Operasional', deskripsi: 'Refill Tabung Gas LPG 3Kg untuk Rebus Susu', nominal: 44000, pj: 'Nafis Abdullah', metode: 'tunai' },
    { kategori: 'Operasional', deskripsi: 'Servis Ringan Mesin Sealer Cup Cup', nominal: 75000, pj: 'Kasir Outlet Andini', metode: 'tunai' },
    { kategori: 'Transport & Logistik', deskripsi: 'Bensin Operasional Motor Kurir Delivery', nominal: 50000, pj: 'Farhan Maulana', metode: 'tunai' },
    { kategori: 'Transport & Logistik', deskripsi: 'Ongkir Paket Pengiriman Pie Susu Luar Kota', nominal: 35000, pj: 'Budi Santoso', metode: 'tunai' },
    { kategori: 'Gaji & Bonus', deskripsi: 'Insentif Lembur Penjualan Ramai Weekend', nominal: 150000, pj: 'Admin Utama Andini', metode: 'transfer' },
    { kategori: 'Lain-lain', deskripsi: 'Pembelian Air Galon Mineral untuk Gerai', nominal: 22000, pj: 'Kasir Outlet Andini', metode: 'tunai' },
    { kategori: 'Lain-lain', deskripsi: 'Pembelian Kertas Struk Thermal & Lakban', nominal: 55000, pj: 'Siti Rahma', metode: 'qris' }
  ];

  // Generate 35 expenses for today and past 30 days
  let expSeq = 101;
  for (let i = 0; i < 35; i++) {
    const dExp = new Date();
    const daysAgo = i < 4 ? 0 : Math.floor((i / 35) * 30);
    dExp.setDate(dExp.getDate() - daysAgo);
    dExp.setHours(8 + (i % 10), (i * 17) % 60, 0, 0);

    const template = dummyExpensesData[i % dummyExpensesData.length];
    const expId = `exp_${dExp.getTime()}_${i}`;
    const dateStr = dExp.toISOString().slice(0, 10).replace(/-/g, '');
    const no_transaksi = `EXP-${dateStr}-${String(expSeq++).padStart(3, '0')}`;

    pengeluaran.push({
      id: expId,
      no_transaksi,
      tanggal: dExp.toISOString(),
      kategori: template.kategori,
      deskripsi: template.deskripsi,
      nominal: template.nominal + ((i % 4) * 5000),
      metode_bayar: template.metode,
      pj: template.pj
    });
  }

  const diskon = [
    { id: 'd1', nama: 'Promo Karyawan & Mitra (15%)', tipe: 'persen', nilai: 15, keterangan: 'Khusus staf, tim internal, dan mitra Andini', is_active: true, created_at: '2025-01-01T00:00:00.000Z' },
    { id: 'd2', nama: 'Diskon Member Setia (10%)', tipe: 'persen', nilai: 10, keterangan: 'Pelanggan pemegang kartu member Andini', is_active: true, created_at: '2025-01-05T00:00:00.000Z' },
    { id: 'd3', nama: 'Voucher Jumat Berkah (Rp 5.000)', tipe: 'nominal', nilai: 5000, keterangan: 'Potongan Rp 5.000 untuk pembelian hari Jumat', is_active: true, created_at: '2025-01-10T00:00:00.000Z' },
    { id: 'd4', nama: 'Promo Pelajar / Mahasiswa (Rp 3.000)', tipe: 'nominal', nilai: 3000, keterangan: 'Tunjukkan kartu pelajar atau KTM', is_active: true, created_at: '2025-01-15T00:00:00.000Z' }
  ];

  // riwayatStok: catatan stok awal / barang masuk / koreksi (lihat lib/stok.js)
  return { users, kategoriProduk, produk, transaksi, detailTransaksi, sellers, pengeluaran, booths, diskon, riwayatStok: [] };
}

// Re-generate hanya jika kosong/usang. Jangan bergantung pada adanya transaksi pending:
// bila tidak ada, setiap reload modul akan menghapus transaksi baru dari kasir.
if (!globalAny.mockDb || !globalAny.mockDb.transaksi?.[0]?.kasir || !globalAny.mockDb.pengeluaran || globalAny.mockDb.pengeluaran.length < 20 || !globalAny.mockDb.users || globalAny.mockDb.users.length < 10 ) {
  globalAny.mockDb = generateDatabaseFromExcel();
}

// Ensure diskon collection exists
if (globalAny.mockDb && (!globalAny.mockDb.diskon || globalAny.mockDb.diskon.length === 0)) {
  globalAny.mockDb.diskon = [
    { id: 'd1', nama: 'Promo Karyawan & Mitra (15%)', tipe: 'persen', nilai: 15, keterangan: 'Khusus staf, tim internal, dan mitra Andini', is_active: true, created_at: '2025-01-01T00:00:00.000Z' },
    { id: 'd2', nama: 'Diskon Member Setia (10%)', tipe: 'persen', nilai: 10, keterangan: 'Pelanggan pemegang kartu member Andini', is_active: true, created_at: '2025-01-05T00:00:00.000Z' },
    { id: 'd3', nama: 'Voucher Jumat Berkah (Rp 5.000)', tipe: 'nominal', nilai: 5000, keterangan: 'Potongan Rp 5.000 untuk pembelian hari Jumat', is_active: true, created_at: '2025-01-10T00:00:00.000Z' },
    { id: 'd4', nama: 'Promo Pelajar / Mahasiswa (Rp 3.000)', tipe: 'nominal', nilai: 3000, keterangan: 'Tunjukkan kartu pelajar atau KTM', is_active: true, created_at: '2025-01-15T00:00:00.000Z' }
  ];
}

// Ensure booths collection exists
if (globalAny.mockDb && !globalAny.mockDb.booths) {
  globalAny.mockDb.booths = [
    { id: 'b1', nama: 'Booth 1 - Gerai Utama (Pusat)', lokasi: 'Outlet Pusat Andini', penanggung_jawab: 'Admin Utama Andini', is_active: true, created_at: '2025-01-01T08:00:00.000Z' },
    { id: 'b2', nama: 'Booth 2 - Alun-Alun Kota', lokasi: 'Kawasan Kuliner Alun-Alun', penanggung_jawab: 'Eko Prasetyo', is_active: true, created_at: '2025-01-05T08:00:00.000Z' },
    { id: 'b3', nama: 'Booth 3 - Pantai Boom', lokasi: 'Area Wisata Pantai Boom', penanggung_jawab: 'Siti Rahma', is_active: true, created_at: '2025-01-10T08:00:00.000Z' },
    { id: 'b4', nama: 'Booth 4 - Kampus & Sekolah', lokasi: 'Jl. Pendidikan No. 45', penanggung_jawab: 'Rizky Ramadhan', is_active: true, created_at: '2025-01-15T08:00:00.000Z' },
    { id: 'b5', nama: 'Booth 5 - RTH Maron Genteng', lokasi: 'Taman Hijau Genteng', penanggung_jawab: 'Angga Wijaya', is_active: true, created_at: '2025-01-20T08:00:00.000Z' },
    { id: 'b6', nama: 'Booth Event / Bazar Keliling', lokasi: 'Mobile / Event Outdoor', penanggung_jawab: 'Farhan Maulana', is_active: true, created_at: '2025-02-01T08:00:00.000Z' }
  ];
}

// Ensure default passwords for admin and kasir match user request
if (globalAny.mockDb && globalAny.mockDb.users) {
  const adminUser = globalAny.mockDb.users.find(u => u.username === 'admin');
  if (adminUser) adminUser.password = 'admin';
  const kasirUser = globalAny.mockDb.users.find(u => u.username === 'kasir');
  if (kasirUser) kasirUser.password = 'kasir';
}

// Database lokal in-memory hanya untuk pengembangan/demo.
// Aktif HANYA bila USE_SUPABASE tidak di-set 'true' DAN NODE_ENV bukan 'production'.
// Di produksi, bila env USE_SUPABASE lupa diisi, database lokal tetap mati (fail closed)
// agar akun demo dengan password default tidak bisa dipakai untuk masuk.
// Saat USE_SUPABASE=true, database lokal juga DIMATIKAN agar transaksi tidak pernah
// tersimpan diam-diam di memori (yang akan hilang saat server restart).
export const isLocalDbEnabled =
  process.env.USE_SUPABASE !== 'true' && process.env.NODE_ENV !== 'production';

export const db = isLocalDbEnabled
  ? globalAny.mockDb
  : new Proxy({}, {
      get(_, prop) {
        if (prop === 'then' || typeof prop === 'symbol') return undefined;
        throw new Error('[Database] Supabase tidak dapat diakses dan database lokal dinonaktifkan (USE_SUPABASE=true). Data TIDAK disimpan.');
      },
      set() {
        throw new Error('[Database] Database lokal dinonaktifkan (USE_SUPABASE=true).');
      }
    });
