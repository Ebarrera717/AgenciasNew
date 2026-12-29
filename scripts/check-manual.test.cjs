const { test } = require('node:test')
const assert = require('node:assert/strict')
const { checkImpact, validate } = require('./check-manual.cjs')

const guide = {
  code: 'MOD-01', name: 'Consulta', summary: 'Buscar un documento', concept: 'Consulta por número.',
  steps: [{ number: 1, title: 'Buscar', description: 'Introduce el número.' }],
  example: ['Documento 45', 'Busca 45', 'Comprueba el número.'],
  faq: [['¿No aparece?', 'Comprueba los filtros.']],
}
const moduleWith = (...procedures) => [{ id: 'consulta', title: 'Consulta', procedures }]

test('exige documentación incluso si solo cambia un procedimiento o una API', () => {
  for (const file of ['SQL/SP/consulta.sql', 'src/app/api/consulta/route.ts', 'src/components/Consulta.tsx',
    'prisma/schema.prisma', 'deploy/setup.js', 'public/logo.png', 'server.js', 'Actualizar.bat']) {
    assert.throws(() => checkImpact([file, 'README.md']), /Actualiza/)
    checkImpact([file, 'src/data/manual/modules.ts'])
  }
})
test('admite mantenimiento del material de ayuda', () => {
  checkImpact(['src/data/manual/lessons.ts', 'public/manual/MOD-01.webp'])
})
test('admite guías nuevas y rechaza códigos duplicados', () => {
  assert.deepEqual(validate(moduleWith(guide, { ...guide, code: 'MOD-02' })), ['MOD-01', 'MOD-02'])
  assert.throws(() => validate(moduleWith(guide, guide)), /repetido/)
})
test('detecta pasos desordenados, ejemplos incompletos y respuestas vacías', () => {
  for (const patch of [{ steps: [{ ...guide.steps[0], number: 2 }] }, { example: ['A', 'B'] },
    { faq: [] }, { faq: [['Pregunta', ' ']] }]) {
    assert.throws(() => validate(moduleWith({ ...guide, ...patch })), /MOD-01/)
  }
})
