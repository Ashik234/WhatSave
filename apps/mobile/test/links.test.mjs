import test from 'node:test';
import assert from 'node:assert/strict';
import { tokenizeMessage } from '@whatsave/core';
import { openTestDb } from './helpers/nodeDb.mjs';
import { initDb } from '../src/db/schema.js';
import * as chats from '../src/db/chats.js';
import { insertMessages } from '../src/db/messages.js';
import { listLinkMessages } from '../src/db/links.js';
import { extractLinks, groupByMonth, monthTitle, domainOf } from '../src/chat/links.js';

const msg = (seq, content, ts, hasLink = true) => ({
  seq, kind: 'msg', sender: seq % 2 ? 'A' : 'B', content, timeLabel: '10:00', ts,
  mediaPath: null, mediaType: null, hasLink, hasMedia: false,
});

test('listLinkMessages: only has_link rows of this chat, newest seq first', async () => {
  const db = openTestDb(); await initDb(db);
  const chat = await chats.createChat(db, { sourceFilename: 'g' });
  await insertMessages(db, chat, [
    msg(1, 'https://a.com', 100),
    msg(2, 'no link here', 200, false),
    msg(3, 'https://b.com', null),
  ]);
  const other = await chats.createChat(db, { sourceFilename: 'o' });
  await insertMessages(db, other, [msg(1, 'https://c.com', 300)]);

  assert.deepEqual(await listLinkMessages(db, chat), [
    { seq: 3, sender: 'A', content: 'https://b.com', ts: null },
    { seq: 1, sender: 'A', content: 'https://a.com', ts: 100 },
  ]);
});

test('extractLinks: two links in one message give two entries, in message order', () => {
  const rows = [{ seq: 5, sender: 'A', ts: 1, content: 'see https://one.com and http://two.org/x ok' }];
  assert.deepEqual(extractLinks(rows), [
    { url: 'https://one.com', domain: 'one.com', sender: 'A', ts: 1, seq: 5 },
    { url: 'http://two.org/x', domain: 'two.org', sender: 'A', ts: 1, seq: 5 },
  ]);
});

test('extractLinks: trailing punctuation is whatever the bubble tokenizer links', () => {
  const content = 'read this (https://ex.com/page). Or *https://ex.com/b*, ok?';
  const tappable = tokenizeMessage(content).filter((s) => s.href).map((s) => s.href);
  assert.equal(tappable.length, 2);
  assert.deepEqual(extractLinks([{ seq: 1, sender: 'A', ts: 1, content }]).map((l) => l.url), tappable);
});

test('extractLinks: rows whose content has no URL give nothing', () => {
  assert.deepEqual(extractLinks([{ seq: 1, sender: 'A', ts: 1, content: 'www.no-scheme.com' }]), []);
  assert.deepEqual(extractLinks([{ seq: 2, sender: 'A', ts: 1, content: null }]), []);
});

test('domainOf: host without www., lowercase kept as written, URL itself when no host', () => {
  assert.equal(domainOf('https://www.youtube.com/watch?v=1'), 'youtube.com');
  assert.equal(domainOf('https://WWW.Example.com'), 'Example.com');
  assert.equal(domainOf('http://user:pw@host.io:8080/p'), 'host.io');
  assert.equal(domainOf('https://wwwx.com'), 'wwwx.com');
  assert.equal(domainOf('https://?q=1'), 'https://?q=1');
});

test('groupByMonth: one section per month in list order, unknown dates last', () => {
  const may2 = new Date(2024, 4, 20).getTime();
  const may1 = new Date(2024, 4, 1).getTime();
  const apr = new Date(2024, 3, 30, 23, 59).getTime();
  const links = [
    { url: 'u1', ts: may2 },
    { url: 'u2', ts: null },
    { url: 'u3', ts: may1 },
    { url: 'u4', ts: apr },
  ];
  const sections = groupByMonth(links);
  assert.deepEqual(sections.map((s) => s.title), [monthTitle(may2), monthTitle(apr), 'Unknown date']);
  assert.deepEqual(sections.map((s) => s.data.map((l) => l.url)), [['u1', 'u3'], ['u4'], ['u2']]);
  assert.notEqual(monthTitle(may2), monthTitle(apr));
  assert.match(monthTitle(may2), /2024/);
});

test('groupByMonth: empty in, empty out', () => {
  assert.deepEqual(groupByMonth([]), []);
});
