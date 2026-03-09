// =================== State ===================
let currentView = 'templates';

// =================== DOM Refs ===================
const $templatesView = document.getElementById('templates-view');
const $filledView = document.getElementById('filled-view');
const $templatesList = document.getElementById('templates-list');
const $filledList = document.getElementById('filled-list');

const $templateModal = document.getElementById('template-modal');
const $templateForm = document.getElementById('template-form');
const $templateModalTitle = document.getElementById('template-modal-title');

const $fillModal = document.getElementById('fill-modal');
const $fillForm = document.getElementById('fill-form');
const $fillModalTitle = document.getElementById('fill-modal-title');
const $fillDescriptor = document.getElementById('fill-descriptor');

const $viewModal = document.getElementById('view-modal');
const $viewModalTitle = document.getElementById('view-modal-title');
const $viewDescriptor = document.getElementById('view-descriptor');
const $viewBody = document.getElementById('view-body');

// =================== Navigation ===================
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentView = btn.dataset.view;
    $templatesView.classList.toggle('active', currentView === 'templates');
    $filledView.classList.toggle('active', currentView === 'filled');
    if (currentView === 'templates') loadTemplates();
    else loadFilled();
  });
});

// =================== Modal helpers ===================
function openModal(modal) { modal.classList.remove('hidden'); }
function closeModal(modal) { modal.classList.add('hidden'); }

document.querySelectorAll('.close-btn').forEach(btn => {
  btn.addEventListener('click', () => closeModal(btn.closest('.modal')));
});
document.querySelectorAll('.close-view-btn').forEach(btn => {
  btn.addEventListener('click', () => closeModal(btn.closest('.modal')));
});

document.querySelectorAll('.modal').forEach(modal => {
  modal.addEventListener('click', e => {
    if (e.target === modal) closeModal(modal);
  });
});

// =================== API helpers ===================
async function api(method, url, body) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(url, opts);
  return res.json();
}

// =================== Templates ===================
async function loadTemplates() {
  const templates = await api('GET', '/api/templates');
  if (templates.length === 0) {
    $templatesList.innerHTML = '<div class="empty-state">No templates yet. Create one to get started.</div>';
    return;
  }
  $templatesList.innerHTML = templates.map(t => `
    <div class="card">
      <h3>${esc(t.name)}</h3>
      <div class="descriptor">${esc(t.descriptor || 'No descriptor')}</div>
      <div class="card-actions">
        <button class="btn small primary" onclick="fillFromTemplate('${esc(t.id)}')">Fill</button>
        <button class="btn small" onclick="editTemplate('${esc(t.id)}')">Edit</button>
        <button class="btn small danger" onclick="deleteTemplate('${esc(t.id)}')">Delete</button>
      </div>
    </div>
  `).join('');
}

document.getElementById('new-template-btn').addEventListener('click', () => {
  $templateModalTitle.textContent = 'New Template';
  $templateForm.reset();
  $templateForm.dataset.editId = '';
  openModal($templateModal);
});

$templateForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = document.getElementById('tpl-name').value.trim();
  const descriptor = document.getElementById('tpl-descriptor').value.trim();
  const body = document.getElementById('tpl-body').value;
  await api('POST', '/api/templates', { name, descriptor, body });
  closeModal($templateModal);
  loadTemplates();
});

document.getElementById('cancel-template').addEventListener('click', () => closeModal($templateModal));

async function editTemplate(id) {
  const t = await api('GET', `/api/templates/${id}`);
  $templateModalTitle.textContent = 'Edit Template';
  document.getElementById('tpl-name').value = t.name;
  document.getElementById('tpl-descriptor').value = t.descriptor;
  document.getElementById('tpl-body').value = t.body;
  $templateForm.dataset.editId = id;
  openModal($templateModal);
}

async function deleteTemplate(id) {
  if (!confirm('Delete this template?')) return;
  await api('DELETE', `/api/templates/${id}`);
  loadTemplates();
}

// =================== Fill from template ===================
async function fillFromTemplate(id) {
  const t = await api('GET', `/api/templates/${id}`);
  $fillModalTitle.textContent = `Fill: ${t.name}`;
  $fillDescriptor.textContent = t.descriptor || '';
  document.getElementById('fill-name').value = '';
  document.getElementById('fill-body').value = t.body;
  document.getElementById('fill-template-id').value = id;
  openModal($fillModal);
}

$fillForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = document.getElementById('fill-name').value.trim();
  const body = document.getElementById('fill-body').value;
  const templateId = document.getElementById('fill-template-id').value;

  // Grab descriptor from the displayed text
  const descriptor = $fillDescriptor.textContent;

  await api('POST', '/api/filled', { name, descriptor, body, templateId });
  closeModal($fillModal);
  // Switch to filled view
  document.querySelector('[data-view="filled"]').click();
});

document.getElementById('cancel-fill').addEventListener('click', () => closeModal($fillModal));

// =================== Filled Frameworks ===================
async function loadFilled() {
  const items = await api('GET', '/api/filled');
  if (items.length === 0) {
    $filledList.innerHTML = '<div class="empty-state">No filled frameworks yet. Fill a template to create one.</div>';
    return;
  }
  $filledList.innerHTML = items.map(t => `
    <div class="card">
      <h3>${esc(t.name)}</h3>
      <div class="descriptor">${esc(t.descriptor || '')}</div>
      <div class="card-actions">
        <button class="btn small primary" onclick="viewFilled('${esc(t.id)}')">View</button>
        <button class="btn small danger" onclick="deleteFilled('${esc(t.id)}')">Delete</button>
      </div>
    </div>
  `).join('');
}

async function viewFilled(id) {
  const item = await api('GET', `/api/filled/${id}`);
  $viewModalTitle.textContent = item.name;
  $viewDescriptor.textContent = item.descriptor || '';
  $viewBody.textContent = item.body;
  openModal($viewModal);
}

async function deleteFilled(id) {
  if (!confirm('Delete this filled framework?')) return;
  await api('DELETE', `/api/filled/${id}`);
  loadFilled();
}

// =================== Util ===================
function esc(str) {
  const el = document.createElement('span');
  el.textContent = str || '';
  return el.innerHTML;
}

// =================== Init ===================
loadTemplates();
