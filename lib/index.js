import { createLogger, registerCommand, registerTool } from './kit/host.js'
import { TEMPLATES, formatLabResult, getTemplate, renderTemplates, runRegex } from './core/lab.js'

export const name = 'dsh-regex-lab'
export const inject = ['commands', 'tools']

function resolve(pattern, flags, templateId) {
  const tpl = getTemplate(templateId)
  const p = pattern || tpl?.pattern || ''
  const f = flags || (tpl ? tpl.flags : 'g')
  return { p, f, tpl }
}

export function apply(ctx) {
  const log = createLogger(ctx, name)
  const disposers = []

  disposers.push(
    registerTool(ctx, {
      name: 'regex_lab_test',
      description:
        'Test a regular expression against text inside the chat. Returns every match with index, length and capture groups, a highlighted view (⟦match⟧), optional replacement, and flags g/i/m/s/u/y. Runs in a sandboxed child process with a 500ms timeout so ReDoS patterns cannot freeze the agent. Pass template (email, url, date, time, ipv4, phone-cn, hex-color, number, cjk, quoted, todo, markdown-link) to start from a built-in pattern.',
      parameters: {
        type: 'object',
        additionalProperties: false,
        required: ['text'],
        properties: {
          pattern: { type: 'string', description: 'Regex source without slashes, e.g. \\\\b1[3-9]\\\\d{9}\\\\b' },
          flags: { type: 'string', description: 'Regex flags (subset of g i m s u y d), default "g" when a template is used' },
          text: { type: 'string', description: 'Text to test against (max 100,000 chars)' },
          template: { type: 'string', description: 'Optional built-in template id; pattern overrides it when given' },
          replace: { type: 'string', description: 'Optional replacement string ($1, $& supported) to preview a replace' },
        },
      },
      async execute(args) {
        const { p, f } = resolve(args.pattern, args.flags, args.template)
        if (!p) return 'Provide pattern or template. Use regex_lab_templates to see built-ins.'
        const outcome = runRegex(p, f, args.text, { replace: args.replace })
        log.info(`regex_lab_test /${p}/${f} → ${outcome.ok ? outcome.matches.length + ' match(es)' : 'error'}`)
        return formatLabResult(p, f, args.text, outcome)
      },
    }),
  )

  disposers.push(
    registerTool(ctx, {
      name: 'regex_lab_templates',
      description: 'List the built-in Regex Lab templates (email, url, date, time, ipv4, phone-cn, hex-color, number, cjk, quoted, todo, markdown-link) with their patterns, flags and examples.',
      parameters: { type: 'object', additionalProperties: false, properties: {} },
      async execute() {
        return renderTemplates()
      },
    }),
  )

  disposers.push(
    registerTool(ctx, {
      name: 'regex_lab_validate',
      description: 'Check whether a regex pattern and its flags are valid JavaScript syntax without running it on any text.',
      parameters: {
        type: 'object',
        additionalProperties: false,
        required: ['pattern'],
        properties: {
          pattern: { type: 'string', description: 'Regex source to validate' },
          flags: { type: 'string', description: 'Flags to validate' },
        },
      },
      async execute(args) {
        const p = String(args.pattern ?? '')
        const f = String(args.flags ?? '')
        try {
          new RegExp(p, f)
          const warnings = []
          if (/\((?:[^()]|\\.)*[+*]\)[+*]/.test(p) || /(\\w|\\d|\\.)\+.*\1\+/.test(p)) warnings.push('nested quantifiers detected — possible catastrophic backtracking on long input')
          if (f.includes('g') === false && p) warnings.push('no g flag: only the first match will be shown')
          return `✅ /${p}/${f} is valid.${warnings.length ? '\n\n' + warnings.map((w) => `- ⚠️ ${w}`).join('\n') : ''}`
        } catch (error) {
          return `❌ Invalid: ${error.message}`
        }
      },
    }),
  )

  disposers.push(
    registerCommand(ctx, {
      name: 'regex',
      description: 'Regex Lab: /regex /pattern/flags  <text>   or  /regex template <id> <text>',
      input: '/pattern/flags <text> | template <id> <text>',
      handler: async (raw) => {
        const input = String(typeof raw === 'string' ? raw : raw?.rawInput ?? '').trim()
        if (!input) return 'Usage: /regex /\\d+/g  a1 b22  ·  /regex template email  contact a@b.com'
        if (input.startsWith('list')) return TEMPLATES.map((t) => `${t.id}: /${t.pattern}/${t.flags}`).join('\n')
        const tplMatch = input.match(/^template\s+(\S+)\s+([\s\S]+)$/)
        if (tplMatch) {
          const t = getTemplate(tplMatch[1])
          if (!t) throw new Error(`Unknown template "${tplMatch[1]}". Try: ${TEMPLATES.map((x) => x.id).join(', ')}`)
          const outcome = runRegex(t.pattern, t.flags, tplMatch[2])
          if (!outcome.ok) throw new Error(formatLabResult(t.pattern, t.flags, tplMatch[2], outcome))
          return formatLabResult(t.pattern, t.flags, tplMatch[2], outcome)
        }
        const m = input.match(/^\/(.*)\/([a-z]*)\s+([\s\S]+)$/)
        if (!m) throw new Error('Expected "/pattern/flags <text>". Example: /regex /\\d+/g order 123 and 456')
        const outcome = runRegex(m[1], m[2], m[3])
        if (!outcome.ok) throw new Error(formatLabResult(m[1], m[2], m[3], outcome))
        return formatLabResult(m[1], m[2], m[3], outcome)
      },
    }),
  )

  return () => {
    for (const dispose of disposers) {
      try {
        dispose?.()
      } catch {
        // best effort
      }
    }
  }
}