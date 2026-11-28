'use client';

import { useState, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { Region, Vehicle, VehiclePrice } from '@/types/credit';
import { formatRupiah } from '@/utils/calculator';
import { Search, Save, CheckCircle2 } from 'lucide-react';

interface Props {
  regions: Region[];
  vehicles: Vehicle[];
  prices: VehiclePrice[];
  onPriceUpdated: () => void;
}

export default function PriceSettings({ regions, vehicles, prices, onPriceUpdated }: Props) {
  const [selectedRegion, setSelectedRegion] = useState<number>(regions[0]?.id || 1);
  const [searchTerm, setSearchTerm] = useState('');
  const [editedPrices, setEditedPrices] = useState<Record<number, number>>({});
  const [savingId, setSavingId] = useState<number | null>(null);
  const [savedId, setSavedId] = useState<number | null>(null);

  const filteredVehicles = useMemo(() => {
    return vehicles.filter(
      (v) =>
        v.type_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.kind_name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [vehicles, searchTerm]);

  const getPrice = (vehicleId: number) => {
    if (editedPrices[vehicleId] !== undefined) return editedPrices[vehicleId];
    const found = prices.find(
      (p) => p.vehicle_id === vehicleId && p.region_id === selectedRegion
    );
    return found ? found.otr_price : 0;
  };

  const handleSave = async (vehicleId: number) => {
    const newPrice = getPrice(vehicleId);
    setSavingId(vehicleId);
    setSavedId(null);

    const { error } = await supabase
      .from('vehicle_prices')
      .upsert(
        {
          vehicle_id: vehicleId,
          region_id: selectedRegion,
          otr_price: newPrice,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'vehicle_id,region_id' }
      );

    setSavingId(null);
    if (!error) {
      setSavedId(vehicleId);
      onPriceUpdated();
      setTimeout(() => setSavedId(null), 2000);
    } else {
      alert('Gagal menyimpan harga: ' + error.message);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-lg font-bold text-slate-800">Master Harga OTR per Wilayah KTP</h2>
          <p className="text-sm text-slate-500">
            Ubah harga OTR sesuai domisili KTP. Perubahan langsung tersimpan ke database.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <select
            value={selectedRegion}
            onChange={(e) => {
              setSelectedRegion(Number(e.target.value));
              setEditedPrices({});
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm font-medium bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {regions.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Cari tipe / varian mobil..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      <div className="overflow-x-auto max-h-[600px] border border-slate-200 rounded-lg">
        <table className="w-full text-left border-collapse text-sm">
          <thead className="bg-slate-100 text-slate-700 sticky top-0 z-10">
            <tr>
              <th className="py-3 px-4 font-semibold border-b">Tipe Kendaraan</th>
              <th className="py-3 px-4 font-semibold border-b">Varian / Model</th>
              <th className="py-3 px-4 font-semibold border-b">Kategori</th>
              <th className="py-3 px-4 font-semibold border-b">Harga OTR (Rp)</th>
              <th className="py-3 px-4 font-semibold border-b text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filteredVehicles.map((v) => {
              const currentVal = getPrice(v.id);
              return (
                <tr key={v.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-medium text-slate-800">{v.type_name}</td>
                  <td className="py-2.5 px-4 text-slate-600">{v.kind_name}</td>
                  <td className="py-2.5 px-4">
                    <span className="px-2 py-0.5 text-xs rounded-full bg-slate-200 text-slate-700 uppercase">
                      {v.category}
                    </span>
                  </td>
                  <td className="py-2.5 px-4">
                    <input
                      type="number"
                      step={50000}
                      value={currentVal}
                      onChange={(e) =>
                        setEditedPrices((prev) => ({
                          ...prev,
                          [v.id]: Number(e.target.value),
                        }))
                      }
                      className="w-44 px-3 py-1.5 border border-slate-300 rounded-md font-mono text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                    <div className="text-xs text-slate-400 mt-0.5">{formatRupiah(currentVal)}</div>
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <button
                      onClick={() => handleSave(v.id)}
                      disabled={savingId === v.id}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-md transition disabled:opacity-50"
                    >
                      {savedId === v.id ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" /> Tersimpan
                        </>
                      ) : (
                        <>
                          <Save className="w-3.5 h-3.5" /> {savingId === v.id ? '...' : 'Simpan'}
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}