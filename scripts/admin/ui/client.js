/* global document, window, fetch, FileReader */
// Browser side of the local admin (scripts/admin/server.ts). Plain JavaScript,
// no build step. All text is inserted with textContent, never as HTML.

const SECTIONS = ['Problem', 'Constraints', 'What I did', 'Result']
const SECTION_HINTS = {
  Problem: 'What was broken or missing, and who it hurt.',
  Constraints: "What you couldn't change: deadlines, compliance, legacy systems, team size, budget.",
  'What I did': 'Your decisions and the work. Bullets work well.',
  Result: 'Measurable outcomes where you have them: throughput, error rate, time saved, cost.'
}
const RULE_TEXT = {
  'blocked-term': 'Confidential name',
  email: 'Email address',
  phone: 'Phone number',
  'ip-address': 'IP address',
  'aws-account-id': 'AWS account ID',
  'aws-arn': 'AWS ARN',
  'insecure-link': 'Link must use https://',
  'link-domain': 'Link to a domain not on the allowed list (ALLOWED_LINK_HOSTS in scripts/confidentiality.ts)'
}

const $ = selector => document.querySelector(selector)
const el = (tag, props = {}, children = []) => {
  const node = Object.assign(document.createElement(tag), props)
  node.append(...children)
  return node
}

const state = { isNew: false, slugEdited: false, dirty: false, diagramSrc: null, checkTimer: null, checkRun: 0 }

