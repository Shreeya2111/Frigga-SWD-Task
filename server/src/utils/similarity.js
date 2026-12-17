// Finds bugs whose error messages look alike.
// Error messages are user input and can be long, so every pattern here is
// written to run in roughly linear time.

const MIN_SCORE = 0.3;
const MAX_RESULTS = 3;

// File names that count as a path even without a folder, such as "app.js".
// An optional :line:column may follow.
const FILE_NAME = /\.(?:js|jsx|ts|tsx|mjs|cjs|json|py|java|rb|go|php|cs|c|cpp|h|html|css)(?::\d+){0,2}$/;

// Is this piece of text a URL or a file path?
function isPath(chunk) {
  if (chunk.includes('://')) return true; // http://..., file://...
  if (/^(?:[a-z]:[\\/]|\.{0,2}[\\/]|~[\\/])/.test(chunk)) return true; // c:\, /usr, ./src, ../src
  if (chunk.split(/[\\/]/).length > 2) return true; // node_modules/express/lib
  return FILE_NAME.test(chunk); // app.js, src/app.js:10:5
}

// Turn an error message into a list of unique words
function normalise(errorMessage) {
  if (!errorMessage) return [];

  // 1. Lowercase, and join contractions so "can't" becomes "cant"
  const lower = errorMessage.toLowerCase().replace(/(?<=[a-z])['’](?=[a-z])/g, '');

  // 2. Remove file paths (with any line numbers attached to them).
  //    First cut the message at spaces, brackets and quotes.
  const withoutPaths = lower
    .split(/[\s()[\]{}<>"'`,;=]+/)
    .map((chunk) => chunk.replace(/(?<![.:!?])[.:!?]+$/, '')) // trailing punctuation
    .filter((chunk) => !isPath(chunk))
    .join(' ');

  const cleaned = withoutPaths
    // 3. Remove line and column numbers: "line 12", "col: 5", ":12:5".
    //    Other numbers, such as a status code, are kept.
    .replace(/\b(?:line|column|col)[ :]{0,3}\d+\b/g, ' ')
    .replace(/:\d+:\d+/g, ' ')
    // 4. Remove hex values: "0x1f", and ids of 8+ hex characters containing a digit
    .replace(/\b0x[0-9a-f]+\b/g, ' ')
    .replace(/\b(?=[a-f]*\d)[0-9a-f]{8,}\b/g, ' ');

  // 5. Split into words and drop duplicates
  const words = cleaned.split(/[^\p{L}\p{N}_]+/u).filter(Boolean);
  return [...new Set(words)];
}

// Jaccard similarity of two lists of unique words:
// shared words / total unique words, from 0 (nothing shared) to 1 (same words)
function jaccard(a, b) {
  if (a.length === 0 || b.length === 0) return 0;

  const setB = new Set(b);
  const shared = a.filter((word) => setB.has(word)).length;
  return shared / (a.length + b.length - shared);
}

// The candidates most similar to the given bug, best first
function findSimilar(bug, candidates) {
  // 1. Normalise the bug's own message; with no words there is nothing to compare
  const words = normalise(bug.errorMessage);
  if (words.length === 0) return [];

  return (
    candidates
      // 2. Never match the bug with itself
      .filter((other) => String(other._id) !== String(bug._id))
      // 3. Score every other bug
      .map((other) => ({
        _id: other._id,
        title: other.title,
        score: jaccard(words, normalise(other.errorMessage)),
        rootCause: other.rootCause,
        fixNote: other.fixNote,
      }))
      // 4. Keep the close enough ones
      .filter((match) => match.score >= MIN_SCORE)
      // 5. Highest score first (equal scores keep their order), top 3 only
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_RESULTS)
  );
}

module.exports = { normalise, jaccard, findSimilar };
