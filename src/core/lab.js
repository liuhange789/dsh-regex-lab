/**
 * Regex Lab core: runs user regexes in a short-lived child process with a hard
 * timeout (ReDoS guard), collects every match, and renders highlighted text.
 */
import { spawnSync } from 'node:child_process'

const CHILD = `
const [pattern, flags, text, optsRaw] = process.argv.slice(1);
try {
  const opts = JSON.parse(optsRaw);
  const re = new RegExp(pattern, flags);
  const global = flags.includes('g');
  const matches = [];
  let m;
  let guard = 0;
  if (global) {
    re.lastIndex = 0;
    while ((m = re.exec(text)) !== null && guard < 5000) {
      guard += 1;
      matches.push({ index: m.index, length: m[0].length, text: m[0], groups: Array.from(m).slice(1) });
      if (m[0].length === 0) re.lastIndex += 1;
      if (re.lastIndex > text.length) break;
    }
  } else {
    m = re.exec(text);
    if (m) matches.push({ index: m.index, length: m[0].length, text: m[0], groups: Array.from(m).slice(1) });
  }
  const replaced = typeof opts.replace === 'string' ? text.replace(new RegExp(pattern, flags), opts.replace) : undefined;
  process.stdout.write(JSON.stringify({ ok: true, matches, replaced }));
} catch (e) {
  process.stdout.write(JSON.stringify({ ok: false, error: e && e.message ? e.message : String(e) }));
}
`

export const TEST_TIMEOUT_MS = 500
export const VALID_FLAGS = 'dgimsuvy'

export function isValidFlags(flags) {
  const s = String(flags ?? '')
  const seen = new Set()
  for (const ch of s) {
    if (!VALID_FLAGS.includes(ch) || seen.has(ch)) return false
    seen.add(ch)
  }
  return true
}

/** Returns matched ranges [{index,length,text,groups}]. */
export function runRegex(pattern, flags, text, options = {}, timeoutMs = TEST_TIMEOUT_MS) {
  pattern = String(pattern ?? '')
  flags = String(flags ?? '')
  text = String(text ?? '')
  if (!pattern) return { ok: false, timedOut: false, error: 'Pattern is empty', matches: [] }
  if (!isValidFlags(flags)) return { ok: false, timedOut: false, error: `Invalid flags "${flags}" (allowed: unique chars from ${VALID_FLAGS})`, matches: [] }
  if (text.length > 100000) return { ok: false, timedOut: false, error: 'Input text exceeds 100,000 characters; trim it first.', matches: [] }
  const child = spawnSync(
    process.execPath,
    ['-e', CHILD, pattern, flags, text, JSON.stringify({ replace: typeof options.replace === 'string' ? options.replace : null })],
    {
      encoding: 'utf8',
      timeout: Math.min(2000, Math.max(50, Number(timeoutMs) || TEST_TIMEOUT_MS)),
      killSignal: 'SIGKILL',
      maxBuffer: 16 * 1024 * 1024,
      windowsHide: true,
    },
  )
  if (child.error && child.error.code === 'ETIMEDOUT') {
    return {
      ok: false,
      timedOut: true,
      error: `Pattern took longer than ${timeoutMs}ms — likely catastrophic backtracking (ReDoS). Aborted.`,
      matches: [],
    }
  }
  if (child.status !== 0 && child.signal) {
    return { ok: false, timedOut: true, error: 'Pattern was aborted after the time limit (possible ReDoS).', matches: [] }
  }
  let parsed
  try {
    parsed = JSON.parse(child.stdout || '{}')
  } catch {
    return { ok: false, timedOut: false, error: `Regex worker failed: ${(child.stderr || child.stdout || 'no output').slice(0, 300)}`, matches: [] }
  }
  if (!parsed.ok) return { ok: false, timedOut: false, error: parsed.error || 'invalid regex', matches: [] }
  return { ok: true, timedOut: false, matches: parsed.matches ?? [], replaced: parsed.replaced }
}

/** Wrap each match in markers: defaults ⟦ and ⟧. Overlaps are clipped to first come. */
export function highlight(text, matches, open = '⟦', close = '⟧') {
  const src = String(text ?? '')
  const list = [...(matches ?? [])]
    .filter((m) => m && m.length > 0 && m.index >= 0 && m.index < src.length)
    .sort((a, b) => a.index - b.index)
  let out = ''
  let cursor = 0
  for (const m of list) {
    const start = Math.max(m.index, cursor)
    const end = Math.min(src.length, m.index + m.length)
    if (end <= start) continue
    out += src.slice(cursor, start) + open + src.slice(start, end) + close
    cursor = end
  }
  out += src.slice(cursor)
  return out
}

