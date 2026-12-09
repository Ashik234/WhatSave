// Decide the date order of a WhatsApp export ONCE for the whole file.
//
// Exports write dates in the phone's locale: 25/03/2024 (day first),
// 3/15/24 (month first) or 2024-03-25 (year first). A single line like
// 03/04/2024 can't tell day from month, but the file as a whole usually can:
// one "25/…" proves day-first, one "…/15/…" proves month-first.

const MESSAGE_DATE = /^\[?(\d{1,4})[/-](\d{1,2})[/-](\d{1,4}),?\s/;

/**
 * @param {string} text Raw export text.
 * @returns {'DMY' | 'MDY' | 'YMD'} Defaults to 'DMY' when nothing decides it.
 */
export function detectDateOrder(text) {
  let firstOver12 = false;
  let secondOver12 = false;

  for (const line of String(text).replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const m = line.match(MESSAGE_DATE);
    if (!m) continue; // continuation line of a multi-line message
    if (m[1].length === 4) return 'YMD';
    if (Number(m[1]) > 12) firstOver12 = true;
    if (Number(m[2]) > 12) secondOver12 = true;
  }

  if (firstOver12) return 'DMY';
  if (secondOver12) return 'MDY';
  return 'DMY';
}
