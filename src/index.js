'use strict';

// Original lightweight implementation inspired by the public TypeChat idea:
// ask an LLM for JSON, extract it fast, validate it, and build a repair prompt.

const validatorCache = new WeakMap();

function extractJson(text) {
  if (typeof text !== 'string') throw new TypeError('extractJson expects a string');
  const trimmed = text.trim();
  try { return JSON.parse(trimmed); } catch {}

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) {
    try { return JSON.parse(fenced[1].trim()); } catch {}
  }

  // Single-pass scan for the first balanced object/array, respecting strings.
  for (let start = 0; start < trimmed.length; start++) {
    const open = trimmed[start];
    if (open !== '{' && open !== '[') continue;
    let depth = 0, inString = false, escaped = false;
    for (let i = start; i < trimmed.length; i++) {
      const ch = trimmed[i];
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === '\\') escaped = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') inString = true;
      else if (ch === '{' || ch === '[') depth++;
      else if (ch === '}' || ch === ']') {
        depth--;
        if (depth === 0) {
          try { return JSON.parse(trimmed.slice(start, i + 1)); } catch { break; }
        }
      }
    }
  }
  throw new Error('No valid JSON object or array found in model response');
}

function typeOf(value) {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  return typeof value;
}

function compile(schema) {
  if (!schema || typeof schema !== 'object') throw new TypeError('schema must be an object');
  let fn = validatorCache.get(schema);
  if (fn) return fn;
  const entries = Object.entries(schema);
  fn = (value) => {
    const errors = [];
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return { ok: false, errors: [`expected object, got ${typeOf(value)}`] };
    }
    for (const [key, rule] of entries) {
      const required = !rule.endsWith('?');
      const expected = required ? rule : rule.slice(0, -1);
      if (!(key in value)) {
        if (required) errors.push(`${key} is required`);
        continue;
      }
      const actual = typeOf(value[key]);
      if (expected !== 'any' && actual !== expected) {
        errors.push(`${key} expected ${expected}, got ${actual}`);
      }
    }
    return { ok: errors.length === 0, errors };
  };
  validatorCache.set(schema, fn);
  return fn;
}

function validate(value, schema) { return compile(schema)(value); }

function buildPrompt(request, schema) {
  const shape = Object.entries(schema).map(([k, v]) => `  "${k}": "${v}"`).join(',\n');
  return [
    'Respond with ONLY valid JSON. No markdown, no explanation.',
    'The JSON object must match this shape (values show expected types, ? means optional):',
    '{', shape, '}',
    '', `Request: ${request}`
  ].join('\n');
}

function buildRepairPrompt(previousText, errors, schema) {
  return [
    'Your previous response was not valid for the required JSON shape.',
    `Problems: ${errors.join('; ')}`,
    'Return ONLY corrected valid JSON matching this shape:',
    JSON.stringify(schema, null, 2),
    '', 'Previous response:', String(previousText).slice(0, 4000)
  ].join('\n');
}

async function translateWithRepair({ request, schema, complete, maxAttempts = 2 }) {
  if (typeof complete !== 'function') throw new TypeError('complete(prompt) function is required');
  let prompt = buildPrompt(request, schema);
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const text = await complete(prompt);
    try {
      const data = extractJson(text);
      const result = validate(data, schema);
      if (result.ok) return { ok: true, data, attempts: attempt };
      lastError = new Error(result.errors.join('; '));
      prompt = buildRepairPrompt(text, result.errors, schema);
    } catch (err) {
      lastError = err;
      prompt = buildRepairPrompt(text, [err.message], schema);
    }
  }
  return { ok: false, error: lastError ? lastError.message : 'validation failed', attempts: maxAttempts };
}

module.exports = { extractJson, validate, buildPrompt, buildRepairPrompt, translateWithRepair };
