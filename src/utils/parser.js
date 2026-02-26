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

      const message = {
        type: 'msg',
        id: idx,
        time: extractTimePart(rawTime),
        sender,
        content,
        isMe: isMeSender(sender, myName)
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
