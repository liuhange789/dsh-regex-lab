import test from 'node:test'
import assert from 'node:assert/strict'
import { apply, inject, name } from '../src/index.js'
import { TEMPLATES, getTemplate, highlight, isValidFlags, renderTemplates, runRegex } from '../src/core/lab.js'

function mockCtx() {
  const tools = new Map()
  const commands = new Map()
  return {
    tools,
    commands,
    ctx: {
      log() {},
      tools: { register: (d) => { tools.set(d.name, d); return () => tools.delete(d.name) } },
      commands: { register: (d) => { commands.set(d.name, d); return () => commands.delete(d.name) } },
    },
  }
}

test('plugin contract: 3 tools + 1 command', () => {
  const { ctx, tools, commands } = mockCtx()
  const dispose = apply(ctx)
  assert.equal(name, 'dsh-regex-lab')
  assert.deepEqual([...inject].sort(), ['commands', 'tools'])
  assert.deepEqual([...tools.keys()].sort(), ['regex_lab_templates', 'regex_lab_test', 'regex_lab_validate'])
  assert.deepEqual([...commands.keys()], ['regex'])
  dispose()
  assert.equal(tools.size, 0)
  assert.equal(commands.size, 0)
})

test('isValidFlags + highlight', () => {
  assert.equal(isValidFlags('gims'), true)
  assert.equal(isValidFlags('gg'), false)
  assert.equal(isValidFlags('x'), false)
  assert.equal(highlight('a1 b22 c', [{ index: 1, length: 1 }, { index: 4, length: 2 }]), 'a⟦1⟧ b⟦22⟧ c')
  assert.equal(highlight('abc', []), 'abc')
})

test('runRegex finds all matches, groups, replace and rejects bad flags', () => {
  const r = runRegex('(\\d+)', 'g', 'order 12 and 345')
  assert.equal(r.ok, true)
  assert.equal(r.matches.length, 2)
  assert.equal(r.matches[0].text, '12')
  assert.deepEqual(r.matches[1].groups, ['345'])
  const rep = runRegex('(\\w+)@(\\w+)', 'g', 'me@host', { replace: '$2:$1' })
  assert.equal(rep.replaced, 'host:me')
  const bad = runRegex('(', 'g', 'x')
  assert.equal(bad.ok, false)
  assert.ok(bad.error.length > 0)
  assert.equal(runRegex('a', 'zz', 'a').ok, false)
  assert.equal(runRegex('', 'g', 'a').ok, false)
})

test('templates: library non-empty, email template matches, renderTemplates lists ids', () => {
  assert.ok(TEMPLATES.length >= 10)
  const t = getTemplate('email')
  assert.ok(t)
  const out = runRegex(t.pattern, t.flags, t.example)
  assert.equal(out.ok, true)
  assert.ok(out.matches.length >= 2)
  const text = renderTemplates()
  assert.match(text, /email/)
  assert.match(text, /phone-cn/)
  assert.equal(getTemplate('nope'), null)
})

test('tools and command work end to end', async () => {
  const { ctx, tools, commands } = mockCtx()
  apply(ctx)
  const res = await tools.get('regex_lab_test').execute({ pattern: '\\d+', flags: 'g', text: 'a1 b22' })
  assert.match(res, /2 match\(es\)/)
  assert.match(res, /⟦1⟧/)
  const viaTpl = await tools.get('regex_lab_test').execute({ template: 'url', text: 'go https://a.example.com/x now' })
  assert.match(viaTpl, /1 match/)
  const val = await tools.get('regex_lab_validate').execute({ pattern: '(', flags: 'g' })
  assert.match(val, /Invalid/)
  const val2 = await tools.get('regex_lab_validate').execute({ pattern: '\\d+', flags: 'g' })
  assert.match(val2, /valid/)
  const cmd = await commands.get('regex').handler({ rawInput: '/\\d+/g  x9 y88' })
  assert.equal(cmd.kind, 'success')
  assert.match(cmd.text, /2 match/)
  const cmd2 = await commands.get('regex').handler({ rawInput: 'template nope hi' })
  assert.equal(cmd2.kind, 'error')
})