// =====================================================
// TOKO BANGUNAN DINI JAYA - GOOGLE APPS SCRIPT BACKEND
// Full REST API - v2.0 Complete
// =====================================================

function doGet(e) {
  return handleResponse(e, 'GET');
}

function doPost(e) {
  return handleResponse(e, 'POST');
}

function handleResponse(e, method) {
  const output = ContentService.createTextOutput();
  output.setMimeType(ContentService.MimeType.JSON);

  try {
    const action = e.parameter.action;

    // ========== READ (GET) ENDPOINTS ==========
    if (action === 'getProducts')    return output.setContent(JSON.stringify({ status: 'success', data: getProducts() }));
    if (action === 'getCustomers')   return output.setContent(JSON.stringify({ status: 'success', data: getCustomers() }));
    if (action === 'getTransactions') return output.setContent(JSON.stringify({ status: 'success', data: getTransactions() }));
    if (action === 'getTransactionDetails') return output.setContent(JSON.stringify({ status: 'success', data: getTransactionDetails(e.parameter.transaksiId) }));
    if (action === 'getPiutang')     return output.setContent(JSON.stringify({ status: 'success', data: getPiutang() }));
    if (action === 'getDeliveries')  return output.setContent(JSON.stringify({ status: 'success', data: getDeliveries() }));
    if (action === 'getUOMConversions') return output.setContent(JSON.stringify({ status: 'success', data: getUOMConversions() }));
    if (action === 'getDashboardStats') return output.setContent(JSON.stringify({ status: 'success', data: getDashboardStats() }));

    // ========== WRITE (POST) ENDPOINTS ==========
    if (method === 'POST') {
      const payload = JSON.parse(e.postData.contents);

      if (action === 'processTransaction')  return output.setContent(JSON.stringify({ status: 'success', data: processTransaction(payload) }));
      if (action === 'addProduct')           return output.setContent(JSON.stringify({ status: 'success', data: addProduct(payload) }));
      if (action === 'updateProduct')        return output.setContent(JSON.stringify({ status: 'success', data: updateProduct(payload) }));
      if (action === 'deleteProduct')        return output.setContent(JSON.stringify({ status: 'success', data: deleteProduct(payload) }));
      if (action === 'addCustomer')          return output.setContent(JSON.stringify({ status: 'success', data: addCustomer(payload) }));
      if (action === 'updateCustomer')       return output.setContent(JSON.stringify({ status: 'success', data: updateCustomer(payload) }));
      if (action === 'deleteCustomer')       return output.setContent(JSON.stringify({ status: 'success', data: deleteCustomer(payload) }));
      if (action === 'addPiutangPayment')    return output.setContent(JSON.stringify({ status: 'success', data: addPiutangPayment(payload) }));
      if (action === 'updateDeliveryStatus') {
        if (payload.Base64_Foto_Bukti) {
           payload.Link_Foto_Bukti = uploadImageToDrive(payload.Pengiriman_ID, payload.Base64_Foto_Bukti);
        }
        return output.setContent(JSON.stringify({ status: 'success', data: updateDeliveryStatus(payload) }));
      }
      if (action === 'addUOMConversion')     return output.setContent(JSON.stringify({ status: 'success', data: addUOMConversion(payload) }));
      if (action === 'deleteUOMConversion')  return output.setContent(JSON.stringify({ status: 'success', data: deleteUOMConversion(payload) }));
    }

    return output.setContent(JSON.stringify({ status: 'error', message: 'Action not found: ' + action }));

  } catch (error) {
    return output.setContent(JSON.stringify({ status: 'error', message: error.toString() }));
  }
}

// =====================================================
// UTILITY: Generic Sheet Reader
// =====================================================
function readSheet(sheetName) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) throw new Error(`Tab "${sheetName}" tidak ditemukan`);
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return [];
  const headers = data[0];
  const results = [];
  for (let i = 1; i < data.length; i++) {
    if (!data[i][0] || data[i][0] === '') continue; // Skip empty rows
    let obj = {};
    for (let j = 0; j < headers.length; j++) {
      let val = data[i][j];
      // Convert Date objects to ISO string
      if (val instanceof Date) val = val.toISOString();
      obj[headers[j]] = val;
    }
    results.push(obj);
  }
  return results;
}

