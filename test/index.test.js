'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { extractJson, validate, buildPrompt, translateWithRepair } = require('../src');

test('extractJson parses plain, fenced and noisy JSON', () => {
  assert.deepEqual(extractJson('{"a":1}'), { a: 1 });
  assert.deepEqual(extractJson('```json\n{"a":"x}y"}\n```'), { a: 'x}y' });
  assert.deepEqual(extractJson('Sure! {"name":"Erfan","age":20} done'), { name: 'Erfan', age: 20 });
});

test('validate checks required, optional and types', () => {
  const schema = { name: 'string', age: 'number', city: 'string?' };
  assert.equal(validate({ name: 'Erfan', age: 20 }, schema).ok, true);
  assert.equal(validate({ name: 'Erfan' }, schema).ok, false);
  assert.match(validate({ name: 'Erfan', age: '20' }, schema).errors[0], /age expected number/);
});

test('buildPrompt asks for JSON only', () => {
  assert.match(buildPrompt('make a user', { name: 'string' }), /ONLY valid JSON/);
});

test('translateWithRepair retries once with repair prompt', async () => {
  let calls = 0;
  const result = await translateWithRepair({
    request: 'user profile',
    schema: { name: 'string', age: 'number' },
    complete: async () => (++calls === 1 ? '{"name":"Erfan"}' : '{"name":"Erfan","age":20}')
  });
  assert.equal(result.ok, true);
  assert.equal(result.attempts, 2);
  assert.deepEqual(result.data, { name: 'Erfan', age: 20 });
});
