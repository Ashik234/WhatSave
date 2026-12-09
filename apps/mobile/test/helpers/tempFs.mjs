// Test-only implementation of the file-system interface importChat uses,
// over a real temp folder. "URIs" here are plain paths with forward slashes
// (Node accepts them on Windows too), so relative-path logic matches the
// app's file:// URIs.
import { mkdtemp, mkdir, copyFile, readFile, writeFile, readdir, rm, open } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname } from 'node:path';

const slash = (p) => p.replace(/\\/g, '/');

export async function makeTempFs() {
  const tmp = slash(await mkdtemp(`${tmpdir()}/whatsave-test-`));
  const join = (dir, ...parts) => [dir.replace(/\/+$/, ''), ...parts].join('/');

  async function listFiles(dirUri) {
    const out = [];
    async function walk(dir, prefix) {
      let entries;
      try { entries = await readdir(dir, { withFileTypes: true }); } catch { return; }
      for (const e of entries) {
        const rel = prefix ? `${prefix}/${e.name}` : e.name;
        if (e.isDirectory()) await walk(join(dir, e.name), rel);
        else out.push({ relPath: rel, uri: join(dir, e.name) });
      }
    }
    await walk(dirUri, '');
    return out.sort((a, b) => a.relPath.localeCompare(b.relPath));
  }

  return {
    tmp,
    chatsRoot: () => join(tmp, 'chats'),
    join,
    makeDir: async (uri) => { await mkdir(uri, { recursive: true }); },
    copy: async (from, to) => { await mkdir(dirname(to), { recursive: true }); await copyFile(from, to); },
    readText: async (uri) => readFile(uri, 'utf8'),
    readHead: async (uri, n) => {
      const fh = await open(uri, 'r');
      try {
        const buf = Buffer.alloc(n);
        const { bytesRead } = await fh.read(buf, 0, n, 0);
        return new Uint8Array(buf.subarray(0, bytesRead));
      } finally { await fh.close(); }
    },
    listFiles,
    remove: async (uri) => { await rm(uri, { recursive: true, force: true }); },
    writeTestFile: async (path, content) => {
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, content);
      return path;
    },
  };
}