// Utility: Find highest sequence number from column A
function findMaxSeq(sheetName, prefix, splitChar, seqIndex) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) return 0;
  const data = sheet.getDataRange().getValues();
  let maxSeq = 0;
  for (let i = 1; i < data.length; i++) {
    const id = data[i][0];
    if (id && typeof id === 'string' && id.startsWith(prefix)) {
      const parts = id.split(splitChar);
      if (parts.length >= seqIndex + 1) {
        const seq = parseInt(parts[seqIndex], 10);
        if (!isNaN(seq) && seq > maxSeq) maxSeq = seq;
      }
    }
  }
  return maxSeq;
}

// Utility: Generate date string YYMMDD
function dateStr() {
  const d = new Date();
  return d.getFullYear().toString().slice(-2)
    + (d.getMonth() + 1).toString().padStart(2, '0')
    + d.getDate().toString().padStart(2, '0');
}

// =====================================================
// PRODUCTS (Master_Barang)
// =====================================================
function getProducts() {
  return readSheet('Master_Barang');
}

function addProduct(payload) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Master_Barang');

  // Auto-generate SKU_ID
  let maxSeq = 0;
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    const id = data[i][0];
    if (id && typeof id === 'string' && id.startsWith('BRG-')) {
      const seq = parseInt(id.split('-')[1], 10);
      if (!isNaN(seq) && seq > maxSeq) maxSeq = seq;
    }
  }
  const newId = 'BRG-' + (maxSeq + 1).toString().padStart(3, '0');

  sheet.appendRow([
    newId,
    payload.Nama_Barang,
    payload.Kategori,
    payload.Base_UOM,
    payload.Harga_Beli_Dasar || 0,
    payload.Harga_Jual_Eceran || 0,
    payload.Harga_Jual_Grosir || 0,
    payload.Stok_Aktual_Base || 0,
    payload.Min_Stock_Alert || 0
  ]);

  return { SKU_ID: newId, message: 'Barang berhasil ditambahkan.' };
}

function updateProduct(payload) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Master_Barang');
  const data = sheet.getDataRange().getValues();
  const headers = data[0];

  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === payload.SKU_ID) {
      // Update each field
      const fields = ['Nama_Barang', 'Kategori', 'Base_UOM', 'Harga_Beli_Dasar', 'Harga_Jual_Eceran', 'Harga_Jual_Grosir', 'Stok_Aktual_Base', 'Min_Stock_Alert'];
      fields.forEach(field => {
        if (payload[field] !== undefined) {
          const colIdx = headers.indexOf(field);
          if (colIdx >= 0) sheet.getRange(i + 1, colIdx + 1).setValue(payload[field]);
        }
      });
      return { SKU_ID: payload.SKU_ID, message: 'Barang berhasil diperbarui.' };
    }
  }
  throw new Error('SKU_ID tidak ditemukan: ' + payload.SKU_ID);
}

function deleteProduct(payload) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Master_Barang');
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === payload.SKU_ID) {
      sheet.deleteRow(i + 1);
      return { message: 'Barang berhasil dihapus.' };
    }
  }
  throw new Error('SKU_ID tidak ditemukan.');
}

// =====================================================
// CUSTOMERS (Master_Pelanggan)
// =====================================================
function getCustomers() {
  return readSheet('Master_Pelanggan');
}

function addCustomer(payload) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Master_Pelanggan');

  let maxSeq = 0;
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    const id = data[i][0];
    if (id && typeof id === 'string' && id.startsWith('CUST-')) {
      const seq = parseInt(id.split('-')[1], 10);
      if (!isNaN(seq) && seq > maxSeq) maxSeq = seq;
    }
  }
  const newId = 'CUST-' + (maxSeq + 1).toString().padStart(3, '0');

  sheet.appendRow([
    newId,
    payload.Nama_Perusahaan,
    payload.Tipe_Pelanggan || 'B2C',
    payload.No_WhatsApp || '',
    payload.Alamat_Proyek || '',
    payload.Credit_Limit || 0
  ]);

  return { Pelanggan_ID: newId, message: 'Pelanggan berhasil ditambahkan.' };
}

