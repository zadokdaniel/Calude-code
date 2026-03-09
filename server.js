const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const TEMPLATES_DIR = path.join(__dirname, 'templates');
const FILLED_DIR = path.join(__dirname, 'filled');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Ensure directories exist
[TEMPLATES_DIR, FILLED_DIR].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// --- Helper: sanitize filename ---
function toFilename(name) {
  return name.replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_').substring(0, 100);
}

// --- Helper: parse template md file ---
function parseTemplateMd(content) {
  const lines = content.split('\n');
  let descriptor = '';
  let body = '';
  let inFrontmatter = false;
  let pastFrontmatter = false;

  for (let i = 0; i < lines.length; i++) {
    if (i === 0 && lines[i].trim() === '---') {
      inFrontmatter = true;
      continue;
    }
    if (inFrontmatter && lines[i].trim() === '---') {
      inFrontmatter = false;
      pastFrontmatter = true;
      continue;
    }
    if (inFrontmatter) {
      const match = lines[i].match(/^descriptor:\s*(.*)$/);
      if (match) descriptor = match[1].trim();
      continue;
    }
    if (pastFrontmatter || !inFrontmatter) {
      body += lines[i] + '\n';
    }
  }
  return { descriptor, body: body.trimEnd() };
}

// --- Helper: build template md ---
function buildTemplateMd(name, descriptor, body) {
  return `---\nname: ${name}\ndescriptor: ${descriptor}\n---\n\n${body}\n`;
}

// =================== TEMPLATE ROUTES ===================

// List all templates
app.get('/api/templates', (req, res) => {
  const files = fs.readdirSync(TEMPLATES_DIR).filter(f => f.endsWith('.md'));
  const templates = files.map(f => {
    const content = fs.readFileSync(path.join(TEMPLATES_DIR, f), 'utf-8');
    const parsed = parseTemplateMd(content);
    const name = f.replace(/\.md$/, '').replace(/_/g, ' ');
    return { id: f.replace(/\.md$/, ''), name, descriptor: parsed.descriptor };
  });
  res.json(templates);
});

// Get a single template
app.get('/api/templates/:id', (req, res) => {
  const filePath = path.join(TEMPLATES_DIR, req.params.id + '.md');
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'Not found' });
  const content = fs.readFileSync(filePath, 'utf-8');
  const parsed = parseTemplateMd(content);
  const name = req.params.id.replace(/_/g, ' ');
  res.json({ id: req.params.id, name, descriptor: parsed.descriptor, body: parsed.body, raw: content });
});

// Create / update a template
app.post('/api/templates', (req, res) => {
  const { name, descriptor, body } = req.body;
  if (!name || !body) return res.status(400).json({ error: 'Name and body are required' });
  const id = toFilename(name);
  const md = buildTemplateMd(name, descriptor || '', body);
  fs.writeFileSync(path.join(TEMPLATES_DIR, id + '.md'), md, 'utf-8');
  res.json({ id, name, descriptor, message: 'Template saved' });
});

// Delete a template
app.delete('/api/templates/:id', (req, res) => {
  const filePath = path.join(TEMPLATES_DIR, req.params.id + '.md');
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'Not found' });
  fs.unlinkSync(filePath);
  res.json({ message: 'Template deleted' });
});

// =================== FILLED FRAMEWORK ROUTES ===================

// List all filled frameworks
app.get('/api/filled', (req, res) => {
  const files = fs.readdirSync(FILLED_DIR).filter(f => f.endsWith('.md'));
  const items = files.map(f => {
    const content = fs.readFileSync(path.join(FILLED_DIR, f), 'utf-8');
    const parsed = parseTemplateMd(content);
    const name = f.replace(/\.md$/, '').replace(/_/g, ' ');
    return { id: f.replace(/\.md$/, ''), name, descriptor: parsed.descriptor };
  });
  res.json(items);
});

// Get a single filled framework
app.get('/api/filled/:id', (req, res) => {
  const filePath = path.join(FILLED_DIR, req.params.id + '.md');
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'Not found' });
  const content = fs.readFileSync(filePath, 'utf-8');
  const parsed = parseTemplateMd(content);
  const name = req.params.id.replace(/_/g, ' ');
  res.json({ id: req.params.id, name, descriptor: parsed.descriptor, body: parsed.body, raw: content });
});

// Save a filled framework (duplicate from template & fill)
app.post('/api/filled', (req, res) => {
  const { name, descriptor, body, templateId } = req.body;
  if (!name || !body) return res.status(400).json({ error: 'Name and body are required' });
  const id = toFilename(name);
  const md = buildTemplateMd(name, descriptor || '', body);
  fs.writeFileSync(path.join(FILLED_DIR, id + '.md'), md, 'utf-8');
  res.json({ id, name, templateId, message: 'Filled framework saved' });
});

// Update a filled framework
app.put('/api/filled/:id', (req, res) => {
  const filePath = path.join(FILLED_DIR, req.params.id + '.md');
  const { name, descriptor, body } = req.body;
  const md = buildTemplateMd(name || req.params.id, descriptor || '', body || '');
  fs.writeFileSync(filePath, md, 'utf-8');
  res.json({ id: req.params.id, message: 'Updated' });
});

// Delete a filled framework
app.delete('/api/filled/:id', (req, res) => {
  const filePath = path.join(FILLED_DIR, req.params.id + '.md');
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'Not found' });
  fs.unlinkSync(filePath);
  res.json({ message: 'Deleted' });
});

app.listen(PORT, () => {
  console.log(`Framework Template App running at http://localhost:${PORT}`);
});
