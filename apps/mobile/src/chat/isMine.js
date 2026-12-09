// Which side of the chat a message goes on.
//
// An export doesn't say who exported it. iPhone exports call the exporter
// "You"; Android exports use their display name, which the user picks once
// in chat info (chats.my_name). Compared ignoring case, because the name typed
// in the app might not match the export's capitalization.
export function isMine(sender, myName) {
  if (!sender) return false;
  if (sender === 'You') return true;
  const me = String(myName ?? '').trim();
  return me !== '' && sender.trim().toLowerCase() === me.toLowerCase();
}
