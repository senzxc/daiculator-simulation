import { supabase } from '@/lib/supabase';
import HomeClient from '@/components/HomeClient';
import { cacheLife } from 'next/cache';

async function getHomeData() {
  'use cache';
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });

  const [
    regionsResult,
    vehiclesResult,
    pricesResult,
    interestRatesResult,
    insuranceRatesResult,
    settingsResult,
  ] = await Promise.all([
    supabase.from('regions').select('id, code, name, ojk_zone').order('id'),
    supabase.from('vehicles').select('id, type_name, kind_name, category').order('id'),
    supabase.from('vehicle_prices').select('id, vehicle_id, region_id, otr_price'),
    supabase
      .from('interest_rates')
      .select('id, category, package_code, tier_code, payment_type, tenor, dp_bracket, rate'),
    supabase
      .from('insurance_rates')
      .select('id, category, min_otr, max_otr, tenor, coverage_type, rate'),
    supabase.from('app_settings').select('key, value'),
  ]);

  const failedQuery = [
    { table: 'regions', error: regionsResult.error },
    { table: 'vehicles', error: vehiclesResult.error },
    { table: 'vehicle_prices', error: pricesResult.error },
    { table: 'interest_rates', error: interestRatesResult.error },
    { table: 'insurance_rates', error: insuranceRatesResult.error },
    { table: 'app_settings', error: settingsResult.error },
  ].find((query) => query.error);

  if (failedQuery?.error) {
    throw new Error(
      `Failed to load "${failedQuery.table}" from Supabase: ${failedQuery.error.message}`
    );
  }

  const settings: Record<string, number> = {};
  settingsResult.data?.forEach((item) => {
    settings[item.key] = Number(item.value);
  });

  return {
    regions: regionsResult.data ?? [],
    vehicles: vehiclesResult.data ?? [],
    prices: pricesResult.data ?? [],
    interestRates: interestRatesResult.data ?? [],
    insuranceRates: insuranceRatesResult.data ?? [],
    settings,
  };
}

export default async function HomePage() {
  const {
    regions,
    vehicles,
    prices,
    interestRates,
    insuranceRates,
    settings,
  } = await getHomeData();

  return (
    <HomeClient
      initialRegions={regions}
      initialVehicles={vehicles}
      initialPrices={prices}
      initialInterestRates={interestRates}
      initialInsuranceRates={insuranceRates}
      initialSettings={settings}
    />
  );
}