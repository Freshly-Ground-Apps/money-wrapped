/**
 * Shared formatting utilities for the application
 */

/**
 * Format a number value with the specified currency symbol
 * @param value - The numeric value to format
 * @param currency - The currency symbol (default: '£')
 * @returns Formatted currency string
 */
export function formatAmount(value: number | null | undefined, currency = '£'): string {
  if (value === null || value === undefined) return '';

  if (value < 0) {
    return `-${currency}${formatNumber(Math.abs(value))}`;
  } else {
    return `${currency}${formatNumber(value)}`;
  }
}

/**
 * Format a number with thousands separators
 * @param value - The numeric value to format
 * @returns Formatted number string
 */
export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined) return '';
  
  // Strip any non-numeric characters (currency symbols, whitespace)
  const n = Number(String(value).replace(/[^0-9.-]+/g, ''));
  if (!Number.isFinite(n)) return String(value);
  
  return n.toLocaleString();
}
