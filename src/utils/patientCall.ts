/**
 * Formats the Thai clinic nurse queue call for a patient without duplicating "คุณ".
 * Example:
 * - "คุณธนกฤต" -> "คุณธนกฤต เชิญเข้าห้องตรวจค่ะ"
 * - "ธนกฤต"     -> "คุณธนกฤต เชิญเข้าห้องตรวจค่ะ"
 */
export function formatNurseCall(displayName?: string | null): string {
  const trimmed = (displayName ?? '').trim();
  if (!trimmed) {
    return 'เชิญเข้าห้องตรวจค่ะ';
  }

  const normalizedName = trimmed.startsWith('คุณ')
    ? `คุณ${trimmed.slice('คุณ'.length).trim()}`
    : `คุณ${trimmed}`;

  return `${normalizedName} เชิญเข้าห้องตรวจค่ะ`;
}
