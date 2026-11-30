export interface Region {
  id: number;
  code: string;
  name: string;
  ojk_zone: number;
}

export interface Vehicle {
  id: number;
  type_name: string;
  kind_name: string;
  category: 'passenger' | 'commercial' | 'truck';
}

export interface VehiclePrice {
  id: number;
  vehicle_id: number;
  region_id: number;
  otr_price: number;
}

export interface InterestRate {
  id: number;
  category: string;
  package_code: string;
  tier_code: string;
  payment_type: 'ADDM' | 'ADDB';
  tenor: number;
  dp_bracket: 'dp_20' | 'dp_25' | 'dp_30';
  rate: number;
}

export interface InsuranceRate {
  id: number;
  category: 'passenger' | 'commercial' | 'truck';
  min_otr: number;
  max_otr: number;
  tenor: number;
  coverage_type: string;
  rate: number;
}

export interface SimulationResult {
  otrPrice: number;
  dpPercent: number;
  dpAmount: number;
  pokokHutangMurni: number;
  insuranceAmount: number;
  acpAmount: number;
  totalPokokHutang: number;
  interestRate: number;
  totalBunga: number;
  totalHutang: number;
  installment: number;
  adminFiducia: number;
  polisFee: number;
  totalDpBayar: number;
}