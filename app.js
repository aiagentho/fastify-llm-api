const Fastify = require('fastify');
const { getToolBySlug, validateInput, renderPrompt, callLLM, validateOutput } = require('./lib/toolkit');
const { db } = require('./lib/db');
const app = Fastify({ logger: true });

app.post('/api/tool/:slug', async (req, res) => {
  const { slug } = req.params;
  const inputs = req.body.inputs;
  const tool = await getToolBySlug(slug);
  if (!tool) return res.code(404).send({ error: 'Tool not found' });
  const validInput = validateInput(tool.input_schema, inputs);
  if (!validInput.valid) return res.code(400).send({ error: validInput.error });
  const prompt = renderPrompt(tool.prompt_template, inputs);
  const rawResponse = await callLLM(tool, prompt);
  const finalOutput = validateOutput(tool.output_schema, rawResponse);
  if (!finalOutput.valid) return res.code(500).send({ error: finalOutput.error });
  return { result: finalOutput.data };
});

app.listen({ port: 3000 }, err => {
  if (err) throw err;
  console.log('Server ready on http://localhost:3000');
});
