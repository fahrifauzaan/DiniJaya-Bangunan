const API_URL = 'https://script.google.com/macros/s/AKfycbz5CySqkvdDwle9bk9bc9sBr4QLzhjKfBBPtUXBhDBQgIgeoR1lSv1ajikvqsAa_vLRCg/exec';

const products = [
  { Nama_Barang: 'Semen Padang 50kg', Kategori: 'Semen', Base_UOM: 'SAK', Harga_Beli_Dasar: 55000, Harga_Jual_Eceran: 60000, Harga_Jual_Grosir: 58000, Stok_Aktual_Base: 150, Min_Stock_Alert: 20 },
  { Nama_Barang: 'Semen Gresik 40kg', Kategori: 'Semen', Base_UOM: 'SAK', Harga_Beli_Dasar: 45000, Harga_Jual_Eceran: 50000, Harga_Jual_Grosir: 48000, Stok_Aktual_Base: 200, Min_Stock_Alert: 30 },
  { Nama_Barang: 'Besi Beton 8mm', Kategori: 'Besi', Base_UOM: 'BATANG', Harga_Beli_Dasar: 35000, Harga_Jual_Eceran: 42000, Harga_Jual_Grosir: 40000, Stok_Aktual_Base: 500, Min_Stock_Alert: 50 },
  { Nama_Barang: 'Besi Beton 12mm Full', Kategori: 'Besi', Base_UOM: 'BATANG', Harga_Beli_Dasar: 75000, Harga_Jual_Eceran: 85000, Harga_Jual_Grosir: 82000, Stok_Aktual_Base: 300, Min_Stock_Alert: 50 },
  { Nama_Barang: 'Bata Ringan (Hebel) 10cm', Kategori: 'Bata & Pasir', Base_UOM: 'M3', Harga_Beli_Dasar: 550000, Harga_Jual_Eceran: 620000, Harga_Jual_Grosir: 600000, Stok_Aktual_Base: 40, Min_Stock_Alert: 5 },
  { Nama_Barang: 'Batu Split 1/2', Kategori: 'Bata & Pasir', Base_UOM: 'M3', Harga_Beli_Dasar: 200000, Harga_Jual_Eceran: 250000, Harga_Jual_Grosir: 230000, Stok_Aktual_Base: 50, Min_Stock_Alert: 10 },
  { Nama_Barang: 'Triplek Meranti 12mm', Kategori: 'Kayu & Triplek', Base_UOM: 'LEMBAR', Harga_Beli_Dasar: 110000, Harga_Jual_Eceran: 135000, Harga_Jual_Grosir: 125000, Stok_Aktual_Base: 80, Min_Stock_Alert: 15 },
  { Nama_Barang: 'Triplek Meranti 18mm', Kategori: 'Kayu & Triplek', Base_UOM: 'LEMBAR', Harga_Beli_Dasar: 160000, Harga_Jual_Eceran: 185000, Harga_Jual_Grosir: 175000, Stok_Aktual_Base: 60, Min_Stock_Alert: 10 },
  { Nama_Barang: 'Cat Tembok Dulux Putih 2.5 L', Kategori: 'Cat', Base_UOM: 'KALENG', Harga_Beli_Dasar: 140000, Harga_Jual_Eceran: 165000, Harga_Jual_Grosir: 155000, Stok_Aktual_Base: 45, Min_Stock_Alert: 5 },
  { Nama_Barang: 'Cat Kayu Avian Hitam 1kg', Kategori: 'Cat', Base_UOM: 'KALENG', Harga_Beli_Dasar: 45000, Harga_Jual_Eceran: 55000, Harga_Jual_Grosir: 52000, Stok_Aktual_Base: 30, Min_Stock_Alert: 5 },
  { Nama_Barang: 'Paku 5cm', Kategori: 'Material Kecil', Base_UOM: 'KG', Harga_Beli_Dasar: 14000, Harga_Jual_Eceran: 18000, Harga_Jual_Grosir: 16000, Stok_Aktual_Base: 100, Min_Stock_Alert: 20 },
  { Nama_Barang: 'Paku 10cm', Kategori: 'Material Kecil', Base_UOM: 'KG', Harga_Beli_Dasar: 14000, Harga_Jual_Eceran: 18000, Harga_Jual_Grosir: 16000, Stok_Aktual_Base: 120, Min_Stock_Alert: 20 },
  { Nama_Barang: 'Pipa PVC Wavin 1 Inch', Kategori: 'Plumbing', Base_UOM: 'BATANG', Harga_Beli_Dasar: 20000, Harga_Jual_Eceran: 28000, Harga_Jual_Grosir: 25000, Stok_Aktual_Base: 200, Min_Stock_Alert: 30 },
  { Nama_Barang: 'Pipa PVC Wavin 2 Inch', Kategori: 'Plumbing', Base_UOM: 'BATANG', Harga_Beli_Dasar: 35000, Harga_Jual_Eceran: 45000, Harga_Jual_Grosir: 42000, Stok_Aktual_Base: 150, Min_Stock_Alert: 20 },
  { Nama_Barang: 'Lem Kayu Rajawali', Kategori: 'Material Kecil', Base_UOM: 'BUNGKUS', Harga_Beli_Dasar: 8000, Harga_Jual_Eceran: 12000, Harga_Jual_Grosir: 10000, Stok_Aktual_Base: 50, Min_Stock_Alert: 10 },
  { Nama_Barang: 'Baja Ringan Canal C 75', Kategori: 'Besi & Atap', Base_UOM: 'BATANG', Harga_Beli_Dasar: 65000, Harga_Jual_Eceran: 75000, Harga_Jual_Grosir: 72000, Stok_Aktual_Base: 400, Min_Stock_Alert: 50 },
  { Nama_Barang: 'Reng Baja Ringan', Kategori: 'Besi & Atap', Base_UOM: 'BATANG', Harga_Beli_Dasar: 30000, Harga_Jual_Eceran: 38000, Harga_Jual_Grosir: 35000, Stok_Aktual_Base: 450, Min_Stock_Alert: 50 },
  { Nama_Barang: 'Keramik Milan Putih Polos 40x40', Kategori: 'Keramik', Base_UOM: 'DUS', Harga_Beli_Dasar: 45000, Harga_Jual_Eceran: 55000, Harga_Jual_Grosir: 52000, Stok_Aktual_Base: 200, Min_Stock_Alert: 20 },
  { Nama_Barang: 'Semen Mortar MU-301 (Perekat Bata)', Kategori: 'Semen', Base_UOM: 'SAK', Harga_Beli_Dasar: 70000, Harga_Jual_Eceran: 80000, Harga_Jual_Grosir: 77000, Stok_Aktual_Base: 80, Min_Stock_Alert: 10 },
  { Nama_Barang: 'Kabel Eterna 2x1.5 (Per Roll)', Kategori: 'Listrik', Base_UOM: 'ROLL', Harga_Beli_Dasar: 220000, Harga_Jual_Eceran: 260000, Harga_Jual_Grosir: 245000, Stok_Aktual_Base: 30, Min_Stock_Alert: 5 },
  { Nama_Barang: 'Kawat Beton / Kawat Bendrat', Kategori: 'Material Kecil', Base_UOM: 'ROLL', Harga_Beli_Dasar: 15000, Harga_Jual_Eceran: 22000, Harga_Jual_Grosir: 20000, Stok_Aktual_Base: 60, Min_Stock_Alert: 10 }
];

async function seed() {
  for (let i = 0; i < products.length; i++) {
    const payload = products[i];
    console.log(`Adding ${payload.Nama_Barang}...`);
    
    try {
      const url = new URL(API_URL);
      url.searchParams.set('action', 'addProduct');
      const res = await fetch(url.toString(), {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      console.log('Result:', json);
    } catch (e) {
      console.error('Error adding product:', e);
    }
  }
  console.log('Finished seeding.');
}

seed();
