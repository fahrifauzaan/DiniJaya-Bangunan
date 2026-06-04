const fs = require('fs');
const path = require('path');

const files = [
  'app/barang/page.tsx',
  'app/pelanggan/page.tsx',
  'app/transaksi/page.tsx',
  'app/piutang/page.tsx',
  'app/pengiriman/page.tsx',
  'app/uom/page.tsx'
];

const replacements = [
  { search: /\btext-white\b/g, replace: 'text-slate-900 dark:text-white' },
  { search: /\btext-slate-500\b/g, replace: 'text-slate-500 dark:text-slate-400' },
  { search: /\btext-slate-400\b/g, replace: 'text-slate-600 dark:text-slate-400' },
  { search: /\bbg-white\/5\b/g, replace: 'bg-slate-100 dark:bg-white/5' },
  { search: /\bbg-white\/10\b/g, replace: 'bg-slate-200 dark:bg-white/10' },
  { search: /\bborder-white\/10\b/g, replace: 'border-slate-200 dark:border-white/10' },
  { search: /\bborder-white\/5\b/g, replace: 'border-slate-100 dark:border-white/5' },
  { search: /\bbg-\[#1A1A1B\]\b/g, replace: 'bg-white dark:bg-[#1A1A1B]' },
  { search: /\bbg-[#0A0A0B]\b/g, replace: 'bg-slate-50 dark:bg-[#0A0A0B]' }
];

for (const file of files) {
  const filePath = path.join(__dirname, 'src', file);
  if (fs.existsSync(filePath)) {
    let content = fs.readFileSync(filePath, 'utf8');
    
    for (const r of replacements) {
      content = content.replace(r.search, r.replace);
    }
    
    // Some classes might get duplicated dark modifiers if replaced multiple times in previous attempts, fix them:
    content = content.replace(/text-slate-900 dark:text-slate-900 dark:text-white/g, 'text-slate-900 dark:text-white');
    
    fs.writeFileSync(filePath, content);
    console.log(`Updated ${file}`);
  } else {
    console.log(`Not found: ${file}`);
  }
}
