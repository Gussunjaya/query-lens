import type { DemoDatasetId, DemoDatasetMeta } from './types';

export const DEMO_DATASETS: DemoDatasetMeta[] = [
  {
    id: 'cafe-retail-id',
    fileName: 'cafe-retail-id.csv',
    filePath: '/samples/cafe-retail-id.csv',
    currencyHint: 'IDR',
    rowEstimate: 320,
    colCount: 11,
    title: {
      en: 'Indonesian Cafe & Retail',
      id: 'Kafe & Ritel Indonesia',
    },
    subtitle: {
      en: 'Daily POS sales across Jakarta, Bandung, Surabaya, and Bali branches with IDR pricing, COGS, and ratings.',
      id: 'Penjualan POS harian cabang Jakarta, Bandung, Surabaya, dan Bali dengan harga IDR, HPP, dan rating.',
    },
    domainTag: {
      en: 'F&B · IDR',
      id: 'F&B · IDR',
    },
  },
  {
    id: 'ecommerce-global',
    fileName: 'ecommerce-global.csv',
    filePath: '/samples/ecommerce-global.csv',
    currencyHint: 'USD',
    rowEstimate: 320,
    colCount: 11,
    title: {
      en: 'Global E-Commerce',
      id: 'E-Commerce Global',
    },
    subtitle: {
      en: 'Multi-region USD orders with product categories, acquisition channels, discounts, profit, and fulfillment status.',
      id: 'Pesanan USD lintas wilayah dengan kategori produk, kanal penjualan, diskon, laba, dan status pengiriman.',
    },
    domainTag: {
      en: 'Retail · USD',
      id: 'Ritel · USD',
    },
  },
  {
    id: 'bali-tourism-ops',
    fileName: 'bali-tourism-ops.csv',
    filePath: '/samples/bali-tourism-ops.csv',
    currencyHint: 'IDR',
    rowEstimate: 300,
    colCount: 12,
    title: {
      en: 'Bali Tourism & Bookings',
      id: 'Pariwisata & Reservasi Bali',
    },
    subtitle: {
      en: 'Hospitality bookings across Canggu, Ubud, Seminyak, and Uluwatu with ADR, nights, nationalities, and reviews.',
      id: 'Reservasi akomodasi di Canggu, Ubud, Seminyak, dan Uluwatu dengan ADR, malam, asal tamu, dan ulasan.',
    },
    domainTag: {
      en: 'Travel · IDR',
      id: 'Travel · IDR',
    },
  },
];

export function getDemoDatasetById(id: DemoDatasetId): DemoDatasetMeta {
  const found = DEMO_DATASETS.find((item) => item.id === id);
  if (!found) {
    throw new Error(`Unknown demo dataset id: ${id}`);
  }
  return found;
}