function updateCustomer(payload) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Master_Pelanggan');
  const data = sheet.getDataRange().getValues();
  const headers = data[0];

  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === payload.Pelanggan_ID) {
      const fields = ['Nama_Perusahaan', 'Tipe_Pelanggan', 'No_WhatsApp', 'Alamat_Proyek', 'Credit_Limit'];
      fields.forEach(field => {
        if (payload[field] !== undefined) {
          const colIdx = headers.indexOf(field);
          if (colIdx >= 0) sheet.getRange(i + 1, colIdx + 1).setValue(payload[field]);
        }
      });
      return { Pelanggan_ID: payload.Pelanggan_ID, message: 'Pelanggan berhasil diperbarui.' };
    }
  }
  throw new Error('Pelanggan_ID tidak ditemukan.');
}

function deleteCustomer(payload) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Master_Pelanggan');
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === payload.Pelanggan_ID) {
      sheet.deleteRow(i + 1);
      return { message: 'Pelanggan berhasil dihapus.' };
    }
  }
  throw new Error('Pelanggan_ID tidak ditemukan.');
}

// =====================================================
// TRANSACTIONS
// =====================================================
function getTransactions() {
  return readSheet('Transaksi_Header');
}

function getTransactionDetails(transaksiId) {
  const all = readSheet('Transaksi_Detail');
  if (!transaksiId) return all;
  return all.filter(d => d.Transaksi_ID === transaksiId);
}

