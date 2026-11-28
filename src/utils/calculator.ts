import { SimulationResult } from '@/types/credit';

interface CalcParams {
  otrPrice: number;
  dpInput: number;
  dpMode: 'percent' | 'nominal';
  tenor: number; // 1 - 5 tahun
  paymentType: 'ADDM' | 'ADDB';
  interestRate: number; // desimal, misal 0.0695
  insuranceRate: number; // desimal, misal 0.08944
  insurancePayment: 'cash' | 'credit'; // dibayar di awal atau masuk pokok hutang
  adminFiducia: number;
  polisFee: number;
  acpRate: number;
  includeAcp: boolean;
}

export function calculateCredit(params: CalcParams): SimulationResult {
  const {
    otrPrice,
    dpInput,
    dpMode,
    tenor,
    paymentType,
    interestRate,
    insuranceRate,
    insurancePayment,
    adminFiducia,
    polisFee,
    acpRate,
    includeAcp,
  } = params;

  // 1. Hitung DP Murni & Persentase DP
  const dpAmount =
    dpMode === 'percent'
      ? Math.round((otrPrice * dpInput) / 100)
      : dpInput;
  const dpPercent = otrPrice > 0 ? (dpAmount / otrPrice) * 100 : 0;

  // 2. Pokok Hutang Murni
  const pokokHutangMurni = Math.max(0, otrPrice - dpAmount);

  // 3. Premi Asuransi Kendaraan & ACP
  const insuranceAmount = Math.round(otrPrice * insuranceRate);
  const acpAmount = includeAcp ? Math.round(pokokHutangMurni * acpRate) : 0;

  // 4. Total Pokok Hutang (PH)
  const insuranceInCredit = insurancePayment === 'credit' ? insuranceAmount : 0;
  const totalPokokHutang = pokokHutangMurni + insuranceInCredit + acpAmount;

  // 5. Bunga & Angsuran per Bulan (Flat Rate)
  const months = tenor * 12;
  const totalBunga = Math.round(totalPokokHutang * interestRate * tenor);
  const totalHutang = totalPokokHutang + totalBunga;
  const installment = months > 0 ? Math.ceil(totalHutang / months / 1000) * 1000 : 0;

  // 6. Total DP (TDP) yang dibayar di awal
  // Jika ADDM (Angsuran Dibayar Di Muka), angsuran ke-1 masuk ke TDP
  const firstInstallmentInDp = paymentType === 'ADDM' ? installment : 0;
  const insuranceInDp = insurancePayment === 'cash' ? insuranceAmount : 0;

  const totalDpBayar =
    dpAmount + adminFiducia + polisFee + insuranceInDp + firstInstallmentInDp;

  return {
    otrPrice,
    dpPercent,
    dpAmount,
    pokokHutangMurni,
    insuranceAmount,
    acpAmount,
    totalPokokHutang,
    interestRate,
    totalBunga,
    totalHutang,
    installment,
    adminFiducia,
    polisFee,
    totalDpBayar,
  };
}

export function formatRupiah(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}