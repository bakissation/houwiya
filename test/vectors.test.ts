import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import * as houwiya from '../src/index.js';

// The cases that the Rust crate runs too. They are a copy of vectors/*.json of
// https://github.com/bakissation/houwiya-rs at the commit in vectors/COMMIT:
// change them there. `npm` is what version 1.1.0 answered.
interface Vector {
  fn: string;
  args: Record<string, string>;
  expect: Record<string, unknown>;
}

const api = houwiya as unknown as Record<string, (...args: string[]) => unknown>;

function answer({ fn, args }: Vector): unknown {
  let result: unknown;
  try {
    result = api[fn]!(...Object.values(args));
  } catch (error) {
    if (!(error instanceof houwiya.IdentifierError)) throw error;
    return { error: error.message };
  }
  if (!fn.startsWith('parse')) return { value: result ?? null };
  const { input, valid, ...read } = result as houwiya.ParseResultBase;
  expect(input).toBe(args.text);
  expect(valid).toBe(read.error === undefined);
  return read;
}

describe.each(['business', 'person', 'banking', 'wilaya', 'format'])('shared vectors: %s', (file) => {
  const path = new URL(`./vectors/${file}.json`, import.meta.url);
  const { cases } = JSON.parse(readFileSync(path, 'utf8')) as { cases: Vector[] };

  it.each(cases.map((vector) => [vector.fn, JSON.stringify(vector.args), vector] as const))('%s %s', (_fn, _args, vector) => {
    expect(answer(vector)).toEqual(vector.expect);
  });
});
