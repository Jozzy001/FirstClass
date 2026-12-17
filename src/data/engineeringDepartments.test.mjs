import assert from 'node:assert/strict'
import * as D from './engineeringDepartments.js'
assert.equal(D.ENGINEERING_DEPARTMENTS.length, 13)
const ids = new Set(D.ENGINEERING_DEPARTMENTS.map((d) => d.id)); assert.equal(ids.size, 13)
const sorted = [...D.ENGINEERING_DEPARTMENTS.map((d) => d.name)]; assert.deepEqual(sorted, [...sorted].sort(), 'alphabetical, standing alone')
for (const d of D.ENGINEERING_DEPARTMENTS) {
  assert.ok(d.name.endsWith('Engineering'), d.name)
  assert.ok(d.about.length > 40, d.name)
  for (const k of ['studies', 'careers', 'skills']) assert.ok(d[k].length >= 4, d.name + ' ' + k)
}
assert.equal(D.matchEngineeringDepartment('Chemical').id, 'chemical')
assert.equal(D.matchEngineeringDepartment('  chemical ENGINEERING ').id, 'chemical')
assert.equal(D.matchEngineeringDepartment('Electrical/Electronic').id, 'electrical')
assert.equal(D.matchEngineeringDepartment('Metallurgical and Materials Engineering').id, 'metallurgical')
assert.equal(D.matchEngineeringDepartment('Biochemistry'), null)
assert.equal(D.matchEngineeringDepartment(''), null)
assert.equal(D.hasDepartmentPicker('Engineering'), true); assert.equal(D.hasDepartmentPicker('Law'), false)
console.log('departments ok')
