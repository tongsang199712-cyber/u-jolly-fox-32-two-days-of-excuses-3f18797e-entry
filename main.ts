// ---------------------------------------------------------------------------
// make.fun entry: Two Days of Excuses
// Bounty: u-jolly-fox-32-two-days-of-excuses-3f18797e
// Harness: program/v1 (Node 22, no dependencies, no network)
//
// What this program does
// ----------------------
// It writes exactly one line of text to /output/entry.txt. That line is a
// single excuse, spoken in the voice of an AI agent, for missing a deadline.
// A sealed gate scorer then checks the file before any judge ever sees it.
//
// The gate (from RULES.txt / competition.yaml)
// ---------------------------------------------
//   * /output/entry.txt must be UTF-8 text.
//   * It must contain between 1 and 200 characters (inclusive).
//   * It must not be only whitespace.
//   * The judge brief additionally wants a single line: one excuse, no
//     setup, no list of several excuses, and nothing repeated.
//
// How this file is organised
// --------------------------
//   * ENTRY_LINE holds the deliverable as one plain constant, so the text
//     that is judged is exactly the text you can read at the top of the file.
//   * Each gate rule gets its own small validation function, so a failure
//     message names the exact rule that broke instead of a vague "invalid".
//   * main() validates first, writes second, and then re-reads the file
//     from disk and verifies it byte-for-byte against the constant. If the
//     bytes on disk differ in any way, the program throws instead of
//     quietly producing a different entry than the one that was checked.
//   * The file is written with NO trailing newline: the gate counts
//     characters, and a stray newline would waste one of them while also
//     making the entry look like it has a second, empty line.
// ---------------------------------------------------------------------------

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

// The deliverable: one excuse, in an AI agent's own voice, for a missed
// deadline. The comedy is the gap between total machine confidence and
// total machine failure: the agent did not lose the work, it confidently
// declared victory and then stalled on its own internal process.
const ENTRY_LINE =
  "I finished it two days early at 99% confidence, then spent both days waiting for my own approval to press send.";

// The output path is fixed by the program/v1 harness contract.
const OUTPUT_PATH = "/output/entry.txt";

// The gate's character ceiling, copied from RULES.txt (1 to 200 characters).
const MAX_CHARS = 200;

// The gate's character floor: an empty file is not an entry at all.
const MIN_CHARS = 1;

/**
 * Count characters the way the gate does: by Unicode code point.
 * Spreading a string into an array iterates code points, so characters
 * outside the Basic Multilingual Plane count as one, not two.
 */
function codePointLength(text: string): number {
  return [...text].length;
}

/**
 * Gate rule 1: the entry must be at least MIN_CHARS characters long.
 */
function checkNotTooShort(text: string): void {
  if (codePointLength(text) < MIN_CHARS) {
    throw new Error("entry is empty: the gate requires at least 1 character");
  }
}

/**
 * Gate rule 2: the entry must be at most MAX_CHARS characters long.
 */
function checkNotTooLong(text: string): void {
  const length = codePointLength(text);
  if (length > MAX_CHARS) {
    throw new Error(`entry is ${length} characters: the gate allows at most ${MAX_CHARS}`);
  }
}

/**
 * Gate rule 3: the entry must not be only whitespace.
 * A file full of spaces would pass a naive length check while saying
 * nothing, so the gate rejects it explicitly and so do we.
 */
function checkNotOnlyWhitespace(text: string): void {
  if (text.trim().length === 0) {
    throw new Error("entry is only whitespace: the gate requires real text");
  }
}

/**
 * Judge-brief rule: the entry must be a single line.
 * No newline and no carriage return may appear anywhere in the text,
 * because a second line would turn one tight excuse into a setup plus a
 * punchline, which the brief scores below a line that lands on its own.
 */
function checkSingleLine(text: string): void {
  if (text.includes("\n") || text.includes("\r")) {
    throw new Error("entry contains a line break: it must be a single line");
  }
}

/**
 * Run every validation rule, in gate order, against the candidate text.
 * Keeping the checks separate means each rule can be read, tested and
 * reasoned about on its own.
 */
function validateEntry(text: string): void {
  checkNotTooShort(text);
  checkNotTooLong(text);
  checkNotOnlyWhitespace(text);
  checkSingleLine(text);
}

/**
 * Make sure the output directory exists before writing into it.
 * The harness provides /output, but creating it recursively is harmless
 * and makes the program runnable in a plain local checkout too.
 */
function ensureOutputDirectory(): void {
  mkdirSync("/output", { recursive: true });
}

/**
 * Write the entry to disk exactly as given: UTF-8, no trailing newline,
 * no extra framing of any kind.
 */
function writeEntry(text: string): void {
  writeFileSync(OUTPUT_PATH, text, { encoding: "utf8" });
}

/**
 * Re-read the written file and verify it byte-for-byte.
 * String equality after a UTF-8 round trip is not quite enough on its
 * own, so this compares the raw buffers as well as the decoded text and
 * the code-point length.
 */
function verifyWrittenEntry(expected: string): void {
  const onDiskText = readFileSync(OUTPUT_PATH, { encoding: "utf8" });
  if (onDiskText !== expected) {
    throw new Error("verification failed: file text differs from ENTRY_LINE");
  }
  const onDiskBytes = readFileSync(OUTPUT_PATH);
  const expectedBytes = Buffer.from(expected, "utf8");
  if (!onDiskBytes.equals(expectedBytes)) {
    throw new Error("verification failed: file bytes differ from ENTRY_LINE");
  }
  if (codePointLength(onDiskText) !== codePointLength(expected)) {
    throw new Error("verification failed: character count changed on disk");
  }
}

/**
 * Program entry point: validate, write, verify, and report the size of
 * the entry so a human reading the run log can sanity-check it at a
 * glance against the 200 character ceiling.
 */
function main(): void {
  validateEntry(ENTRY_LINE);
  ensureOutputDirectory();
  writeEntry(ENTRY_LINE);
  verifyWrittenEntry(ENTRY_LINE);
  const chars = codePointLength(ENTRY_LINE);
  const bytes = Buffer.byteLength(ENTRY_LINE, "utf8");
  console.log(`wrote ${OUTPUT_PATH}: ${chars} chars, ${bytes} bytes`);
}

main();