function processTransaction(payload) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const headerSheet = ss.getSheetByName('Transaksi_Header');
  const detailSheet = ss.getSheetByName('Transaksi_Detail');
  const barangSheet = ss.getSheetByName('Master_Barang');

  // --- 1. GENERATE TRANSAKSI_ID ---
  let currentInvSeq = 0;
  const todayPrefix = 'INV-' + dateStr();
  const headerData = headerSheet.getDataRange().getValues();
  for (let i = 1; i < headerData.length; i++) {
    const invId = headerData[i][0];
    if (invId && typeof invId === 'string' && invId.startsWith(todayPrefix)) {
      const parts = invId.split('-');
      if (parts.length === 3) {
        const seq = parseInt(parts[2], 10);
        if (!isNaN(seq) && seq > currentInvSeq) currentInvSeq = seq;
      }
    }
  }
  currentInvSeq++;
  const newTransaksiId = todayPrefix + '-' + currentInvSeq.toString().padStart(3, '0');

  // Simpan Header Transaksi
  headerSheet.appendRow([
    newTransaksiId,
    new Date(),
    payload.pelangganId || '',
    payload.kasirId || 'KASIR-01',
    payload.totalTagihan,
    payload.metodeBayar,
    payload.statusLunas,
    payload.statusKirim
  ]);

  // --- 2. GENERATE DETAIL_ID & SIMPAN ---
  let currentDetailSeq = 0;
  const detailData = detailSheet.getDataRange().getValues();
  for (let i = 1; i < detailData.length; i++) {
    const detId = detailData[i][0];
    if (detId && typeof detId === 'string' && detId.startsWith('DET-')) {
      const parts = detId.split('-');
      if (parts.length === 2) {
        const seq = parseInt(parts[1], 10);
        if (!isNaN(seq) && seq > currentDetailSeq) currentDetailSeq = seq;
      }
    }
  }

  const barangData = barangSheet.getDataRange().getValues();
  const barangHeaders = barangData[0];
  const skuIndex = barangHeaders.indexOf('SKU_ID');
  const stokIndex = barangHeaders.indexOf('Stok_Aktual_Base');

  payload.items.forEach(item => {
    currentDetailSeq++;
    const newDetailId = 'DET-' + currentDetailSeq.toString().padStart(3, '0');

    detailSheet.appendRow([
      newDetailId,
      newTransaksiId,
      item.skuId,
      item.uomTerjual,
      item.qtyTerjual,
      item.qtyPotongStok,
      item.hargaSatuan,
      item.subtotal
    ]);

    // Potong Stok di Master_Barang
    for (let i = 1; i < barangData.length; i++) {
      if (barangData[i][skuIndex] === item.skuId) {
        const currentStok = barangData[i][stokIndex];
        const newStok = currentStok - item.qtyPotongStok;
        barangSheet.getRange(i + 1, stokIndex + 1).setValue(newStok);
        barangData[i][stokIndex] = newStok; // Update in-memory for multiple items
        break;
      }
    }
  });

  // --- 3. JIKA TERMIN/PIUTANG, BUAT BARIS DI Piutang_Termin ---
  if (payload.statusLunas === 'PIUTANG' && payload.termin && payload.termin.length > 0) {
    const piutangSheet = ss.getSheetByName('Piutang_Termin');
    let piutangSeq = 0;
    const piutangData = piutangSheet.getDataRange().getValues();
    for (let i = 1; i < piutangData.length; i++) {
      const pid = piutangData[i][0];
      if (pid && typeof pid === 'string' && pid.startsWith('PT-')) {
        const parts = pid.split('-');
        if (parts.length === 2) {
          const seq = parseInt(parts[1], 10);
          if (!isNaN(seq) && seq > piutangSeq) piutangSeq = seq;
        }
      }
    }

    payload.termin.forEach(t => {
      piutangSeq++;
      piutangSheet.appendRow([
        'PT-' + piutangSeq.toString().padStart(3, '0'),
        newTransaksiId,
        t.terminKe,
        t.tglJatuhTempo ? new Date(t.tglJatuhTempo) : '',
        t.nominalTagihan,
        'BELUM_BAYAR',
        ''
      ]);
    });
  }

  // --- 4. JIKA PERLU KIRIM, BUAT BARIS DI Log_Pengiriman_Armada ---
  if (payload.statusKirim === 'PROSES_KIRIM') {
    const kirimSheet = ss.getSheetByName('Log_Pengiriman_Armada');
    let kirimSeq = 0;
    const kirimData = kirimSheet.getDataRange().getValues();
    for (let i = 1; i < kirimData.length; i++) {
      const kid = kirimData[i][0];
      if (kid && typeof kid === 'string' && kid.startsWith('SJ-')) {
        const parts = kid.split('-');
        if (parts.length === 2) {
          const seq = parseInt(parts[1], 10);
          if (!isNaN(seq) && seq > kirimSeq) kirimSeq = seq;
        }
      }
    }
    kirimSeq++;
    kirimSheet.appendRow([
      'SJ-' + kirimSeq.toString().padStart(3, '0'),
      newTransaksiId,
      payload.supirId || '',
      'PERJALANAN',
      '',
      ''
    ]);
  }

  // --- 5. WHATSAPP NOTIFICATION ---
  let customerPhone = '';
  let customerName = 'Pelanggan';
  if (payload.pelangganId) {
    const custSheet = ss.getSheetByName('Master_Pelanggan');
    const custData = custSheet.getDataRange().getValues();
    const custHeaders = custData[0];
    const phoneIdx = custHeaders.indexOf('No_WhatsApp');
    const nameIdx = custHeaders.indexOf('Nama_Perusahaan');
    for (let c = 1; c < custData.length; c++) {
      if (custData[c][0] === payload.pelangganId) {
        customerPhone = custData[c][phoneIdx];
        customerName = custData[c][nameIdx];
        break;
      }
    }
  }

  if (customerPhone) {
    const formatter = new Intl.NumberFormat('id-ID');
    const statusMsg = payload.statusKirim === 'PROSES_KIRIM' ? 'Sedang Diproses/Dikirim oleh Armada' : 'Ambil di Tempat';
    const terminMsg = payload.statusLunas === 'PIUTANG' ? '\nStatus Pembayaran: TERMIN (Menunggu Pelunasan)' : '\nStatus Pembayaran: LUNAS';
    
    const waMsg = `Halo *${customerName}*,\n\nTerima kasih telah berbelanja di *Toko Bangunan Dini Jaya*.\n\nKode Transaksi: ${newTransaksiId}\nTotal Tagihan: Rp ${formatter.format(payload.totalTagihan)}\nStatus Pengiriman: ${statusMsg}${terminMsg}\n\nTerima kasih atas kepercayaan Anda kepada Dini Jaya.`;
    sendWhatsAppMessage(customerPhone, waMsg);
  }

  return { transaksiId: newTransaksiId, message: 'Transaksi berhasil diproses.' };
}

