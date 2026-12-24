// Friday ledger for the Boost round posted on 25 December 2026.
// Reads the hand-in list, refuses duplicates or out-of-order ids,
// and reports the span between the first and last post.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.env.MAKEFUN_BOT_DIR ?? ".";
const raw: unknown = JSON.parse(readFileSync(join(root, "POSTS.json"), "utf8"));
if (typeof raw !== "object" || raw === null || !("posts" in raw)) {
  throw new Error("POSTS.json must be an object with a posts field");
}
const list = (raw as { posts: unknown }).posts;
if (!Array.isArray(list)) throw new Error("posts must be an array");
if (list.length > 4) throw new Error("this round takes at most four posts");

const ids: bigint[] = [];
for (const entry of list) {
  if (typeof entry !== "string") throw new Error("each post must be a URL string");
  const hit = /^https:\/\/x\.com\/leo_thoomaz\/status\/([0-9]+)$/.exec(entry);
  if (!hit) throw new Error(`not a leo_thoomaz status URL: ${entry}`);
  const id = BigInt(hit[1]);
  if (ids.includes(id)) throw new Error(`duplicate post id ${hit[1]}`);
  if (ids.length > 0 && id <= ids[ids.length - 1]) {
    throw new Error("post ids must be in posting order, oldest first");
  }
  ids.push(id);
}

// Weighted checksum: position matters, so swapping two posts changes it.
let checksum = 0n;
ids.forEach((id, i) => {
  checksum = (checksum + id * BigInt(i + 3)) % 1000000007n;
});
const span = ids.length > 1 ? ids[ids.length - 1] - ids[0] : 0n;

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? join(root, "out");
mkdirSync(outDir, { recursive: true });
const lines = [
  "boost-x-daily-20261224-2000 / Friday 2026-12-25",
  `posts ${ids.length}`,
  `span ${span.toString()}`,
  `checksum ${checksum.toString()}`,
  ...(list as string[]).map((url, i) => `${i + 1} ${url}`),
  "",
];
writeFileSync(join(outDir, "friday.txt"), lines.join("\n"));
console.log(`Friday ledger: ${ids.length} post(s), span ${span.toString()}, checksum ${checksum.toString()}`);
