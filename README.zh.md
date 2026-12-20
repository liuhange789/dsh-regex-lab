# 正则实验室 — 在对话里直接测正则

零配置 · 零密钥 · 离线可用 · 零依赖

- 高亮视图（⟦匹配⟧）、下标/长度、捕获分组、替换预览
- 支持 `g i m s u y` 标志位并校验合法性
- 12 个内置模板：邮箱、网址、日期、时间、IPv4、手机号、十六进制颜色、数字、中文、引号串、TODO、Markdown 链接
- ReDoS 保护：正则在独立子进程中运行、500ms 硬超时，灾难性回溯会被直接终止，不会卡死会话

DSH ≥ 0.2.0 · 任意模型 · 离线可用 · MIT

## 安装

```bash
dsh plugin --profile web add @liuhange/dsh-regex-lab
```

或在命令行里直接用：

```text
/regex /\d+/g  order 123 and 456
/regex template email  contact a@b.com
/regex list
```

## 工具与命令

| 工具 | 作用 |
| --- | --- |
| `regex_lab_test` | 按 pattern（+标志位、可选模板、可选替换）测试文本，返回匹配、分组与高亮 |
| `regex_lab_templates` | 列出 12 个内置模板（正则、标志位、示例） |
| `regex_lab_validate` | 校验语法，提示嵌套量词与缺少 `g` |
| `/regex /pattern/flags <文本>` · `/regex template <id> <文本>` · `/regex list` | 命令行入口 |

## 说明

- `dsh` >= 0.2.2-rc.5 < 0.3.0，Node >= 20，MIT；零依赖、不联网；输入上限 10 万字符，匹配上限 5000 条
- 语义遵循宿主 JavaScript 引擎的 `RegExp`；子进程超时 500ms

---

如果它让你少开一次 regex101，欢迎在 [github.com/liuhange789/dsh-regex-lab](https://github.com/liuhange789/dsh-regex-lab) 点一个 ⭐。

[English](./README.md)