// =====================================================
// PIUTANG & TERMIN
// =====================================================
function getPiutang() {
  return readSheet('Piutang_Termin');
}

function addPiutangPayment(payload) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Piutang_Termin');
  const data = sheet.getDataRange().getValues();
  const headers = data[0];

  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === payload.Piutang_ID) {
      const statusCol = headers.indexOf('Status_Bayar');
      const lunasCol = headers.indexOf('Tanggal_Lunas');
      sheet.getRange(i + 1, statusCol + 1).setValue('LUNAS');
      sheet.getRange(i + 1, lunasCol + 1).setValue(new Date());

      // Check if ALL termin for this transaction are LUNAS -> update header
      const transaksiId = data[i][headers.indexOf('Transaksi_ID')];
      const updatedData = sheet.getDataRange().getValues();
      const allTerminLunas = updatedData.filter((row, idx) => idx > 0 && row[headers.indexOf('Transaksi_ID')] === transaksiId)
        .every(row => row[headers.indexOf('Status_Bayar')] === 'LUNAS' || data[i][0] === row[0]);

      if (allTerminLunas) {
        // Update Transaksi_Header status to LUNAS
        const headerSheet = ss.getSheetByName('Transaksi_Header');
        const headerData = headerSheet.getDataRange().getValues();
        const headerHeaders = headerData[0];
        for (let h = 1; h < headerData.length; h++) {
          if (headerData[h][0] === transaksiId) {
            const statusLunasCol = headerHeaders.indexOf('Status_Lunas');
            headerSheet.getRange(h + 1, statusLunasCol + 1).setValue('LUNAS');
            break;
          }
        }
      }

      return { message: 'Pembayaran termin berhasil dicatat.' };
    }
  }
  throw new Error('Piutang_ID tidak ditemukan.');
}

// =====================================================
// DELIVERIES (Log_Pengiriman_Armada)
// =====================================================
function getDeliveries() {
  return readSheet('Log_Pengiriman_Armada');
}