async function api (path, body) {
  const response = await fetch(path, body === undefined
    ? {}
    : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const data = await response.json()
  if (!response.ok) throw Object.assign(new Error(data.error ?? 'Request failed'), { details: data.details })
  return data
}

const slugify = title => title.toLowerCase()
  .normalize('NFKD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '')
  .slice(0, 60)
  .replace(/-+$/, '')

function setStatus (text, isError = false) {
  const status = $('#status')
  status.replaceChildren(text)
  status.classList.toggle('error', isError)
}

// ---- Project list --------------------------------------------------------

async function loadList (currentSlug) {
  const { projects, termsConfigured } = await api('/api/projects')
  $('#terms-warning').hidden = termsConfigured
  $('#project-list').replaceChildren(...projects.map(project => {
    const button = el('button', { type: 'button', textContent: project.editable ? project.title : `${project.slug} (hand-edited)` })
    button.setAttribute('aria-current', String(project.slug === currentSlug))
    button.addEventListener('click', () => openProject(project.slug))
    return el('li', {}, [button])
  }))
}

const confirmDiscard = () => !state.dirty || window.confirm('Discard unsaved changes?')

async function openProject (slug) {
  if (!confirmDiscard()) return
  const result = await api(`/api/projects/${encodeURIComponent(slug)}`)
  if (!result.editable) {
    $('#editor').hidden = true
    $('#empty').hidden = true
    $('#notice').hidden = false
    $('#notice').replaceChildren(`content/projects/${slug}.mdx: ${result.reason} The form only handles the standard template, so this file stays as it is. Edit it in your editor.`)
    return
  }
  fillForm(result.draft, false)
  loadList(slug)
}

function newProject () {
  if (!confirmDiscard()) return
  const empty = {
    slug: '',
    meta: { title: '', summary: '', client: '', stack: [], order: '', links: [] },
    sections: Object.fromEntries(SECTIONS.map(heading => [heading, ''])),
    diagram: null
  }
  fillForm(empty, true)
  loadList(null)
  $('#title').focus()
}

// ---- Form ----------------------------------------------------------------

function linkRow (link = { label: '', href: '' }) {
  const label = el('input', { value: link.label, placeholder: 'Live app', className: 'link-label', autocomplete: 'off' })
  const href = el('input', { value: link.href, placeholder: 'https://…', className: 'link-href', autocomplete: 'off', spellcheck: false })
  const remove = el('button', { type: 'button', textContent: 'Remove' })
  const row = el('li', {}, [
    el('label', {}, ['Label', label]),
    el('label', {}, ['URL', href]),
    remove
  ])
  remove.addEventListener('click', () => { row.remove(); onEdit() })
  return row
}

function showDiagram (diagram) {
  state.diagramSrc = diagram?.src ?? null
  $('#diagram-fields').hidden = !diagram
  $('#diagram-alt').value = diagram?.alt ?? ''
  $('#diagram-caption').value = diagram?.caption ?? ''
  $('#diagram-src').textContent = diagram?.src ?? ''
  if (diagram) $('#diagram-preview').src = `/public${diagram.src}`
}

function fillForm (draft, isNew) {
  state.isNew = isNew
  state.slugEdited = !isNew
  $('#empty').hidden = true
  $('#notice').hidden = true
  $('#editor').hidden = false
  $('#editor-heading').textContent = isNew ? 'New case study' : `Editing ${draft.slug}.mdx`
  $('#title').value = draft.meta.title
  $('#slug').value = draft.slug
  $('#slug').readOnly = !isNew
  $('#summary').value = draft.meta.summary
  $('#client').value = draft.meta.client
  $('#stack').value = draft.meta.stack.join(', ')
  $('#order').value = draft.meta.order
  $('#links').replaceChildren(...draft.meta.links.map(linkRow))
  SECTIONS.forEach((heading, index) => { $(`#section-${index}`).value = draft.sections[heading] })
  showDiagram(draft.diagram)
  $('#diagram-warning').hidden = true
  $('#diagram-file').value = ''
  updateSlugPreview()
  setStatus('')
  state.dirty = false
  scheduleCheck()
}

function readForm () {
  const links = [...document.querySelectorAll('#links li')]
    .map(row => ({ label: row.querySelector('.link-label').value.trim(), href: row.querySelector('.link-href').value.trim() }))
    .filter(link => link.label || link.href)
  const order = $('#order').value.trim()
  return {
    slug: $('#slug').value.trim(),
    meta: {
      title: $('#title').value.trim(),
      summary: $('#summary').value.trim(),
      client: $('#client').value.trim(),
      stack: $('#stack').value.split(',').map(item => item.trim()).filter(Boolean),
      order: order === '' ? null : Number(order),
      links
    },
    sections: Object.fromEntries(SECTIONS.map((heading, index) => [heading, $(`#section-${index}`).value])),
    diagram: state.diagramSrc
      ? { src: state.diagramSrc, alt: $('#diagram-alt').value.trim(), caption: $('#diagram-caption').value.trim() }
      : null
  }
}

function updateSlugPreview () {
  $('#slug-preview').textContent = $('#slug').value || '…'
}

function onEdit () {
  state.dirty = true
  scheduleCheck()
}

// ---- Checks --------------------------------------------------------------

// Which form field holds a flagged piece of text, so the message says where to look
function locate (match) {
  const needle = match.toLowerCase().replace(/\s+/g, ' ')
  const fields = [
    ['Title', '#title'], ['Summary', '#summary'], ['Client', '#client'], ['Stack', '#stack'],
    ...SECTIONS.map((heading, index) => [heading, `#section-${index}`]),
    ['Diagram alt text', '#diagram-alt'], ['Diagram caption', '#diagram-caption']
  ]
  const field = fields.find(([, selector]) => $(selector).value.toLowerCase().replace(/\s+/g, ' ').includes(needle))
  if (field) return field[0]
  const inLinks = [...document.querySelectorAll('#links input')].some(input => input.value.toLowerCase().includes(needle))
  return inLinks ? 'Links' : 'the generated file'
}

function renderChecks ({ errors = [], issues = [], mdxError = null }) {
  const items = [
    ...errors.map(error => el('li', { className: 'bad', textContent: error })),
    ...issues.map(issue => el('li', { className: 'bad', textContent: `${RULE_TEXT[issue.rule] ?? issue.rule} in ${locate(issue.match)}: "${issue.match}"` })),
    ...(mdxError ? [el('li', { className: 'bad', textContent: `MDX syntax: ${mdxError} (escape a literal < or { with a backslash)` })] : [])
  ]
  const ok = items.length === 0
  $('#checks').replaceChildren(...(ok ? [el('li', { className: 'ok', textContent: '✓ All checks pass' })] : items))
  $('#save').disabled = !ok
  // Shown next to Save, which stays on screen while the Checks panel may not
  const summary = $('#check-summary')
  summary.textContent = ok ? '✓ Ready to save' : `${items.length} problem${items.length === 1 ? '' : 's'}: see Checks`
  summary.classList.toggle('bad', !ok)
}

function scheduleCheck () {
  $('#save').disabled = true
  $('#check-summary').textContent = 'Checking…'
  $('#check-summary').classList.remove('bad')
  window.clearTimeout(state.checkTimer)
  state.checkTimer = window.setTimeout(runCheck, 350)
}

async function runCheck () {
  const run = ++state.checkRun
  const draft = readForm()
  if (!draft.slug) {
    renderChecks({ errors: ['Add a title (or slug) to start.'] })
    return
  }
  try {
    const result = await api('/api/check', { draft })
    if (run === state.checkRun) renderChecks(result)
  } catch (error) {
    if (run === state.checkRun) renderChecks({ errors: [error.message] })
  }
}

// ---- Save and upload -----------------------------------------------------

async function save (event) {
  event.preventDefault()
  const draft = readForm()
  $('#save').disabled = true
  setStatus('Saving…')
  try {
    const result = await api('/api/save', { draft, isNew: state.isNew })
    state.isNew = false
    state.dirty = false
    $('#slug').readOnly = true
    $('#editor-heading').textContent = `Editing ${draft.slug}.mdx`
    const preview = el('a', { href: result.previewUrl, target: '_blank', rel: 'noopener', textContent: 'preview it' })
    $('#status').classList.remove('error')
    $('#status').replaceChildren(`Saved ${result.file}. With npm run dev running, `, preview, '.')
    await loadList(draft.slug)
    scheduleCheck()
  } catch (error) {
    if (error.details) renderChecks(error.details)
    setStatus(error.message, true)
    $('#save').disabled = false
  }
}

const readAsBase64 = file => new Promise((resolve, reject) => {
  const reader = new FileReader()
  reader.addEventListener('load', () => resolve(String(reader.result).split(',')[1] ?? ''))
  reader.addEventListener('error', () => reject(reader.error))
  reader.readAsDataURL(file)
})

async function uploadDiagram () {
  const file = $('#diagram-file').files[0]
  if (!file) return
  const slug = $('#slug').value.trim()
  const warning = $('#diagram-warning')
  if (!slug) {
    warning.hidden = false
    warning.textContent = 'Add a title or slug first: the image is stored under public/projects/<slug>/.'
    $('#diagram-file').value = ''
    return
  }
  try {
    const result = await api('/api/upload', { slug, filename: file.name, data: await readAsBase64(file) })
    showDiagram({ src: result.src, alt: $('#diagram-alt').value, caption: $('#diagram-caption').value })
    warning.hidden = !result.warning
    warning.textContent = result.warning ?? ''
    onEdit()
    $('#diagram-alt').focus()
  } catch (error) {
    warning.hidden = false
    const details = error.details?.issues?.map(issue => `${RULE_TEXT[issue.rule] ?? issue.rule}: "${issue.match}"`).join('; ')
    warning.textContent = details ? `${error.message} ${details}` : error.message
    $('#diagram-file').value = ''
  }
}

// ---- Wiring --------------------------------------------------------------

function init () {
  $('#sections').append(...SECTIONS.map((heading, index) =>
    el('label', {}, [
      heading,
      el('span', { className: 'hint', textContent: SECTION_HINTS[heading] }),
      el('textarea', { id: `section-${index}`, rows: heading === 'What I did' ? 10 : 5 })
    ])))

  $('#editor').addEventListener('input', event => {
    if (event.target.id === 'diagram-file') return
    if (event.target.id === 'slug') state.slugEdited = true
    if (event.target.id === 'title' && state.isNew && !state.slugEdited) $('#slug').value = slugify($('#title').value)
    updateSlugPreview()
    onEdit()
  })
  $('#editor').addEventListener('submit', save)
  $('#new-project').addEventListener('click', newProject)
  $('#add-link').addEventListener('click', () => {
    $('#links').append(linkRow())
    $('#links li:last-child input').focus()
    onEdit()
  })
  $('#diagram-file').addEventListener('change', uploadDiagram)
  $('#remove-diagram').addEventListener('click', () => { showDiagram(null); onEdit() })
  window.addEventListener('beforeunload', event => { if (state.dirty) event.preventDefault() })

  loadList(null).catch(error => setStatus(error.message, true))
}

init()