export function formatLabResult(pattern, flags, text, outcome) {
  const head = `## /${pattern || '(empty)'}/${flags || ''}`
  if (!outcome.ok) {
    return `${head}\n\n❌ ${outcome.error}\n${pattern ? '\n(Note: use the `src` tool with template= to avoid shell quoting; inside the run Regex Lab calls RegExp directly.)' : ''}`.trimEnd()
  }
  const lines = [`${head} — ${outcome.matches.length} match(es)`]
  if (!outcome.matches.length) {
    lines.push('', 'No match.')
    return lines.join('\n')
  }
  lines.push('', highlight(text, outcome.matches))
  lines.push('')
  outcome.matches.slice(0, 200).forEach((m, i) => {
    lines.push(`${i + 1}. index ${m.index}–${m.index + m.length}: \`${m.text}\`${m.groups.length ? ` · groups: ${m.groups.map((g, gi) => `$${gi + 1}=${g === undefined ? '∅' : JSON.stringify(g)}`).join(', ')}` : ''}`)
  })
  if (outcome.matches.length > 200) lines.push(`… and ${outcome.matches.length - 200} more`)
  if (outcome.replaced !== undefined) lines.push('', `replaced → ${outcome.replaced}`)
  return lines.join('\n')
}

/** Built-in template library. */
export const TEMPLATES = [
  { id: 'email', name: { en: 'Email', zh: '邮箱' }, pattern: '[\\w.+-]+@[\\w-]+(?:\\.[\\w-]+)+', flags: 'g', example: 'reach me at hello@example.com or sales@foo.cn' },
  { id: 'url', name: { en: 'URL', zh: '网址' }, pattern: 'https?://[\\w.-]+(?:/[\\w./?%&=+#-]*)?', flags: 'g', example: 'docs at https://github.com/liuhange789/dsh-regex-lab and mirror http://example.org/' },
  { id: 'date', name: { en: 'Date (YYYY-MM-DD)', zh: '日期' }, pattern: '\\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\\d|3[01])', flags: 'g', example: 'filed 2026-12-18, updated 2026-12-20, draft 2026-13-40' },
  { id: 'time', name: { en: 'Time (HH:MM)', zh: '时间' }, pattern: '\\b(?:[01]\\d|2[0-3]):[0-5]\\d\\b', flags: 'g', example: 'standup 09:30, review 14:05, invalid 25:99' },
  { id: 'ipv4', name: { en: 'IPv4', zh: 'IPv4 地址' }, pattern: '\\b(?:(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)\\b', flags: 'g', example: 'gateway 192.168.1.1, dns 8.8.8.8, bogus 999.1.1.1' },
  { id: 'phone-cn', name: { en: 'China mobile phone', zh: '中国大陆手机号' }, pattern: '\\b1[3-9]\\d{9}\\b', flags: 'g', example: 'call 13800138000 or 19912345678, not 12345678901' },
  { id: 'hex-color', name: { en: 'Hex color', zh: '十六进制颜色' }, pattern: '#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})\\b', flags: 'g', example: 'bg #fff, primary #1f6feb, border #12345' },
  { id: 'number', name: { en: 'Number', zh: '数字（含小数/负号）' }, pattern: '-?\\d+(?:\\.\\d+)?', flags: 'g', example: 'delta -3.5, total 1280, rate 0.75' },
  { id: 'cjk', name: { en: 'CJK text', zh: '中文片段' }, pattern: '[\\u4e00-\\u9fff]+', flags: 'g', example: 'Hello 你好，this is 测试 text 2026' },
  { id: 'quoted', name: { en: 'Quoted string', zh: '引号内字符串' }, pattern: '"(?:[^"\\\\]|\\\\.)*"', flags: 'g', example: 'name: "dsh-regex-lab", note "escaped \\" quote"' },
  { id: 'todo', name: { en: 'TODO / FIXME', zh: 'TODO / FIXME 注释' }, pattern: '\\b(?:TODO|FIXME|HACK|XXX)\\b[:\\s][^\\n]*', flags: 'gi', example: '// TODO: add tests\\n// FIXME: timeout\\n// nothing here' },
  { id: 'markdown-link', name: { en: 'Markdown link', zh: 'Markdown 链接' }, pattern: '\\[([^\\]]+)\\]\\(([^)]+)\\)', flags: 'g', example: 'see [docs](https://example.com/a) and [issues](https://example.com/b)' },
]

export function getTemplate(id) {
  return TEMPLATES.find((t) => t.id === String(id ?? '').toLowerCase()) ?? null
}

export function renderTemplates() {
  const lines = ['## Regex Lab templates', '', '| id | name | pattern | flags | example |', '| --- | --- | --- | --- | --- |']
  for (const t of TEMPLATES) lines.push(`| \`${t.id}\` | ${t.name.en} / ${t.name.zh} | \`${t.pattern.replace(/\|/g, '\\|')}\` | ${t.flags} | ${t.example.replace(/\n/g, '\\n').replace(/\|/g, '\\|')} |`)
  lines.push('', 'Use `regex_lab_test` with `template: "<id>"` to run one on your text.')
  return lines.join('\n')
}