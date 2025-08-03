const Ajv = require('ajv');
const Mustache = require('mustache');
const { db } = require('./db');
const axios = require('axios');
const ajv = new Ajv();

async function getToolBySlug(slug) {
  const { rows } = await db.query('SELECT * FROM micro_saas_tools WHERE slug = $1 AND enabled = true', [slug]);
  return rows[0];
}

function validateInput(schema, input) {
  const validate = ajv.compile(schema);
  const valid = validate(input);
  return valid ? { valid: true } : { valid: false, error: validate.errors };
}

function renderPrompt(template, input) {
  return Mustache.render(template, input);
}

async function callLLM(tool, prompt) {
  const headers = { 'Authorization': `Bearer ${process.env.OPENAI_API_KEY}` };
  const response = await axios.post('https://api.openai.com/v1/chat/completions', {
    model: tool.model,
    messages: [{ role: 'user', content: prompt }],
    temperature: tool.temperature
  }, { headers });
  return response.data.choices[0].message.content;
}

function validateOutput(schema, outputText) {
  try {
    const parsed = { result: outputText };
    const validate = ajv.compile(schema);
    const valid = validate(parsed);
    return valid ? { valid: true, data: parsed } : { valid: false, error: validate.errors };
  } catch (err) {
    return { valid: false, error: err.message };
  }
}

module.exports = { getToolBySlug, validateInput, renderPrompt, callLLM, validateOutput };
