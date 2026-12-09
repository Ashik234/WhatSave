import JSZip from 'jszip';
import { detectDateOrder } from './dateOrder.js';

// Bump when parsing output changes in a way stored data should be redone for.
// 2: one date order per file (detectDateOrder), leading BOM stripped.
export const PARSER_VERSION = 2;

const COLORS = ['#e542a3', '#1f7aec', '#d44638', '#2ecc71', '#f39c12', '#9b59b6', '#3498db', '#1abc9c'];
const colorMap = {};

export async function parseChat(file, myName, onProgress) {
  let rawText = '';
  let mediaFiles = {};

  if (file.name.toLowerCase().endsWith('.zip')) {
    onProgress?.(10, 'Loading ZIP file...');
    const zip = new JSZip();
    const contents = await zip.loadAsync(file);
    
    onProgress?.(20, 'Finding chat file...');
    // Find the chat text file
    const chatFile = Object.keys(contents.files).find(
      (n) => n.toLowerCase().endsWith('.txt') && !n.startsWith('__MACOSX')
    );

    if (!chatFile) {
      throw new Error('No .txt file found in ZIP');
    }

    onProgress?.(30, 'Reading chat messages...');
    rawText = await contents.files[chatFile].async('string');

    // Extract all media files
    onProgress?.(40, 'Extracting media files...');
    const mediaExtensions = [
      // Images
      '.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.tiff', '.tif', '.heic', '.heif',
      // Videos
      '.mp4', '.mov', '.avi', '.mkv', '.webm', '.m4v', '.3gp',
      // Documents
      '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.rtf', '.odt', '.ods', '.odp',
      // Archives
      '.zip', '.rar', '.7z', '.tar', '.gz',
      // Audio
      '.mp3', '.m4a', '.wav', '.aac', '.ogg', '.opus', '.flac',
      // Contacts & Calendar
      '.vcf', '.vcard', '.ics',
      // Other
      '.csv', '.json', '.xml'
    ];
    
    const mediaFilesList = Object.keys(contents.files).filter(filename => {
      const file = contents.files[filename];
      if (file.dir || filename.startsWith('__MACOSX') || filename.startsWith('.')) return false;
      const ext = filename.toLowerCase().substring(filename.lastIndexOf('.'));
      return mediaExtensions.includes(ext);
    });

    const totalMedia = mediaFilesList.length;
    
    for (let i = 0; i < mediaFilesList.length; i++) {
      const filename = mediaFilesList[i];
      const file = contents.files[filename];
      const ext = filename.toLowerCase().substring(filename.lastIndexOf('.'));
      
      // Update progress for media extraction (40% to 70%)
      const mediaProgress = 40 + Math.floor((i / totalMedia) * 30);
      onProgress?.(mediaProgress, `Extracting media (${i + 1}/${totalMedia})...`);
      
      try {
        // Get just the filename without path
        const basename = filename.split('/').pop();
        
        // For images (including iPhone formats)
        if (['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.tiff', '.tif', '.heic', '.heif'].includes(ext)) {
          const blob = await file.async('blob');
          mediaFiles[basename] = {
            url: URL.createObjectURL(blob),
            type: 'image',
            filename: basename
          };
        } 
        // For videos (including iPhone formats)
        else if (['.mp4', '.mov', '.avi', '.mkv', '.webm', '.m4v', '.3gp'].includes(ext)) {
          const blob = await file.async('blob');
          mediaFiles[basename] = {
            url: URL.createObjectURL(blob),
            type: 'video',
            filename: basename
          };
        }
        // For audio files
        else if (['.mp3', '.m4a', '.wav', '.aac', '.ogg', '.opus', '.flac'].includes(ext)) {
          const blob = await file.async('blob');
          mediaFiles[basename] = {
            url: URL.createObjectURL(blob),
            type: 'audio',
            filename: basename
          };
        }
        // For PDFs
        else if (ext === '.pdf') {
          const blob = await file.async('blob');
          mediaFiles[basename] = {
            url: URL.createObjectURL(blob),
            type: 'file',
            filename: basename,
            size: file._data?.uncompressedSize || 0
          };
        }
        // For other files (docs, vcf, etc.)
        else {
          const blob = await file.async('blob');
          mediaFiles[basename] = {
            url: URL.createObjectURL(blob),
            type: 'file',
            filename: basename,
            size: file._data?.uncompressedSize || 0
          };
        }
      } catch (error) {
        console.warn(`Failed to load media file: ${filename}`, error);
      }
    }
  } else {
    onProgress?.(20, 'Reading text file...');
    rawText = await readFile(file);
  }

  onProgress?.(70, 'Parsing messages...');
  const result = parseChatData(rawText, myName, file.name, mediaFiles);
  
  onProgress?.(100, 'Complete!');
  return result;
}