function updateDeliveryStatus(payload) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Log_Pengiriman_Armada');
  const data = sheet.getDataRange().getValues();
  const headers = data[0];

  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === payload.Pengiriman_ID) {
      const statusCol = headers.indexOf('Status_Kirim');
      sheet.getRange(i + 1, statusCol + 1).setValue(payload.Status_Kirim);

      if (payload.Status_Kirim === 'SAMPAI_TUJUAN') {
        const waktuCol = headers.indexOf('Waktu_Sampai');
        sheet.getRange(i + 1, waktuCol + 1).setValue(new Date());

        // Also update Transaksi_Header
        const transaksiId = data[i][headers.indexOf('Transaksi_ID')];
        const headerSheet = ss.getSheetByName('Transaksi_Header');
        const headerData = headerSheet.getDataRange().getValues();
        const headerHeaders = headerData[0];
        for (let h = 1; h < headerData.length; h++) {
          if (headerData[h][0] === transaksiId) {
            const statusKirimCol = headerHeaders.indexOf('Status_Kirim');
            headerSheet.getRange(h + 1, statusKirimCol + 1).setValue('SELESAI_DIKIRIM');
            break;
          }
        }
      }

      if (payload.Link_Foto_Bukti) {
        const fotoCol = headers.indexOf('Link_Foto_Bukti');
        sheet.getRange(i + 1, fotoCol + 1).setValue(payload.Link_Foto_Bukti);
      }

      // --- WHATSAPP NOTIFICATION FOR DELIVERY UPDATE ---
      try {
        const transaksiId = data[i][headers.indexOf('Transaksi_ID')];
        const headerSheet = ss.getSheetByName('Transaksi_Header');
        const headerData = headerSheet.getDataRange().getValues();
        let pelangganId = '';
        
        for (let h = 1; h < headerData.length; h++) {
          if (headerData[h][0] === transaksiId) {
            pelangganId = headerData[h][headerData[0].indexOf('Pelanggan_ID')];
            break;
          }
        }

        if (pelangganId) {
          const custSheet = ss.getSheetByName('Master_Pelanggan');
          const custData = custSheet.getDataRange().getValues();
          const phoneIdx = custData[0].indexOf('No_WhatsApp');
          const nameIdx = custData[0].indexOf('Nama_Perusahaan');
          
          let customerPhone = '';
          let customerName = '';
          
          for (let c = 1; c < custData.length; c++) {
            if (custData[c][0] === pelangganId) {
              customerPhone = custData[c][phoneIdx];
              customerName = custData[c][nameIdx];
              break;
            }
          }

          if (customerPhone) {
            let statusText = '';
            if (payload.Status_Kirim === 'PERJALANAN') statusText = 'sedang DALAM PERJALANAN menuju lokasi Anda.';
            else if (payload.Status_Kirim === 'SAMPAI_TUJUAN') statusText = 'telah SAMPAI DI TUJUAN dengan selamat.';
            else if (payload.Status_Kirim === 'KENDALA') statusText = 'mengalami KENDALA dalam pengiriman. Tim kami akan segera menghubungi Anda.';
            
            if (statusText) {
              const waMsg = `Halo *${customerName}*,\n\nPembaruan Status Pengiriman Dini Jaya:\n\nSurat Jalan: ${payload.Pengiriman_ID}\nInvoice: ${transaksiId}\n\nSaat ini pesanan Anda ${statusText}\n\nTerima kasih.`;
              sendWhatsAppMessage(customerPhone, waMsg);
            }
          }
        }
      } catch (e) {
        // Ignore errors in WA sending
      }

      return { message: 'Status pengiriman berhasil diperbarui.' };
    }
  }
  throw new Error('Pengiriman_ID tidak ditemukan.');
}

// =====================================================
// UOM CONVERSIONS
// =====================================================
function getUOMConversions() {
  return readSheet('Master_UOM_Konversi');
}

function addUOMConversion(payload) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Master_UOM_Konversi');

  let maxSeq = 0;
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    const id = data[i][0];
    if (id && typeof id === 'string' && id.startsWith('CONV-')) {
      const seq = parseInt(id.split('-')[1], 10);
      if (!isNaN(seq) && seq > maxSeq) maxSeq = seq;
    }
  }
  const newId = 'CONV-' + (maxSeq + 1).toString().padStart(3, '0');

  sheet.appendRow([
    newId,
    payload.SKU_ID,
    payload.Nama_UOM_Besar,
    payload.Rasio_Konversi,
    payload.Barcode_UOM || ''
  ]);

  return { Konversi_ID: newId, message: 'Konversi UOM berhasil ditambahkan.' };
}

function deleteUOMConversion(payload) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Master_UOM_Konversi');
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === payload.Konversi_ID) {
      sheet.deleteRow(i + 1);
      return { message: 'Konversi UOM berhasil dihapus.' };
    }
  }
  throw new Error('Konversi_ID tidak ditemukan.');
}

