const { execFileSync } = require('node:child_process')
const { mkdtempSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const path = require('node:path')
const assert = require('node:assert/strict')

const root = path.resolve(__dirname, '..')
function catalog() {
  const dir = mkdtempSync(path.join(tmpdir(), 'korex-manual-'))
  try {
    execFileSync(process.execPath, [
      require.resolve('typescript/bin/tsc'), 'src/data/manual/modules.ts',
      '--outDir', dir, '--module', 'commonjs', '--target', 'es2022', '--skipLibCheck',
    ], { cwd: root, stdio: 'inherit' })
    return require(path.join(dir, 'modules.js')).MANUAL_MODULES
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

function validate(modules) {
  const ids = new Set()
  const codes = new Set()
  const filled = value => typeof value === 'string' && value.trim().length > 0
  const tuple = (items, size) => Array.isArray(items) && items.length === size && items.every(filled)
  assert.ok(modules.length, 'Catálogo vacío')
  for (const m of modules) {
    assert.ok(filled(m.id) && !ids.has(m.id) && filled(m.title) && m.procedures.length, 'Módulo inválido o repetido: ' + m.id)
    ids.add(m.id)
    for (const p of m.procedures) {
      const code = p.code
      assert.ok(filled(code) && !codes.has(code), 'Código ausente o repetido: ' + code)
      codes.add(code)
      for (const key of ['name', 'summary', 'concept']) assert.ok(filled(p[key]), code + ' requiere ' + key)
      assert.ok(p.steps.length && p.steps.every((s, i) => s.number === i + 1 && filled(s.title) && filled(s.description)), code + ' tiene pasos incompletos o desordenados')
      assert.ok(tuple(p.example, 3), code + ' requiere situación, acción y verificación')
      assert.ok(p.faq?.length && p.faq.every(pair => tuple(pair, 2)), code + ' requiere preguntas y respuestas')
    }
  }
  return [...codes].sort()
}

function checkImpact(files) {
  const content = 'src/data/manual/modules.ts'
  const changes = files.filter(f => !f.startsWith('src/data/manual/') &&
    /^(src\/|prisma\/|SQL\/|deploy\/|public\/(?!manual\/)|server\.js$|next\.config\.|web\.config$)|\.(sql|bat|ps1)$/i.test(f))
  assert.ok(!changes.length || files.includes(content),
    'Actualiza ' + content + ' según .agents/skills/manual-updater/SKILL.md. Cambios detectados:\n' + changes.join('\n'))
}

if (require.main === module) {
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }).split('\0').filter(Boolean)
  const base = process.argv[2] || 'HEAD'
  const files = git('diff', '--name-only', '--no-renames', '-z', base, '--')
    .concat(git('ls-files', '--others', '--exclude-standard', '-z'))
  checkImpact(files)
  const modules = catalog()
  console.log('Manual verificado:', modules.length, 'módulos y', validate(modules).length, 'guías. Base:', base)
}
module.exports = { catalog, validate, checkImpact }