function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result || '');
    reader.onerror = () => reject(new Error('Unable to read file'));
    reader.readAsText(file, 'utf-8');
  });
}

/**
 * Platform-neutral parser: raw WhatsApp export text -> { messages, stats, chatName }.
 * No FileReader / Blob / DOM, so it runs on web, React Native and Node.
 * parseChat() above is the web wrapper that reads a File / ZIP first.
 */
export function parseChatText(text, myName = '', filename = 'Chat', mediaFiles = {}, options = {}) {
  return parseChatData(text, myName, filename, mediaFiles, options);
}

function parseChatData(text, myName, filename, mediaFiles = {}, options = {}) {
  // Some exports start with a byte-order mark, which would stop the first
  // line from matching the message pattern.
  text = String(text).replace(/^\uFEFF/, '');
  const dateOrder = options.dateOrder || detectDateOrder(text);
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

      // Check for media omitted
      if (/^<media omitted>$/i.test(content.trim())) {
        content = '[Media omitted]';
        mediaCount++;
      }

      // Check for file attachments
      // Pattern 1: "IMG-20230706-WA0073.jpg (file attached)"
      // Pattern 2: "IMG-20230706-WA0073.jpg"
      let mediaFile = null;
      let mediaType = null;
      let attachedFilename = null;

      // First check for "(file attached)" pattern
      const fileAttachmentMatch = content.match(/^(.+?)\s*\(file attached\)$/i);
      if (fileAttachmentMatch) {
        attachedFilename = fileAttachmentMatch[1].trim();
      } else {
        // Check if the entire content is just a filename with media extension
        const mediaExtensions = /\.(jpg|jpeg|png|gif|webp|bmp|tiff|tif|heic|heif|mp4|mov|avi|mkv|webm|m4v|3gp|mp3|m4a|wav|aac|ogg|opus|flac|pdf|doc|docx|xls|xlsx|ppt|pptx|txt|rtf|odt|ods|odp|zip|rar|7z|tar|gz|vcf|vcard|ics|csv|json|xml)$/i;
        if (mediaExtensions.test(content.trim()) && !content.includes(' ')) {
          attachedFilename = content.trim();
        }
      }

      if (attachedFilename) {
        // Check if we have this file in our media files
        if (mediaFiles[attachedFilename]) {
          mediaFile = mediaFiles[attachedFilename];
          mediaType = mediaFile.type;
          mediaCount++;
        } else {
          // File mentioned but not found in ZIP
          content = `📎 ${attachedFilename}`;
          mediaCount++;
        }
      }

      senderStats[sender] = (senderStats[sender] || 0) + 1;
      messageOnlyCount++;

      // Parse timestamp for filtering
      const timestamp = parseMessageTimestamp(rawTime, dateOrder);

      // Check if message has media
      const hasMedia = /\[Media omitted\]/i.test(content) || 
                       attachedFilename !== null ||
                       /\.(jpg|jpeg|png|gif|webp|bmp|tiff|tif|heic|heif|mp4|mov|avi|mkv|webm|m4v|3gp|mp3|m4a|wav|aac|ogg|opus|flac|pdf|doc|docx|xls|xlsx|ppt|pptx|vcf|vcard|ics|zip|rar|7z|tar|gz)$/i.test(content);

      // Extract links from content
      const urlRegex = /(https?:\/\/[^\s<]+)/g;
      const links = content.match(urlRegex) || [];

      const message = {
        type: 'msg',
        id: idx,
        time: extractTimePart(rawTime),
        sender,
        content,
        isMe: isMeSender(sender, myName),
        timestamp: timestamp,
        hasMedia: hasMedia,
        mediaFile: mediaFile, // Add media file data
        mediaType: mediaType,  // Add media type
        links: links // Add extracted links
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
    chatName: cleanName,
    dateOrder
  };
}

function parseMessageTimestamp(rawTime, dateOrder) {
  // Parse date and time from WhatsApp format
  const dateMatch = rawTime.match(/^(\d{1,4})[/-](\d{1,2})[/-](\d{1,4})/);
  const timeMatch = rawTime.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s?([APap][Mm]))?/);
  
  if (!dateMatch || !timeMatch) return null;

  let [, part1, part2, part3] = dateMatch;
  let [, hours, minutes, seconds, meridiem] = timeMatch;

  // One order for the whole file (see detectDateOrder) instead of guessing
  // per line, which mixed up ambiguous dates like 3/4/24 in month-first exports.
  let day, month, year;

  if (dateOrder === 'YMD' || part1.length === 4) {
    year = parseInt(part1);
    month = parseInt(part2);
    day = parseInt(part3);
  } else if (dateOrder === 'MDY') {
    month = parseInt(part1);
    day = parseInt(part2);
    year = parseInt(part3);
  } else {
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
