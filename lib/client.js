// Generated from src/client.js by scripts/build.mjs; do not edit.
;(function () {
  const registry = window.__ModuleLoader__
  if (registry === undefined || typeof registry.load !== 'function') {
    console.error('@liuhange/dsh-regex-lab: window.__ModuleLoader__ is unavailable')
    return
  }
  registry.load({
    id: '@liuhange/dsh-regex-lab',
    factory: function (require) {
      var module = { exports: {} }
      var exports = module.exports
/**
 * Browser half: a regex playground beside the composer. Type a pattern, flags
 * and sample text; every match is highlighted as you type. Nothing leaves the
 * page — the host tool stays for scripting, this is the quick check.
 */
const React = require('react')

const h = React.createElement

const chipStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '4px',
  height: '24px',
  padding: '0 8px',
  borderRadius: '6px',
  border: 'none',
  background: 'transparent',
  color: 'var(--dsw-alias-text-secondary, inherit)',
  fontSize: '12px',
  cursor: 'pointer',
  whiteSpace: 'nowrap',
  userSelect: 'none',
}

const panelStyle = {
  position: 'absolute',
  bottom: '34px',
  left: '0',
  zIndex: 40,
  width: '380px',
  padding: '10px',
  borderRadius: '10px',
  border: '1px solid var(--dsw-alias-border, rgba(127,127,127,0.25))',
  background: 'var(--dsw-alias-surface-1, Canvas)',
  boxShadow: '0 10px 28px rgba(0,0,0,0.20)',
  fontSize: '12px',
}

const fieldStyle = {
  width: '100%',
  padding: '4px 6px',
  borderRadius: '6px',
  border: '1px solid var(--dsw-alias-border, rgba(127,127,127,0.3))',
  background: 'transparent',
  color: 'inherit',
  fontSize: '12px',
  fontFamily: 'ui-monospace, Consolas, monospace',
}

const labelStyle = { display: 'block', margin: '6px 0 3px', fontSize: '11px', opacity: 0.65 }

/** Compile safely: an invalid pattern is reported, never thrown at the UI. */
function compile(pattern, flags) {
  if (!pattern) return { regex: null, error: '' }
  try {
    return { regex: new RegExp(pattern, flags), error: '' }
  } catch (error) {
    return { regex: null, error: error instanceof Error ? error.message : String(error) }
  }
}

/** Split text into plain and matched segments for highlighting. */
function highlight(text, regex) {
  if (!regex || !text) return [{ text, hit: false }]
  const segments = []
  const source = regex.flags.includes('g') ? regex : new RegExp(regex.source, `${regex.flags}g`)
  source.lastIndex = 0
  let last = 0
  let guard = 0
  let match = source.exec(text)
  while (match !== null && guard < 500) {
    guard += 1
    if (match.index > last) segments.push({ text: text.slice(last, match.index), hit: false })
    segments.push({ text: match[0] || '∅', hit: true })
    last = match.index + match[0].length
    if (match[0].length === 0) source.lastIndex += 1
    match = source.exec(text)
  }
  if (last < text.length) segments.push({ text: text.slice(last), hit: false })
  return segments
}

function countMatches(text, regex) {
  if (!regex || !text) return 0
  const source = regex.flags.includes('g') ? regex : new RegExp(regex.source, `${regex.flags}g`)
  let count = 0
  while (source.exec(text) !== null && count < 5000) {
    count += 1
    if (source.lastIndex === 0) break
  }
  return count
}

function RegexLab() {
  const [open, setOpen] = React.useState(false)
  const [pattern, setPattern] = React.useState('\\d{4}-\\d{2}-\\d{2}')
  const [flags, setFlags] = React.useState('g')
  const [text, setText] = React.useState('2026-12-25 上线，2026-12-31 复盘')
  React.useEffect(() => {
    if (!open) return undefined
    const close = (event) => {
      if (event.target instanceof Element && event.target.closest('[data-dsh-regex-lab]')) return
      setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  const { regex, error } = compile(pattern, flags)
  const count = countMatches(text, regex)
  const segments = highlight(text, regex)

  return h('span', { 'data-dsh-regex-lab': '', style: { position: 'relative', display: 'inline-flex' } },
    h('button', { type: 'button', title: 'Regex lab (正则测试)', style: chipStyle, onClick: () => setOpen((v) => !v) }, '.* 正则'),
    open
      ? h('div', { style: panelStyle },
        h('label', { style: labelStyle }, '正则表达式'),
        h('input', { value: pattern, onChange: (event) => setPattern(event.target.value), style: fieldStyle, spellCheck: false }),
        h('label', { style: labelStyle }, '标志（g i m s u y）'),
        h('input', { value: flags, onChange: (event) => setFlags(event.target.value.replace(/[^gimsuyd]/g, '')), style: { ...fieldStyle, width: '80px' } }),
        h('label', { style: labelStyle }, '测试文本'),
        h('textarea', {
          value: text,
          rows: 4,
          onChange: (event) => setText(event.target.value),
          style: { ...fieldStyle, resize: 'vertical' },
        }),
        h('div', { style: { marginTop: '6px', fontSize: '11px', color: error ? '#d4380d' : 'inherit', opacity: error ? 1 : 0.7 } },
          error ? `✗ ${error}` : `✓ ${count} 处匹配`),
        h('div', {
          style: {
            marginTop: '6px',
            padding: '6px',
            borderRadius: '6px',
            background: 'var(--dsw-alias-surface-2, rgba(127,127,127,0.10))',
            fontFamily: 'ui-monospace, Consolas, monospace',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            maxHeight: '120px',
            overflowY: 'auto',
          },
        }, segments.map((seg, index) => seg.hit
          ? h('mark', { key: index, style: { background: '#ffe58f', color: '#613400', borderRadius: '2px' } }, seg.text)
          : h('span', { key: index }, seg.text))))
      : null)
}

module.exports = {
  name: 'regex-lab',
  inject: ['slots'],
  internals: { compile, highlight, countMatches },
  apply(ctx) {
    ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
      name: 'conversation.input.left',
      id: 'regex-lab',
      order: 40,
      inject: () => ({}),
    }, RegexLab))
  },
}

      return module.exports
    },
  })
})()
