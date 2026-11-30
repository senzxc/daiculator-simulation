'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Region,
  Vehicle,
  VehiclePrice,
  InterestRate,
  InsuranceRate,
} from '@/types/credit';
import CreditSimulator from '@/components/CreditSimulator';
import PriceSettings from '@/components/PriceSettings';
import { Car, Settings } from 'lucide-react';

interface Props {
  initialRegions: Region[];
  initialVehicles: Vehicle[];
  initialPrices: VehiclePrice[];
  initialInterestRates: InterestRate[];
  initialInsuranceRates: InsuranceRate[];
  initialSettings: Record<string, number>;
}

export default function HomeClient({
  initialRegions,
  initialVehicles,
  initialPrices,
  initialInterestRates,
  initialInsuranceRates,
  initialSettings,
}: Props) {
  const [activeTab, setActiveTab] = useState<'simulator' | 'prices'>('simulator');
  const [prices, setPrices] = useState<VehiclePrice[]>(initialPrices);

  // Hanya refresh tabel harga saat ada perubahan di Setting Harga OTR
  const refreshPricesOnly = async () => {
    const { data, error } = await supabase.from('vehicle_prices').select('*');
    if (error) {
      alert('Gagal memuat ulang harga: ' + error.message);
      return;
    }

    setPrices(data);
  };

  return (
    <main className="min-h-screen bg-slate-100 pb-12">
      {/* Header Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 sm:py-0 sm:h-16 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold">
              <Car className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-bold text-slate-900 leading-tight">
                Simulasi Kredit Kendaraan
              </h1>
              <p className="text-xs text-slate-500">Perhitungan OTR, Asuransi & Angsuran</p>
            </div>
          </div>

          {/* Navigasi Tab */}
          <nav className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-lg sm:flex sm:gap-2">
            <button
              onClick={() => setActiveTab('simulator')}
              className={`flex items-center justify-center gap-1.5 min-w-0 px-2 sm:px-3.5 py-2 sm:py-1.5 rounded-md text-xs sm:text-sm font-medium whitespace-nowrap transition ${
                activeTab === 'simulator'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Car className="w-4 h-4" /> Simulasi
            </button>
            <button
              onClick={() => setActiveTab('prices')}
              className={`flex items-center justify-center gap-1.5 min-w-0 px-2 sm:px-3.5 py-2 sm:py-1.5 rounded-md text-xs sm:text-sm font-medium whitespace-nowrap transition ${
                activeTab === 'prices'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Settings className="w-4 h-4" /> Setting Harga OTR
            </button>
          </nav>
        </div>
      </header>

      {/* Konten Utama */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 mt-4 sm:mt-6">
        {activeTab === 'simulator' ? (
          <CreditSimulator
            regions={initialRegions}
            vehicles={initialVehicles}
            prices={prices}
            interestRates={initialInterestRates}
            insuranceRates={initialInsuranceRates}
            settings={initialSettings}
          />
        ) : (
          <PriceSettings
            regions={initialRegions}
            vehicles={initialVehicles}
            prices={prices}
            onPriceUpdated={refreshPricesOnly}
          />
        )}
      </div>
    </main>
  );
}