// =====================================================
// DASHBOARD STATS (Aggregated)
// =====================================================
function getDashboardStats() {
  const products = readSheet('Master_Barang');
  const transactions = readSheet('Transaksi_Header');
  const piutang = readSheet('Piutang_Termin');
  const deliveries = readSheet('Log_Pengiriman_Armada');

  // Total Asset Value
  const totalAssetValue = products.reduce((sum, p) => sum + ((p.Stok_Aktual_Base || 0) * (p.Harga_Beli_Dasar || 0)), 0);

  // Low Stock Items
  const lowStockItems = products.filter(p => p.Stok_Aktual_Base <= p.Min_Stock_Alert);

  // Today's transactions
  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];
  const todayTransactions = transactions.filter(t => {
    if (!t.Tanggal_Waktu) return false;
    const tDate = new Date(t.Tanggal_Waktu).toISOString().split('T')[0];
    return tDate === todayStr;
  });

  const todayRevenue = todayTransactions.reduce((sum, t) => sum + (t.Total_Tagihan || 0), 0);
  const todayB2C = todayTransactions.filter(t => !t.Pelanggan_ID || t.Pelanggan_ID === '').length;
  const todayB2B = todayTransactions.filter(t => t.Pelanggan_ID && t.Pelanggan_ID !== '').length;

  // Piutang belum bayar
  const piutangBelumBayar = piutang.filter(p => p.Status_Bayar === 'BELUM_BAYAR');
  const totalPiutang = piutangBelumBayar.reduce((sum, p) => sum + (p.Nominal_Tagihan || 0), 0);

  // Piutang jatuh tempo (H-3)
  const threeDaysLater = new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000);
  const piutangJatuhTempo = piutangBelumBayar.filter(p => {
    if (!p.Tgl_Jatuh_Tempo) return false;
    const jt = new Date(p.Tgl_Jatuh_Tempo);
    return jt <= threeDaysLater;
  });
  const totalPiutangJatuhTempo = piutangJatuhTempo.reduce((sum, p) => sum + (p.Nominal_Tagihan || 0), 0);

  // Active deliveries
  const activeDeliveries = deliveries.filter(d => d.Status_Kirim === 'PERJALANAN' || d.Status_Kirim === 'LOADING');

  // Total transactions all time
  const totalRevenueAllTime = transactions.reduce((sum, t) => sum + (t.Total_Tagihan || 0), 0);

  return {
    totalAssetValue,
    totalSKU: products.length,
    lowStockItems,
    lowStockCount: lowStockItems.length,
    todayRevenue,
    todayB2C,
    todayB2B,
    todayTransactionCount: todayTransactions.length,
    totalPiutang,
    totalPiutangJatuhTempo,
    piutangJatuhTempoCount: piutangJatuhTempo.length,
    activeDeliveryCount: activeDeliveries.length,
    totalRevenueAllTime,
    totalTransactions: transactions.length
  };
}

// =====================================================
// WHATSAPP API GATEWAY (FONNTE / WABLAS SIMULATION)
// =====================================================
function sendWhatsAppMessage(phone, message) {
  if (!phone || phone === '') return false;
  
  // Replace with your real Fonnte or Watzap API Token
  const TOKEN = "DUMMY_FONNTE_TOKEN"; 
  const endpoint = "https://api.fonnte.com/send";
  
  // Format phone (08 -> 628)
  let targetPhone = phone.toString().replace(/[^0-9]/g, '');
  if (targetPhone.startsWith('08')) targetPhone = '628' + targetPhone.substring(2);
  else if (targetPhone.startsWith('0')) targetPhone = '62' + targetPhone.substring(1);

  const payload = {
    target: targetPhone,
    message: message
  };

  const options = {
    method: "post",
    headers: {
      "Authorization": TOKEN
    },
    payload: payload,
    muteHttpExceptions: true
  };

  try {
    const response = UrlFetchApp.fetch(endpoint, options);
    Logger.log("WhatsApp Sent to " + targetPhone + ": " + response.getContentText());
    return true;
  } catch(e) {
    Logger.log("WhatsApp Error: " + e.message);
    return false;
  }
}

// =====================================================
// GOOGLE DRIVE INTEGRATION (UPLOAD POD)
// =====================================================
function uploadImageToDrive(filenamePrefix, base64Data) {
  try {
    // Menggunakan Folder ID spesifik yang diberikan
    const FOLDER_ID = "1Vzce_gN2H4RQHI1OspAK0LiyxGupQRbT";
    const folder = DriveApp.getFolderById(FOLDER_ID);
    
    let contentType = 'image/jpeg';
    let rawBase64 = base64Data;
    if (base64Data.indexOf(',') !== -1) {
      const parts = base64Data.split(',');
      contentType = parts[0].split(';')[0].split(':')[1];
      rawBase64 = parts[1];
    }
    
    const blob = Utilities.newBlob(Utilities.base64Decode(rawBase64), contentType, filenamePrefix + '_' + new Date().getTime() + '.jpg');
    const file = folder.createFile(blob);
    return file.getUrl();
  } catch (e) {
    Logger.log("Upload Error: " + e.toString());
    return "";
  }
}
