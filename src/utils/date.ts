/**
 * Format tanggal standar Indonesia (misal: "Sabtu, 24 Oktober 2026")
 */
export const formatDate = (dateString: string | Date | undefined): string => {
  if (!dateString) return '-';
  try {
    const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
    if (isNaN(date.getTime())) return String(dateString);

    return new Intl.DateTimeFormat('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    return String(dateString);
  }
};

/**
 * Format tanggal ringkas (misal: "24 Okt 2026")
 */
export const formatDateShort = (dateString: string | Date | undefined): string => {
  if (!dateString) return '-';
  try {
    const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
    if (isNaN(date.getTime())) return String(dateString);

    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    return String(dateString);
  }
};

/**
 * Format jam (misal: "19:30 WIB")
 */
export const formatTime = (timeString: string | undefined): string => {
  if (!timeString) return '';
  const clean = timeString.slice(0, 5);
  return `${clean} WIB`;
};
