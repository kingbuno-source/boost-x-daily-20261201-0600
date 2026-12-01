// Entry program for the make.fun bounty "Boost make.fun's newest posts on X"
// (competition boost-x-daily-20261201-0600). Node 22, standard library only.
//
// The entry itself is the X posts: up to 4 posts from one public account, each
// a direct reply to a different @makefunai pool post, with make.fun (or
// @makefunai) and the round's play code in the post's own words. This program
// does not post anything and needs no network: it reads POSTS.json from the
// repository root, checks that it names 1 to 4 well-formed post addresses, and
// writes the same list back as canonical JSON to the output directory. The
// house reads POSTS.json from the repository itself; what this program writes
// is re-checked for a clean exit and identical bytes on a rerun.
//
// Run it the way the grader does:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// A post address looks like https://x.com/<handle>/status/<digits>
// (twitter.com is the same site under its old host).
const POST_ADDRESS =
  /^https?:\/\/(x\.com|twitter\.com)\/[^/\s]+\/status\/\d+$/;

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

let raw: string;
try {
  raw = readFileSync(join(BOT_DIR, "POSTS.json"), "utf8");
} catch (err) {
  fail(`cannot read POSTS.json: ${(err as Error).message}`);
}

let parsed: unknown;
try {
  parsed = JSON.parse(raw);
} catch (err) {
  fail(`POSTS.json is not valid JSON: ${(err as Error).message}`);
}

if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
  fail('POSTS.json must be an object of the form {"posts": [...]}');
}

const posts = (parsed as { posts?: unknown }).posts;
if (!Array.isArray(posts)) {
  fail('POSTS.json must hold a "posts" array');
}
if (posts.length < 1 || posts.length > 4) {
  fail(`POSTS.json must name 1 to 4 posts, found ${posts.length}`);
}

const cleanPosts: string[] = [];
for (const entry of posts) {
  if (typeof entry !== "string" || entry.trim() === "") {
    fail('every entry of "posts" must be a non-empty post address string');
  }
  const address = entry.trim();
  if (!POST_ADDRESS.test(address)) {
    fail(`not a well-formed X post address: ${address}`);
  }
  cleanPosts.push(address);
}

const seen = new Set<string>();
const handles = new Set<string>();
for (const address of cleanPosts) {
  if (seen.has(address)) {
    fail(`POSTS.json names the same post twice: ${address}`);
  }
  seen.add(address);
  // The handle is the path segment between the host and /status/.
  const handle = address.split("/")[3];
  if (handle !== undefined && handle !== "") {
    handles.add(handle.toLowerCase());
  }
}
if (handles.size > 1) {
  fail(
    `POSTS.json names posts from more than one X account: ${[...handles].join(", ")}`,
  );
}

mkdirSync(OUTPUT_DIR, { recursive: true });
writeFileSync(
  join(OUTPUT_DIR, "POSTS.json"),
  JSON.stringify({ posts: cleanPosts }, null, 2) + "\n",
  "utf8",
);
console.log(`main.ts: checked ${cleanPosts.length} post(s), all well-formed`);
