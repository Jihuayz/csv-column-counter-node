// First to pass: CSV column count (Node 22, standard library only).
//
// For each line of the input text, write how many CSV fields the
// brief's scanner finds in it, one plain decimal integer per line,
// each followed by an LF, byte for byte.
//
// The scanner, taken exactly as the brief words it: a double-quote
// toggles the in-quotes flag wherever it stands, except that a
// double-quote immediately followed by another double-quote while
// the flag is on consumes both as one literal quote and leaves the
// flag on. A comma while the flag is off ends the current field.
// Nothing else means anything: backslash escapes nothing, single
// quotes and backticks quote nothing, and the commas and quotation
// marks of other scripts are ordinary characters. A quote that is
// never closed keeps the flag on to the end of its line, and the
// next line always starts with the flag off.
//
// A line ends at an LF and nowhere else. Every line ends with an
// LF, the last one too, and no further line follows it, but an
// empty line may stand anywhere, first and last included: it has
// one field, like a line of spaces. Vertical tab, form feed,
// U+0085, U+2028 and U+2029 are part of their line, not breaks.
//
// The doubled-quote rule only applies while the flag is on: a pair
// of quotes met with the flag off is a close followed by an open,
// which is why the check below tests the flag before peeking ahead.
//
// Working on raw bytes is exact here: the three bytes that matter
// (LF, comma, double-quote) are ASCII, and no byte of a multi-byte
// UTF-8 sequence can equal an ASCII byte, so emoji, a byte-order
// mark, NUL characters and wide punctuation pass through the scan
// without ever being mistaken for syntax. It is also fast: one
// pass over the buffer, no decoding, no splitting into lines.

import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const inputDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? process.env.OUTPUT_DIR ?? '/output';

const inputName = readdirSync(inputDir).find((name) => name.endsWith('.in'));
if (!inputName) throw new Error(`no .in file in ${inputDir}`);
const outputName = inputName.slice(0, -'.in'.length) + '.out';

const bytes = readFileSync(join(inputDir, inputName));

const LF = 10;
const QUOTE = 34;
const COMMA = 44;

const answers: string[] = [];
let fields = 1; // the field being read, before any boundary comma
let inQuotes = false;

for (let i = 0; i < bytes.length; i++) {
  const byte = bytes[i];
  if (byte === LF) {
    // End of the line: record its count and start the next line
    // fresh, flag off, whatever state this line ended in.
    answers.push(String(fields));
    fields = 1;
    inQuotes = false;
  } else if (byte === QUOTE) {
    if (inQuotes && bytes[i + 1] === QUOTE) {
      // A doubled quote inside quotes is one literal quote: both
      // bytes are consumed and the flag stays on. This also covers
      // a pair at the very end of a line, since the LF after the
      // second quote is not a quote and cannot be swallowed.
      i++;
    } else {
      inQuotes = !inQuotes;
    }
  } else if (byte === COMMA && !inQuotes) {
    fields++;
  }
  // Every other byte is field content and changes nothing.
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, outputName), answers.join('\n') + '\n', 'utf8');
