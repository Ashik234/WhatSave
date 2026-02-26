import JSZip from 'jszip';

const COLORS = ['#e542a3', '#1f7aec', '#d44638', '#2ecc71', '#f39c12', '#9b59b6', '#3498db', '#1abc9c'];
const colorMap = {};

export async function parseChat(file, myName) {
  let rawText = '';

  if (file.name.toLowerCase().endsWith('.zip')) {
    const zip = new JSZip();
    const contents = await zip.loadAsync(file);
    const chatFile = Object.keys(contents.files).find(
      (n) => n.toLowerCase().endsWith('.txt') && !n.startsWith('__MACOSX')
    );

    if (!chatFile) {
      throw new Error('No .txt file found in ZIP');
    }

    rawText = await contents.files[chatFile].async('string');
  } else {
    rawText = await readFile(file);
  }

  return parseChatData(rawText, myName, file.name);
}

function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result || '');
    reader.onerror = () => reject(new Error('Unable to read file'));
    reader.readAsText(file, 'utf-8');
  });
}

function parseChatData(text, myName, filename) {
  const messages = [];
  let messageOnlyCount = 0;
  let mediaCount = 0;
  const senderStats = {};

  const lines = text.split(/\r?\n/);
  const regex = /^\[?(\d{1,4}[/-]\d{1,2}[/-]\d{1,4},?\s\d{1,2}:\d{2}(?::\d{2})?(?:\s?[APap][Mm])?)\]?\s(?:-\s)?([^:]+):\s(.*)$/;

  let lastDate = '';
  let lastMessageRef = null;

  lines.forEach((line, idx) => {
    const match = line.match(regex);

    if (match) {
      const rawTime = match[1].trim();
      const sender = match[2].trim();
      let content = match[3] || '';
      const dateStr = extractDatePart(rawTime);

      if (dateStr && dateStr !== lastDate) {
        messages.push({ type: 'date', content: dateStr, id: `sys-${idx}` });
        lastDate = dateStr;
      }

      if (/^<media omitted>$/i.test(content.trim())) {
        content = '[Media omitted]';
        mediaCount++;
      }

      senderStats[sender] = (senderStats[sender] || 0) + 1;
      messageOnlyCount++;

      // Parse timestamp for filtering
      const timestamp = parseMessageTimestamp(rawTime);

      // Check if message has media
      const hasMedia = /\[Media omitted\]/i.test(content) || 
                       /\.(jpg|jpeg|png|gif|mp4|pdf|doc|docx|zip|rar)$/i.test(content);

      const message = {
        type: 'msg',
        id: idx,
        time: extractTimePart(rawTime),
        sender,
        content,
        isMe: isMeSender(sender, myName),
        timestamp: timestamp, // Add timestamp for date filtering
        hasMedia: hasMedia // Add media flag for media filtering
      };

      messages.push(message);
      lastMessageRef = message;
      return;
    }

    if (lastMessageRef) {
      lastMessageRef.content += `\n${line}`;
    }
  });

  const cleanName = filename.replace(/(_chat\.txt|WhatsApp Chat with |\.\w+$)/g, '').trim() || 'Chat History';

  return {
    messages,
    stats: {
      total: messageOnlyCount,
      media: mediaCount,
      senders: senderStats
    },
    chatName: cleanName
  };
}

function parseMessageTimestamp(rawTime) {
  // Parse date and time from WhatsApp format
  const dateMatch = rawTime.match(/^(\d{1,4})[/-](\d{1,2})[/-](\d{1,4})/);
  const timeMatch = rawTime.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s?([APap][Mm]))?/);
  
  if (!dateMatch || !timeMatch) return null;

  let [, part1, part2, part3] = dateMatch;
  let [, hours, minutes, seconds, meridiem] = timeMatch;

  // Determine date format (assume DMY for most locales, MDY for US)
  let day, month, year;
  
  if (part1.length === 4) {
    // YMD format
    year = parseInt(part1);
    month = parseInt(part2);
    day = parseInt(part3);
  } else if (parseInt(part1) > 12) {
    // DMY format (day > 12)
    day = parseInt(part1);
    month = parseInt(part2);
    year = parseInt(part3);
  } else if (parseInt(part2) > 12) {
    // MDY format (month > 12 impossible, so this is day)
    month = parseInt(part1);
    day = parseInt(part2);
    year = parseInt(part3);
  } else {
    // Ambiguous, assume DMY (most common)
    day = parseInt(part1);
    month = parseInt(part2);
    year = parseInt(part3);
  }

  // Normalize year
  if (year < 100) {
    year = year >= 70 ? year + 1900 : year + 2000;
  }

  // Convert 12-hour to 24-hour if needed
  let hour = parseInt(hours);
  if (meridiem) {
    const isPM = meridiem.toLowerCase() === 'pm';
    if (isPM && hour !== 12) hour += 12;
    if (!isPM && hour === 12) hour = 0;
  }

  const minute = parseInt(minutes);
  const second = seconds ? parseInt(seconds) : 0;

  try {
    return new Date(year, month - 1, day, hour, minute, second).getTime();
  } catch {
    return null;
  }
}

function extractDatePart(rawTime) {
  return rawTime.match(/^\d{1,4}[/-]\d{1,2}[/-]\d{1,4}/)?.[0] || '';
}

function extractTimePart(rawTime) {
  return rawTime.match(/\d{1,2}:\d{2}(?::\d{2})?\s?(?:[APap][Mm])?/)?.[0] || rawTime;
}

function isMeSender(sender, myName) {
  return sender.toLowerCase() === myName.toLowerCase() || sender === 'You';
}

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
