# TypeChat Fast

Fast, dependency-free Node.js helpers to turn LLM/AI text into validated JSON objects.

Built and maintained by **Erfan Ahmed** ([Erfan MD](https://erfanmd.com)).

> Credit / inspiration: this small original implementation was inspired by the idea behind Microsoft's [TypeChat](https://github.com/microsoft/TypeChat) (MIT License, Copyright Microsoft Corporation) — using types/shapes to get reliable structured output from language models. This repository does not copy TypeChat source code; it is a lightweight JavaScript rebuild focused on speed, simple setup, and easy help for beginners.

## Why this version?

- **Zero dependencies** — nothing to install, starts instantly.
- **Fast JSON extraction** — handles plain JSON, ```json fenced blocks, and noisy model replies with extra text.
- **Cached validators** — schema validators are compiled once and reused.
- **Clear errors** — tells you exactly which field is missing or has the wrong type.
- **Auto repair prompt** — if the model returns invalid JSON, it builds a correction prompt and retries.
- **Beginner friendly** — one small file, examples included, tests included.

## Install

```bash
git clone https://github.com/ERFAN-XMD/typechat-fast.git
cd typechat-fast
npm test
npm run example
```

Requires Node.js 18 or newer. No `npm install` needed.

## Quick start

```js
const { translateWithRepair } = require('./src');

// Replace this with your own AI API call.
// Keep API keys in environment variables, never in code.
async function complete(prompt) {
  // const res = await fetch('https://your-ai-api.example/chat', { ... });
  return '{"name":"Erfan","age":20,"city":"Jampur"}';
}

const result = await translateWithRepair({
  request: 'Create a user profile for Erfan, age 20, from Jampur',
  schema: { name: 'string', age: 'number', city: 'string?' },
  complete
});

console.log(result);
// { ok: true, data: { name: 'Erfan', age: 20, city: 'Jampur' }, attempts: 1 }
```

## API

### `extractJson(text)`
Extracts the first valid JSON object/array from model text. Throws a clear error if none is found.

### `validate(value, schema)`
Validates an object against a simple shape. Supported types: `string`, `number`, `boolean`, `object`, `array`, `null`, `any`. Add `?` for optional fields, e.g. `city: 'string?'`.

Returns `{ ok: true, errors: [] }` or `{ ok: false, errors: [...] }`.

### `buildPrompt(request, schema)`
Builds a strict JSON-only prompt for your AI model.

### `buildRepairPrompt(previousText, errors, schema)`
Builds a correction prompt when the model output was invalid.

### `translateWithRepair({ request, schema, complete, maxAttempts })`
Full flow: prompt → AI response → extract JSON → validate → repair and retry if needed.

## Help / FAQ

**The model adds explanation text. Will it still work?**
Yes. `extractJson` finds the JSON inside noisy text and fenced code blocks.

**Where do I put my AI API key?**
In an environment variable on your server, for example `process.env.AI_API_KEY`. Never commit keys to GitHub.

**Can I use it in a WhatsApp bot / website backend?**
Yes. It is plain Node.js with no dependencies, so it fits bots, APIs, and small servers.

## License

MIT — see [LICENSE](LICENSE).
