const COLORS = ['#e542a3', '#1f7aec', '#d44638', '#2ecc71', '#f39c12', '#9b59b6', '#3498db', '#1abc9c'];
const colorMap = {};

export function getColor(name) {
  if (!colorMap[name]) {
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    colorMap[name] = COLORS[Math.abs(hash) % COLORS.length];
  }
  return colorMap[name];
}

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function formatMessageContent(text, searchQuery = '', isHighlighted = false) {
  const escaped = escapeHtml(text || '');
  
  let formatted = escaped
    .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer" class="text-blue-400 hover:text-blue-300 underline">$1</a>')
    .replace(/\*(.*?)\*/g, '<strong>$1</strong>');

  if (searchQuery && searchQuery.trim().length >= 2) {
    const regex = new RegExp(`(${escapeRegExp(searchQuery.trim())})`, 'gi');
    const hlClass = isHighlighted ? 'hl focus' : 'hl';
    formatted = formatted.replace(regex, `<span class="${hlClass}">$1</span>`);
  }

  return formatted;
}

export function parseExportDateLabel(label) {
  const rawParts = (label || '').split(/[/-]/).map((part) => part.trim());
  if (rawParts.length !== 3) return null;

  const [aRaw, bRaw, cRaw] = rawParts;
  const a = parseInt(aRaw, 10);
  const b = parseInt(bRaw, 10);
  const c = parseInt(cRaw, 10);
  if ([a, b, c].some((n) => Number.isNaN(n))) return null;

  // Assume DMY format (most common)
  const year = normalizeYear(c);
  const month = b;
  const day = a;

  return createDateStrict(year, month, day);
}

function normalizeYear(year) {
  if (year >= 100) return year;
  return year >= 70 ? year + 1900 : year + 2000;
}

function createDateStrict(year, month, day) {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  date.setHours(0, 0, 0, 0);
  return date;
}
