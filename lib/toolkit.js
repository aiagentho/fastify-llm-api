const Ajv = require('ajv');
const Mustache = require('mustache');
const { db } = require('./db');
const OpenAI = require('openai');
const ajv = new Ajv();
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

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
  const response = await openai.chat.completions.create({
    model: tool.model,
    messages: [{ role: 'user', content: prompt }],
//    temperature: tool.temperature
    temperature: parseFloat(tool.temperature || 0.7)
});
  return response.choices[0].message.content;
}



function validateOutput(schema, outputText) {
  let parsed;
  try {
    parsed = JSON.parse(outputText);
  } catch (err) {
    parsed = { result: outputText };
  }

  try {
    const validate = ajv.compile(schema);
    const valid = validate(parsed);
    return valid ? { valid: true, data: parsed } : { valid: false, error: validate.errors };
  } catch (err) {
    return { valid: false, error: err.message };
  }
}

module.exports = { getToolBySlug, validateInput, renderPrompt, callLLM, validateOutput };
