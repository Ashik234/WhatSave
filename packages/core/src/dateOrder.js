// Decide the date order of a WhatsApp export ONCE for the whole file.
//
// Exports write dates in the phone's locale: 25/03/2024 (day first),
// 3/15/24 (month first) or 2024-03-25 (year first). A single line like
// 03/04/2024 can't tell day from month, but the file as a whole usually can:
// one "25/…" proves day-first, one "…/15/…" proves month-first.
//
// Only real message lines count: date, time, then "Sender: " (the same shape
// parser.js matches). A line inside a multi-line message can start with a
// date too ("25/12/2024 works for me"); counting it could flip a whole
// month-first chat to day-first and corrupt every timestamp.

const MESSAGE_LINE =
  /^\[?(\d{1,4})[/-](\d{1,2})[/-](\d{1,4}),?\s\d{1,2}:\d{2}(?::\d{2})?(?:\s?[APap][Mm])?\]?\s(?:-\s)?[^:]+:\s/;

/**
 * @param {string} text Raw export text.
 * @returns {'DMY' | 'MDY' | 'YMD'} Defaults to 'DMY' when nothing decides it.
 */
export function detectDateOrder(text) {
  let firstOver12 = 0;
  let secondOver12 = 0;

  for (const line of String(text).replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const m = line.match(MESSAGE_LINE);
    if (!m) continue; // continuation line, or a system line without a sender
    if (m[1].length === 4) return 'YMD';
    if (Number(m[1]) > 12) firstOver12 += 1;
    if (Number(m[2]) > 12) secondOver12 += 1;
  }

  // In a real export only one of these is ever non-zero. If both are (a
  // malformed line slipped through), trust the larger count; ties -> DMY.
  if (secondOver12 > firstOver12) return 'MDY';
  return 'DMY';
}
