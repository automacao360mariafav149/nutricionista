
/**
 * Timezone utilities for Brazilian timezone (UTC-4)
 * No daylight saving time adjustments
 */

const BRAZIL_TIMEZONE_OFFSET = -4; // UTC-4 hours

/**
 * Get current date in Brazilian timezone (UTC-4)
 * Returns date in YYYY-MM-DD format
 */
export function getCurrentDateInTimezone(): string {
  const now = new Date();
  // Converter para UTC-4 (Brazil timezone)
  const brazilTime = new Date(now.getTime() + (BRAZIL_TIMEZONE_OFFSET * 3600000));
  
  return brazilTime.toISOString().split('T')[0];
}

/**
 * Get current time in Brazilian timezone (UTC-4)
 * Returns time in HH:MM:SS format
 */
export function getCurrentTimeInTimezone(): string {
  const now = new Date();
  const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
  const brazilTime = new Date(utc + (BRAZIL_TIMEZONE_OFFSET * 3600000));
  
  return brazilTime.toTimeString().split(' ')[0];
}

/**
 * Format date for database operations in Brazilian timezone
 */
export function formatDateForDatabase(date?: Date): string {
  if (!date) {
    return getCurrentDateInTimezone();
  }
  
  const utc = date.getTime() + (date.getTimezoneOffset() * 60000);
  const brazilTime = new Date(utc + (BRAZIL_TIMEZONE_OFFSET * 3600000));
  
  return brazilTime.toISOString().split('T')[0];
}

/**
 * Get start and end of day in Brazilian timezone for database queries
 */
export function getDayBoundariesInTimezone(date?: string) {
  const targetDate = date || getCurrentDateInTimezone();
  
  // Start of day: 00:00:00 in Brazil timezone
  const startOfDay = `${targetDate}T00:00:00`;
  
  // End of day: 23:59:59 in Brazil timezone  
  const endOfDay = `${targetDate}T23:59:59`;
  
  return { startOfDay, endOfDay };
}

/**
 * Check if a date string (ISO format) is today in Brazilian timezone
 */
export function isTodayInTimezone(dateStr: string): boolean {
  const today = getCurrentDateInTimezone();
  const dateOnly = dateStr.split('T')[0];
  return dateOnly === today;
}

/**
 * Check if a date string is in current week in Brazilian timezone
 */
export function isThisWeekInTimezone(dateStr: string): boolean {
  const date = new Date(dateStr);
  const today = new Date();
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - today.getDay() + 1); // Monday
  startOfWeek.setHours(0, 0, 0, 0);
  
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6); // Sunday
  endOfWeek.setHours(23, 59, 59, 999);
  
  return date >= startOfWeek && date <= endOfWeek;
}

/**
 * Check if a date string is in current month in Brazilian timezone
 */
export function isThisMonthInTimezone(dateStr: string): boolean {
  const date = new Date(dateStr);
  const today = new Date();
  return date.getMonth() === today.getMonth() && date.getFullYear() === today.getFullYear();
}
