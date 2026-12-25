import type { IconName } from './icons'

/**
 * The Craftwork icon for every module the dashboard navigates to (and the
 * Android-only modules shown on the Users page permission switches).
 *
 * Icons are one line set in one colour; the active or hovered state, not a
 * per-module hue, is what draws the eye. Report pages reuse the icon of the
 * thing they report on where that reads clearer than a generic chart.
 */
export const moduleIcons: Record<string, IconName> = {
  dashboard: 'dashboard',
  pos: 'pos',
  offline_orders: 'offline_orders',

  orders: 'orders',
  purchases: 'purchases',
  product_returns: 'product_returns',
  shifts: 'shifts',

  products: 'products',
  categories: 'categories',
  units: 'units',
  inventory_counts: 'inventory_counts',
  stock_adjustments: 'stock_adjustments',
  stock_movements: 'stock_movements',
  warehouses: 'warehouses',
  warehouse_stocks: 'warehouse_stocks',
  stock_transfers: 'stock_transfers',

  vehicles: 'vehicles',
  mechanics: 'mechanics',
  work_orders: 'work_orders',
  service_history: 'service_history',
  service_packages: 'service_packages',
  bookings: 'bookings',

  tables: 'tables',
  waiters: 'waiters',
  kitchen_display: 'kitchen_display',

  customers: 'customers',
  suppliers: 'suppliers',
  staff: 'staff',

  expenses: 'expenses',
  bank_accounts: 'bank_accounts',
  bank_ledgers: 'bank_ledgers',

  reports: 'reports',
  sales_report: 'sales_report',
  sales_items_report: 'sales_items_report',
  payment_report: 'payment_report',
  expense_report: 'expense_report',
  stock_report: 'stock_report',
  low_stock_report: 'low_stock_report',
  shift_report: 'shift_report',
  sales_chart: 'sales_chart',
  expense_chart: 'expense_chart',

  backup_center: 'backup_center',
  import_master_data: 'import_master_data',
  settings: 'settings',
}

export const fallbackModuleIcon: IconName = 'fallback'

export function getModuleIcon(key: string): IconName {
  return moduleIcons[key] || fallbackModuleIcon
}
