# Regex Lab — test a regex right in the chat

No config. No API key. Offline. Zero dependencies.

- Live highlight view (⟦match⟧), match index/length, capture groups, replace preview
- Flags `g i m s u y` with validation
- 12 built-in templates: email, url, date, time, ipv4, phone-cn, hex-color, number, cjk, quoted, todo, markdown-link
- ReDoS guard: the regex runs in a short-lived child process with a 500ms timeout — a catastrophic-backtracking pattern is killed instead of freezing the agent

DSH ≥ 0.2.0 · any model · works offline

## Install

```bash
dsh plugin --profile web add @liuhange/dsh-regex-lab
```

Or from the command line:

```text
/regex /\d+/g  order 123 and 456
/regex template email  contact a@b.com
/regex list
```

## Tools

| Tool | What it does |
| --- | --- |
| `regex_lab_test` | run pattern (+flags, optional template, optional replace) on text; returns matches, groups and highlight |
| `regex_lab_templates` | list the 12 built-in templates with pattern, flags and example |
| `regex_lab_validate` | syntax-check a pattern/flags, warn about nested quantifiers and missing `g` |

## Compatibility

- `dsh` >= 0.2.2-rc.5 < 0.3.0, Node >= 20, MIT
- Zero dependencies, no network; input text capped at 100,000 chars, matches capped at 5,000

## Limits

Uses the host JavaScript engine's `RegExp` semantics (no lookbehind-free engine shim). Worker timeout is 500ms; raise it only if you edit the source.

---

If Regex Lab saved you a trip to regex101, a ⭐ on [github.com/liuhange789/dsh-regex-lab](https://github.com/liuhange789/dsh-regex-lab) helps others find it.

[中文说明](./README.zh.md)