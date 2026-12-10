// Links list query: the messages of one chat that contain a link.
//
// There is no links table. The importer already sets has_link = 1 on every
// message whose text has a URL (core's parser fills msg.links), so this
// query only picks those rows; src/chat/links.js then pulls the URLs out of
// the text with the same tokenizer the bubbles use. One link rule, one
// place. See docs/mobile/notes/16-one-link-rule.md.

// Newest message first, like the chat screen read from the bottom.
export async function listLinkMessages(db, chatId) {
  const rows = await db.getAllAsync(
    `SELECT seq, sender, content, ts FROM messages
     WHERE chat_id = ? AND has_link = 1
     ORDER BY seq DESC`,
    [chatId],
  );
  return rows.map((r) => ({ seq: r.seq, sender: r.sender, content: r.content, ts: r.ts }));
}
