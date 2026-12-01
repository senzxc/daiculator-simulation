'use client';

import { useState, useMemo, useEffect } from 'react';
import {
  Region,
  Vehicle,
  VehiclePrice,
  InterestRate,
  InsuranceRate,
} from '@/types/credit';
import { calculateCredit, formatRupiah } from '@/utils/calculator';
import { Calculator, ShieldCheck, Percent, Wallet } from 'lucide-react';

interface Props {
  regions: Region[];
  vehicles: Vehicle[];
  prices: VehiclePrice[];
  interestRates: InterestRate[];
  insuranceRates: InsuranceRate[];
  settings: Record<string, number>;
}

export default function CreditSimulator({
  regions,
  vehicles,
  prices,
  interestRates,
  insuranceRates,
  settings,
}: Props) {
  // Pilihan Kendaraan & Wilayah
  const [regionId, setRegionId] = useState<number>(regions[0]?.id || 1);
  const uniqueTypes = useMemo(
    () => Array.from(new Set(vehicles.map((v) => v.type_name))),
    [vehicles]
  );
  const [selectedType, setSelectedType] = useState<string>(uniqueTypes[0] || '');

  const availableKinds = useMemo(
    () => vehicles.filter((v) => v.type_name === selectedType),
    [vehicles, selectedType]
  );
  const [vehicleId, setVehicleId] = useState<number>(availableKinds[0]?.id || 1);

  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.id === vehicleId) || vehicles[0],
    [vehicles, vehicleId]
  );

  // Harga OTR otomatis sesuai wilayah & kendaraan (bisa dioverride manual jika perlu)
  const dbOtrPrice = useMemo(() => {
    const found = prices.find(
      (p) => p.vehicle_id === vehicleId && p.region_id === regionId
    );
    return found ? found.otr_price : 0;
  }, [prices, vehicleId, regionId]);

  const [customOtr, setCustomOtr] = useState<number>(dbOtrPrice);
  useEffect(() => {
    setCustomOtr(dbOtrPrice);
  }, [dbOtrPrice]);

  // Parameter Kredit
  const [dpMode, setDpMode] = useState<'percent' | 'nominal'>('percent');
  const [dpInput, setDpInput] = useState<number>(25);
  const [tenor, setTenor] = useState<number>(
    availableKinds[0]?.category === 'passenger' ? 5 : 4
  );
  const [paymentType, setPaymentType] = useState<'ADDM' | 'ADDB'>('ADDM');
  const [customInterestRate, setCustomInterestRate] = useState<{
    key: string;
    value: string;
  } | null>(null);
  const [rateSelectionVersion, setRateSelectionVersion] = useState<number>(0);

  // Paket & Tier Suku Bunga
  const isCommercial = selectedVehicle?.category !== 'passenger';
  const [packageCode, setPackageCode] = useState<string>('TANPA BENEFIT');
  const [tierCode, setTierCode] = useState<string>('CTR');

  const selectVehicle = (vehicle: Vehicle) => {
    if (vehicle.category !== selectedVehicle?.category) {
      setPackageCode('TANPA BENEFIT');
      setTierCode('CTR');
      setRateSelectionVersion((version) => version + 1);
    }

    setVehicleId(vehicle.id);
    if (vehicle.category !== 'passenger') {
      setTenor((currentTenor) => Math.min(currentTenor, 4));
    }
  };

  const selectVehicleType = (typeName: string) => {
    setSelectedType(typeName);
    const firstVehicle = vehicles.find((vehicle) => vehicle.type_name === typeName);
    if (firstVehicle) {
      selectVehicle(firstVehicle);
    }
  };

  // Asuransi & ACP
  const availableCoverages = useMemo(() => {
    const cat = selectedVehicle?.category || 'passenger';
    const matches = insuranceRates.filter(
      (r) =>
        r.category === cat &&
        r.tenor === tenor &&
        customOtr >= r.min_otr &&
        customOtr <= r.max_otr
    );
    return matches;
  }, [insuranceRates, selectedVehicle, tenor, customOtr]);

  const [coverageType, setCoverageType] = useState<string>('');
  useEffect(() => {
    if (availableCoverages.length > 0) {
      if (!availableCoverages.some((c) => c.coverage_type === coverageType)) {
        setCoverageType(availableCoverages[0].coverage_type);
      }
    }
  }, [availableCoverages, coverageType]);

  const [insurancePayment, setInsurancePayment] = useState<'cash' | 'credit'>('credit');
  const [includeAcp, setIncludeAcp] = useState<boolean>(true);

  // Lookup Rate Bunga & Asuransi dari Database
  const dpPercentComputed =
    dpMode === 'percent' ? dpInput : customOtr > 0 ? (dpInput / customOtr) * 100 : 0;
  const dpBracket =
    dpPercentComputed >= 30 ? 'dp_30' : dpPercentComputed >= 25 ? 'dp_25' : 'dp_20';

  const activeInterestRate = useMemo(() => {
    const rateCat = isCommercial ? 'commercial' : 'passenger';
    const found = interestRates.find(
      (r) =>
        r.category === rateCat &&
        r.package_code === packageCode &&
        r.tier_code === tierCode &&
        r.payment_type === paymentType &&
        r.tenor === tenor &&
        r.dp_bracket === dpBracket
    );
    return found ? Number(found.rate) : 0.08;
  }, [interestRates, isCommercial, packageCode, tierCode, paymentType, tenor, dpBracket]);

  const interestRateKey = `${rateSelectionVersion}:${isCommercial ? 'commercial' : 'passenger'}:${paymentType}:${packageCode}:${tierCode}:${tenor}:${dpBracket}:${activeInterestRate}`;
  const interestRateInput =
    customInterestRate?.key === interestRateKey
      ? customInterestRate.value
      : (activeInterestRate * 100).toFixed(2);

  const activeInsuranceRate = useMemo(() => {
    const found = availableCoverages.find((c) => c.coverage_type === coverageType);
    return found ? Number(found.rate) : 0;
  }, [availableCoverages, coverageType]);

  // Hitung Simulasi
  const result = useMemo(() => {
    const adminFiducia = isCommercial
      ? settings['admin_fiducia_commercial'] || 1500000
      : settings['admin_fiducia_passenger'] || 1100000;
    const polisFee = settings['polis_fee'] ?? 0;
    const acpRate =
      tenor === 1
        ? settings['acp_rate_1yr'] || 0.0069
        : settings['acp_rate_multi'] || 0.0169;
    const parsedInterestRate = (parseFloat(interestRateInput) || 0) / 100;

    return calculateCredit({
      otrPrice: customOtr,
      dpInput,
      dpMode,
      tenor,
      paymentType,
      interestRate: parsedInterestRate,
      insuranceRate: activeInsuranceRate,
      insurancePayment,
      adminFiducia,
      polisFee,
      acpRate,
      includeAcp,
    });
  }, [
    customOtr,
    dpInput,
    dpMode,
    tenor,
    paymentType,
    interestRateInput,
    activeInsuranceRate,
    insurancePayment,
    includeAcp,
    isCommercial,
    settings,
  ]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* KOLOM KIRI: FORM INPUT */}
      <div className="lg:col-span-7 bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-5">
        <div className="flex items-center gap-2 border-b pb-3">
          <Calculator className="w-5 h-5 text-blue-600" />
          <h2 className="text-lg font-bold text-slate-800">Parameter Simulasi Kredit</h2>
        </div>

        {/* Wilayah & Kendaraan */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
              Wilayah / Domisili KTP
            </label>
            <select
              value={regionId}
              onChange={(e) => setRegionId(Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-800 focus:ring-2 focus:ring-blue-500"
            >
              {regions.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
              Tipe Kendaraan
            </label>
            <select
              value={selectedType}
              onChange={(e) => selectVehicleType(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-800 focus:ring-2 focus:ring-blue-500"
            >
              {uniqueTypes.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
              Varian / Model ({selectedVehicle?.category})
            </label>
            <select
              value={vehicleId}
              onChange={(e) => {
                const vehicle = vehicles.find((item) => item.id === Number(e.target.value));
                if (vehicle) {
                  selectVehicle(vehicle);
                }
              }}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-800 focus:ring-2 focus:ring-blue-500"
            >
              {availableKinds.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.kind_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
              Harga OTR (Rp)
            </label>
            <input
              type="number"
              value={customOtr}
              onChange={(e) => {
                setCustomOtr(Number(e.target.value));
                if (dpMode === 'nominal') {
                  setRateSelectionVersion((version) => version + 1);
                }
              }}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono font-semibold text-slate-800 focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* DP & Tenor */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t">
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-xs font-semibold text-slate-600 uppercase">
                Uang Muka (DP Murni)
              </label>
              <div className="flex rounded-md overflow-hidden border border-slate-300 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setDpMode('percent');
                    setDpInput(25);
                    setRateSelectionVersion((version) => version + 1);
                  }}
                  className={`px-2 py-0.5 ${
                    dpMode === 'percent' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  %
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDpMode('nominal');
                    setDpInput(Math.round(customOtr * 0.25));
                    setRateSelectionVersion((version) => version + 1);
                  }}
                  className={`px-2 py-0.5 ${
                    dpMode === 'nominal' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  Rp
                </button>
              </div>
            </div>
            <input
              type="number"
              value={dpInput}
              onChange={(e) => {
                setDpInput(Number(e.target.value));
                setRateSelectionVersion((version) => version + 1);
              }}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono text-slate-800 focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-xs text-slate-500 mt-1">
              Setara: <strong>{result.dpPercent.toFixed(1)}%</strong> ({formatRupiah(result.dpAmount)})
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
              Tenor (Tahun)
            </label>
            <div className={`grid ${isCommercial ? 'grid-cols-4' : 'grid-cols-5'} gap-2`}>
              {(isCommercial ? [1, 2, 3, 4] : [1, 2, 3, 4, 5]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    if (tenor !== t) {
                      setTenor(t);
                      setRateSelectionVersion((version) => version + 1);
                    }
                  }}
                  className={`py-2 rounded-lg text-sm font-semibold border transition ${
                    tenor === t
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {t} Thn
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Skema Bunga & Tipe Angsuran */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 pt-2 border-t">
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
              Tipe Angsuran
            </label>
            <select
              value={paymentType}
              onChange={(e) => {
                setPaymentType(e.target.value as 'ADDM' | 'ADDB');
                setRateSelectionVersion((version) => version + 1);
              }}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-800"
            >
              <option value="ADDM">ADDM (Di Muka)</option>
              <option value="ADDB">ADDB (Di Belakang)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
              Paket Kredit
            </label>
            <select
              value={packageCode}
              onChange={(e) => {
                setPackageCode(e.target.value);
                setRateSelectionVersion((version) => version + 1);
              }}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-800"
            >
              <option value="TANPA BENEFIT">TANPA BENEFIT</option>
              <option value="DENGAN BENEFIT">DENGAN BENEFIT</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
              Tier Rate
            </label>
            <select
              value={tierCode}
              onChange={(e) => {
                setTierCode(e.target.value);
                setRateSelectionVersion((version) => version + 1);
              }}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-800"
            >
              <option value="CTR">CTR</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
              Suku Bunga Flat (% / Thn)
            </label>
            <div className="relative">
              <input
                type="number"
                step="0.01"
                min="0"
                value={interestRateInput}
                onChange={(e) =>
                  setCustomInterestRate({ key: interestRateKey, value: e.target.value })
                }
                placeholder="Contoh: 7.70"
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none pr-10"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                %
              </span>
            </div>
          </div>
        </div>

        {/* Asuransi & ACP */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t">
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
              Kombinasi Asuransi ({tenor} Tahun)
            </label>
            <select
              value={coverageType}
              onChange={(e) => setCoverageType(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-800"
            >
              {availableCoverages.map((c) => (
                <option key={c.id} value={c.coverage_type}>
                  {c.coverage_type} ({(Number(c.rate) * 100).toFixed(2)}%)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
              Pembayaran Asuransi
            </label>
            <select
              value={insurancePayment}
              onChange={(e) => setInsurancePayment(e.target.value as 'cash' | 'credit')}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-800"
            >
              <option value="credit">Masuk Pokok Hutang (Kredit)</option>
              <option value="cash">Bayar Tunai di TDP (Cash)</option>
            </select>
          </div>
        </div>

        <div className="pt-2">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeAcp}
              onChange={(e) => setIncludeAcp(e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded border-slate-300"
            />
            <span className="text-sm text-slate-700 font-medium">
              Sertakan Asuransi Perlindungan Kredit (ACP)
            </span>
          </label>
        </div>
      </div>

      {/* KOLOM KANAN: HASIL SIMULASI */}
      <div className="lg:col-span-5 space-y-4">
        {/* Highlight Card */}
        <div className="bg-gradient-to-br from-blue-700 to-blue-900 text-white rounded-xl p-6 shadow-md">
          <p className="text-blue-200 text-xs uppercase tracking-wider font-semibold">
            Estimasi Angsuran / Bulan ({tenor * 12}x)
          </p>
          <div className="text-3xl sm:text-4xl font-extrabold mt-1 tracking-tight">
            {formatRupiah(result.installment)}
          </div>

          <div className="mt-6 pt-4 border-t border-blue-600/50 flex justify-between items-center">
            <div>
              <p className="text-blue-200 text-xs">Total Bayar Pertama (TDP)</p>
              <p className="text-xl font-bold mt-0.5">{formatRupiah(result.totalDpBayar)}</p>
            </div>
            <div className="text-right">
              <p className="text-blue-200 text-xs">Suku Bunga Flat</p>
              <p className="text-lg font-bold mt-0.5">
                {(result.interestRate * 100).toFixed(2)}% / thn
              </p>
            </div>
          </div>
        </div>

        {/* Rincian Perhitungan */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-4 text-sm">
          <h3 className="font-bold text-slate-800 flex items-center gap-2 border-b border-gray-300 pb-2">
            <Wallet className="w-4 h-4 text-blue-600" /> Rincian Total DP (TDP)
          </h3>
          <div className="space-y-2 text-slate-600">
            <div className="flex justify-between">
              <span>DP Murni ({result.dpPercent.toFixed(1)}%)</span>
              <span className="font-medium text-slate-800">{formatRupiah(result.dpAmount)}</span>
            </div>
            <div className="flex justify-between">
              <span>Biaya Admin & Fidusia</span>
              <span className="font-medium text-slate-800">{formatRupiah(result.adminFiducia)}</span>
            </div>
            <div className="flex justify-between">
              <span>Biaya Polis Asuransi</span>
              <span className="font-medium text-slate-800">{formatRupiah(result.polisFee)}</span>
            </div>
            {insurancePayment === 'cash' && (
              <div className="flex justify-between">
                <span>Premi Asuransi ({coverageType})</span>
                <span className="font-medium text-slate-800">
                  {formatRupiah(result.insuranceAmount)}
                </span>
              </div>
            )}
            {paymentType === 'ADDM' && (
              <div className="flex justify-between text-blue-700 font-medium">
                <span>Angsuran ke-1 (ADDM)</span>
                <span>{formatRupiah(result.installment)}</span>
              </div>
            )}
            <div className="flex justify-between pt-2 border-t border-gray-300 font-bold text-slate-900">
              <span>Total DP Dibayar</span>
              <span>{formatRupiah(result.totalDpBayar)}</span>
            </div>
          </div>

          <h3 className="font-bold text-slate-800 flex items-center gap-2 border-gray-300 border-b pb-2 pt-3">
            <ShieldCheck className="w-4 h-4 text-blue-600" /> Rincian Pokok Hutang
          </h3>
          <div className="space-y-2 text-slate-600">
            <div className="flex justify-between">
              <span>Pokok Hutang Murni (OTR - DP)</span>
              <span className="font-medium text-slate-800">
                {formatRupiah(result.pokokHutangMurni)}
              </span>
            </div>
            {insurancePayment === 'credit' && (
              <div className="flex justify-between">
                <span>Premi Asuransi ({coverageType})</span>
                <span className="font-medium text-slate-800">
                  {formatRupiah(result.insuranceAmount)}
                </span>
              </div>
            )}
            {includeAcp && (
              <div className="flex justify-between">
                <span>Premi ACP</span>
                <span className="font-medium text-slate-800">{formatRupiah(result.acpAmount)}</span>
              </div>
            )}
            <div className="flex justify-between pt-2 border-t border-gray-300 font-bold text-slate-900">
              <span>Total Pokok Hutang (PH)</span>
              <span>{formatRupiah(result.totalPokokHutang)}</span>
            </div>
            <div className="flex justify-between text-xs text-slate-500 pt-1">
              <span className="flex items-center gap-1">
                <Percent className="w-3 h-3" /> Total Bunga ({tenor} thn)
              </span>
              <span>
                {(result.interestRate * tenor * 100).toFixed(2)}% (
                {formatRupiah(result.totalBunga)})
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}