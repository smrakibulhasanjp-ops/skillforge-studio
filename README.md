# SkillForge Studio

> **Visual IDE, 10-Point Quality Linter, Trigger Simulator & Cross-Agent Converter for AI Coding Agent Skills — 100% client-side, zero build.**

![SkillForge Studio Banner](./assets/banner.svg)

Writing reliable `SKILL.md` files for **Google Antigravity**, **Claude Code**, **OpenAI Codex**, and **Cursor** usually means guessing YAML frontmatter, hand-checking token budgets, and copy-pasting the same workflow into four different directory structures.

**SkillForge Studio** is a zero-dependency browser IDE that lets you author once, lint against 10 production-grade quality rules, test whether an agent router will trigger your skill on real user prompts, and export ready-to-drop configs + install scripts for every major coding agent.

---

## Core Features

- **Visual + Raw Dual-Mode Editor** — Build skills with structured inputs (`name` auto-slugifier, `description` trigger hints, reorderable protocol steps, verification checklists, anti-patterns, scope boundaries) or edit raw `SKILL.md` Markdown directly with two-way sync.
- **6 Built-In Starter Templates** — Launch instantly from *Code Review Runbook* (preloaded), *Incident Triage*, *Frontend UI Polish*, *Database Migration Guard*, *Custom API Integration*, or *Blank Skill*.
- **Real-Time 0–100 Health Linter + Clickable Quick Fixes** — Audits 10 concrete engineering quality checks as you type and lets you click **Quick Fix** to auto-scaffold missing sections or repair frontmatter.
- **4-Target Cross-Agent Converter** — Compiles your skill live into:
  1. **Google Antigravity** (`.agents/skills/<name>/SKILL.md` + `skills.json` snippet)
  2. **Claude Code** (`.claude/skills/<name>/SKILL.md` + `CLAUDE.md` reference block)
  3. **OpenAI Codex** (`.codex/skills/<name>/SKILL.md` + `AGENTS.md` instruction block)
  4. **Cursor Rule** (`.cursor/rules/<name>.mdc` with valid MDC frontmatter)
- **Trigger Router Simulator** — Paste any sample user prompt to inspect heuristic match score, matched keywords, `"Do not use when..."` boundary conflicts, and actionable suggestions to sharpen your skill description.
- **One-Click Exports & Multi-Agent Installers** — Copy active output, download `SKILL.md`, or generate a self-contained `.sh` / `.ps1` installer script that writes your skill into every checked agent directory at once.

---

## 0–100 Linter Scoring Rubric

Every check is worth **10 points** (`PASS = 10`, `WARN = 5`, `FAIL = 0`):

| # | Diagnostic Check | Pass Criteria |
| :-: | :--- | :--- |
| 1 | **Valid YAML Frontmatter** | Starts with `--- ... ---` containing both `name:` and `description:` |
| 2 | **Kebab-Case Skill Name** | Lowercase letters, digits, and single hyphens (`3–48` chars, e.g. `code-review-runbook`) |
| 3 | **Third-Person Trigger Precision** | `60–380` chars, starts with third-person action phrasing, includes concrete trigger cues, avoids vague filler (`"helps with code"`) |
| 4 | **Progressive Disclosure Token Budget** | Estimated tokens (`words × 1.33`) `≤ 1400` (`WARN` at `1401–2000`, `FAIL` at `> 2000`) |
| 5 | **Verification Checklist** | Contains explicit verification section or `- [ ]` completion criteria |
| 6 | **Explicit Scope Boundaries** | Defines negative scope (`Do not use when...` / `Out of scope`) to prevent false triggers |
| 7 | **Concrete Output Format** | Specifies deterministic output structure, headings, or fenced template |
| 8 | **Zero Generic Prompt Bloat** | Free of low-signal filler phrases (`"act as an expert"`, `"be thorough"`, `"always try your best"`) |
| 9 | **Structured Protocol Headings** | Uses an H1 title, at least 3 H2 sections, and numbered actionable steps |
| 10 | **Cross-Agent Portability** | Avoids hardcoding single-vendor paths inside instructions when targeting multiple runtimes |

---

## Supported Export Targets

| Target | Primary File | Companion Config Generated |
| :--- | :--- | :--- |
| **Google Antigravity** | `.agents/skills/<name>/SKILL.md` | `skills.json` registry snippet |
| **Claude Code** | `.claude/skills/<name>/SKILL.md` | `CLAUDE.md` pointer block |
| **OpenAI Codex** | `.codex/skills/<name>/SKILL.md` | `AGENTS.md` instruction block |
| **Cursor** | `.cursor/rules/<name>.mdc` | Native `.mdc` frontmatter (`description`, `globs`, `alwaysApply`) |

---

## Run Locally or Deploy to GitHub Pages

SkillForge Studio has **zero build steps and zero external CDN dependencies**.

### Local Offline Use
Open [`index.html`](./index.html) directly in any modern browser (`file://` works out of the box), or serve locally:

```bash
python -m http.server 8080
```

### Deploy on GitHub Pages
1. Push this repository to GitHub.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch** → `main` → `/ (root)` and click **Save**.
4. `.nojekyll` is already included so static assets serve immediately.

---

## License

MIT © 2026 SkillForge Studio Contributors. See [LICENSE](./LICENSE).
