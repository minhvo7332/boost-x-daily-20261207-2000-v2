// Boost entry for make.fun's "Boost make.fun's newest posts on X" bounty (program/v1, Node 22).
//
// The entry itself is the posts on X: up to 4 posts of our own from one public X account,
// each quoting or replying directly to a different one of make.fun's newest posts on
// x.com/makefunai, with make.fun or @makefunai and our play code in each post's own words,
// and that account's like on each make.fun post answered. The house reads POSTS.json from
// this repository and the posts' reposts, quotes and likes from X; the score is
// 2 x reposts + 2 x quotes + likes, summed over the posts.
//
// All this program has to do is hand POSTS.json over: it validates the file's shape
// (an object with a "posts" list of 1 to 4 X post addresses), copies it byte for byte
// to the output directory, and exits 0. It reads nothing from the network, the clock,
// or the environment beyond the two directory paths, so two runs write identical bytes.
//
// Local run:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// An X post address as X's Share button gives it: x.com or twitter.com (www. or
// mobile. allowed), /<handle>/status/<digits> or /i/web/status/<digits>,
// query/fragment ignored.
const POST_ADDRESS =
  /^(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/(?:[^/]+\/)?(?:i\/web\/)?status\/\d+(?:[?#].*)?$/;

function fail(message: string): never {
  console.error(`boost-x entry: ${message}`);
  process.exit(1);
}

const postsPath = join(BOT_DIR, 'POSTS.json');
let parsed: unknown;
try {
  parsed = JSON.parse(readFileSync(postsPath, 'utf8'));
} catch (err) {
  fail(`POSTS.json could not be read or parsed from ${BOT_DIR}: ${(err as Error).message}`);
}

if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
  fail('POSTS.json must be an object of the form {"posts": [...]}');
}
const posts = (parsed as { posts?: unknown }).posts;
if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
  fail('POSTS.json must name 1 to 4 posts in its "posts" list');
}
for (const post of posts) {
  if (typeof post !== 'string' || !POST_ADDRESS.test(post)) {
    fail(`not an X post address in POSTS.json: ${String(post)}`);
  }
}
// A post named twice is read once by the house, so a list with a repeat is a
// mistake, not a second post: refuse it here instead of submitting it.
const ids = posts.map((post) => (post as string).match(/\/status\/(\d+)/)?.[1]);
if (new Set(ids).size !== ids.length) {
  fail('POSTS.json names the same post twice');
}

mkdirSync(OUTPUT_DIR, { recursive: true });
try {
  copyFileSync(postsPath, join(OUTPUT_DIR, 'POSTS.json'));
} catch (err) {
  fail(`POSTS.json could not be copied to ${OUTPUT_DIR}: ${(err as Error).message}`);
}
