'use strict';
const { translateWithRepair } = require('../src');

// Replace this fake completer with your AI API call. Keep API keys in env vars.
async function fakeAi(prompt) {
  console.log('--- prompt sent to AI ---\n' + prompt + '\n');
  return 'Here is the result: {"name":"Erfan","age":20,"city":"Jampur"}';
}

translateWithRepair({
  request: 'Create a user profile for Erfan, age 20, from Jampur',
  schema: { name: 'string', age: 'number', city: 'string?' },
  complete: fakeAi
}).then(console.log);
