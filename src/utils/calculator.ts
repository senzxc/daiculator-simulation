import { SimulationResult } from '@/types/credit';

interface CalcParams {
  otrPrice: number;
  dpInput: number;
  dpMode: 'percent' | 'nominal';
  tenor: number; // 1 - 5 tahun
  paymentType: 'ADDM' | 'ADDB';
  interestRate: number; // desimal, misal 0.077
  insuranceRate: number; // desimal, misal 0.0561
  insurancePayment: 'cash' | 'credit';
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

  // 2. Pokok Hutang Murni & Asuransi
  const pokokHutangMurni = Math.max(0, otrPrice - dpAmount);
  const insuranceAmount = Math.round(otrPrice * insuranceRate);
  const insuranceInCredit = insurancePayment === 'credit' ? insuranceAmount : 0;

  // 3. Hitung Baseline Non-ACP terlebih dahulu (sesuai rumus Excel ACC)
  const phNonAcp = pokokHutangMurni + insuranceInCredit;
  const bungaNonAcp = Math.round(phNonAcp * interestRate * tenor);
  const totalHutangNonAcp = phNonAcp + bungaNonAcp;

  // 4. Premi ACP dihitung dari Total Hutang Non-ACP (274.726.342 x 1.69% = 4.642.875)
  const acpAmount = includeAcp ? Math.round(totalHutangNonAcp * acpRate) : 0;

  // 5. Total Pokok Hutang, Bunga Akhir & Angsuran (Pembulatan ke ribuan terdekat)
  const totalPokokHutang = phNonAcp + acpAmount;
  const totalBunga = Math.round(totalPokokHutang * interestRate * tenor);
  const totalHutang = totalPokokHutang + totalBunga;
  const months = tenor * 12;
  const installment = months > 0 ? Math.round(totalHutang / months / 1000) * 1000 : 0;

  // 6. Total DP (TDP) yang dibayar di awal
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