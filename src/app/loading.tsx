import { Car, Loader2 } from 'lucide-react';

export default function Loading() {
  return (
    <main className="min-h-screen bg-slate-100 pb-12">
      {/* Navbar langsung muncul seketika */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold">
              <Car className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-slate-900 leading-tight">Simulasi Kredit Kendaraan</h1>
              <p className="text-xs text-slate-500">Perhitungan OTR, Asuransi & Angsuran</p>
            </div>
          </div>

          <div className="flex gap-2 bg-slate-100 p-1 rounded-lg opacity-60">
            <span className="px-3.5 py-1.5 rounded-md text-sm font-medium bg-white text-blue-700 shadow-sm">
              Simulasi
            </span>
            <span className="px-3.5 py-1.5 rounded-md text-sm font-medium text-slate-600">
              Setting Harga OTR
            </span>
          </div>
        </div>
      </header>

      {/* Indikator proses pengambilan data */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 mt-6">
        <div className="bg-white rounded-xl border border-slate-200 p-12 flex flex-col items-center justify-center text-center shadow-sm">
          <Loader2 className="w-10 h-10 animate-spin text-blue-600 mb-3" />
          <h2 className="text-base font-semibold text-slate-800">
            Menghubungkan ke Database...
          </h2>
          <p className="text-sm text-slate-500 mt-1 max-w-md">
            Sedang mengunduh data kendaraan, harga wilayah, dan matriks bunga. Setelah selesai, data akan disimpan di cache agar refresh berikutnya instan.
          </p>
        </div>
      </div>
    </main>
  );
}