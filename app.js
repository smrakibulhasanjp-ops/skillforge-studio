(function () {
  "use strict";

  const STOP_WORDS = new Set([
    "a", "an", "and", "are", "as", "at", "be", "by", "do", "for", "from", "has",
    "have", "how", "i", "in", "into", "is", "it", "my", "no", "not", "of", "on",
    "or", "our", "out", "please", "that", "the", "their", "this", "to", "use",
    "used", "using", "when", "with", "you", "your", "can", "will", "should", "all"
  ]);

  const VAGUE_DESC_PATTERNS = [
    /\bhelps?\s+with\s+(code|coding|tasks|everything|stuff|things)\b/i,
    /\bgeneral\s+(assistant|helper|purpose)\b/i,
    /\buseful\s+for\s+many\s+things\b/i,
    /\bdo\s+anything\b/i
  ];

  const BLOAT_PATTERNS = [
    /\bact\s+as\s+(a|an)\s+(world[- ]class|expert|senior|10x)\b/i,
    /\balways\s+try\s+your\s+best\b/i,
    /\bbe\s+thorough\s+and\s+helpful\b/i,
    /\b(revolutionary|game[- ]changing|seamless|synergy|delve)\b/i,
    /\btake\s+a\s+deep\s+breath\b/i
  ];

  const TEMPLATES = {
    "code-review": {
      name: "code-review-runbook",
      title: "Code Review Runbook",
      description: "Performs structured pull-request and git diff reviews auditing correctness, concurrency, security boundaries, and test gaps. Use when reviewing a PR, inspecting staged changes, or checking a branch before merge. Do not use for writing new features or formatting-only lint passes.",
      useWhen: "Reviewing pull requests, staged diffs, or release branches prior to merge.",
      notWhen: "Writing net-new features, running automated formatters, or explaining unrelated modules.",
      constraints: "Use read-only git commands (git diff, git status, git log)\nCite only file paths and line ranges verified directly in the workspace",
      steps: [
        "Inspect the complete diff boundary (`git diff --stat` and full hunks) plus direct callers before judging any line.",
        "Summarize the runtime behavioral delta in 1-2 sentences covering inputs, state mutations, and error paths.",
        "Audit correctness, edge cases, race conditions, authorization checks, and N+1 or unbounded loops.",
        "Classify findings strictly into [BLOCKER], [HIGH], and at most 3 [NIT] suggestions.",
        "Provide exact file:line citations, concrete failure triggers, and minimal replacement patches for every blocker."
      ],
      checks: [
        "Every cited file path and symbol was verified directly from repository source.",
        "Each blocker describes a reproducible failure mode rather than a style preference.",
        "Missing test cases specify exact input fixtures and expected assertions."
      ],
      antiPatterns: [
        "Rubber-stamping a diff without tracing error handling and callers.",
        "Flooding the review with formatting nits that CI linters should enforce.",
        "Demanding unrelated architectural rewrites outside the PR scope."
      ],
      output: "## Review Verdict: [APPROVE | REQUEST CHANGES]\n**Behavioral Delta:** <1-2 sentences>\n\n### Blockers & High Findings\n1. **[BLOCKER]** `path/file.ts:40-55` — <Title>\n   - **Failure mode:** <Concrete trigger>\n   - **Patch:** <Minimal fix>\n\n### Test Gaps\n- <Missing assertion>"
    },
    "incident-triage": {
      name: "incident-triage-protocol",
      title: "Incident Triage Protocol",
      description: "Guides rapid production incident triage, blast-radius scoping, hypothesis testing, and rollback verification from logs, stack traces, and metrics. Use when diagnosing live outages, error-rate spikes, latency regressions, or failed deploys. Do not use for routine feature planning or offline refactoring.",
      useWhen: "Triaging live errors, degraded p95 latency, failed deployments, or alerting webhooks.",
      notWhen: "Scoping greenfield features, polishing UI copy, or doing unhurried tech-debt refactors.",
      constraints: "Stabilize customer impact before deep postmortem refactoring\nRecord exact timestamps, error counts, and commit SHAs",
      steps: [
        "Freeze incident facts: affected endpoints, start timestamp, error signatures, and recent deploys or config flips.",
        "Assess blast radius: percentage of traffic/tenants impacted and whether data corruption is occurring.",
        "Rank top 2-3 causal hypotheses and execute the cheapest read-only falsification check first.",
        "Recommend the safest immediate mitigation (feature flag off, rollback SHA, rate limit, or hotfix patch).",
        "Verify recovery metrics return to baseline and draft concrete follow-up regression tests."
      ],
      checks: [
        "Root-cause hypothesis accounts for the exact onset timestamp and error signature.",
        "Mitigation steps include explicit rollback verification metrics.",
        "No destructive database commands are proposed without a backup checkpoint."
      ],
      antiPatterns: [
        "Applying speculative production patches without isolating the triggering deploy.",
        "Silencing alerts or swallowing exceptions while underlying state stays broken.",
        "Skipping timeline capture needed for the post-incident review."
      ],
      output: "## Incident Triage Brief\n- **Impact & Start Time:** <Scope + UTC timestamp>\n- **Leading Hypothesis:** <Causal mechanism + evidence>\n- **Immediate Mitigation:** <Exact rollback/flag command>\n- **Recovery Verification:** <Metric & log check>"
    },
    "frontend-polish": {
      name: "frontend-ui-polish",
      title: "Frontend UI Polish & A11y Audit",
      description: "Audits and refines web interfaces for WCAG 2.2 AA accessibility, keyboard focus flows, contrast ratios, responsive layout rhythm, and reduced-motion ergonomics. Use when reviewing HTML/CSS/React/Vue components, fixing keyboard traps, or polishing UI craft before launch. Do not use for backend API design or database migrations.",
      useWhen: "Auditing web UI components for accessibility, contrast, keyboard usability, and layout craft.",
      notWhen: "Designing backend REST contracts, writing SQL queries, or configuring CI pipelines.",
      constraints: "Prefer native semantic HTML (<button>, <dialog>, <label>) over custom ARIA roles\nEnsure 4.5:1 text contrast and visible :focus-visible rings",
      steps: [
        "Replace clickable divs and spans with native interactive elements and valid landmark regions.",
        "Verify complete keyboard navigation (Tab, Shift+Tab, Enter, Space, Escape) and modal focus return.",
        "Check text contrast (>=4.5:1 normal, >=3:1 large/UI borders) across both light and dark themes.",
        "Verify form labels, error descriptions (aria-describedby), and polite live regions for async feedback.",
        "Add @media (prefers-reduced-motion: reduce) fallbacks and test responsive layout down to 320px width."
      ],
      checks: [
        "Zero clickable non-interactive elements remain where buttons or links belong.",
        "Focus indicators remain clearly visible across every interactive control.",
        "No horizontal scroll overflow occurs at mobile 320px viewport width."
      ],
      antiPatterns: [
        "Removing focus outlines globally with outline: none.",
        "Using placeholder text as a substitute for programmatic labels.",
        "Communicating validation or status state by color alone."
      ],
      output: "## UI & A11y Audit\n### Accessibility Patches\n- `Component.tsx:18` — <WCAG criterion + minimal HTML/CSS fix>\n\n### Visual & Responsive Polish\n- <Spacing, contrast, or motion improvement>"
    },
    "db-migration-guard": {
      name: "db-migration-guard",
      title: "Database Migration Safety Guard",
      description: "Audits SQL schema migrations for table-lock hazards, backward compatibility during zero-downtime deploys, index build safety, and rollback plans across PostgreSQL and MySQL. Use when reviewing DDL migrations, adding columns/constraints, or altering production indexes. Do not use for ad-hoc analytics SELECT queries or frontend state modeling.",
      useWhen: "Reviewing or authoring production DDL migrations, column renames, backfills, and index creation.",
      notWhen: "Writing read-only reporting queries, designing UI mockups, or seeding local mock fixtures.",
      constraints: "Assume rolling deployments where old and new app code run simultaneously\nFlag any AccessExclusiveLock hazard explicitly",
      steps: [
        "Confirm target SQL engine and version (PostgreSQL vs MySQL) before evaluating lock behavior.",
        "Check every ALTER TABLE statement for full-table rewrites or heavy locks (e.g., NOT NULL without default, column type narrowing).",
        "Verify zero-downtime expand-and-contract sequencing so older app instances do not break mid-deploy.",
        "Ensure index builds use non-blocking syntax (CREATE INDEX CONCURRENTLY in Postgres) outside explicit transaction blocks.",
        "Draft a batched backfill plan and reversible down-migration or recovery strategy."
      ],
      checks: [
        "Old and new application code can coexist safely against the migrated schema.",
        "Large index builds avoid blocking live reads and writes.",
        "Lock timeout and statement timeout guardrails are included in the migration."
      ],
      antiPatterns: [
        "Renaming or dropping a live column in the same deploy that removes code references.",
        "Backfilling millions of rows in a single unbounded transaction.",
        "Adding a NOT NULL constraint without NOT VALID + VALIDATE CONSTRAINT on Postgres."
      ],
      output: "## Migration Safety Verdict: [SAFE | NEEDS EXPAND-CONTRACT]\n- **Lock Risk:** <Operation + lock level>\n- **Zero-Downtime Plan:** <Ordered safe steps>\n- **Patched DDL:** <Lock-safe SQL>"
    },
    "api-integration": {
      name: "custom-api-integration",
      title: "Custom API Integration Builder",
      description: "Implements resilient third-party HTTP API clients with typed schemas, bounded retries, timeouts, idempotency keys, webhook HMAC verification, and mocked contract tests. Use when integrating external REST/webhook providers like payment, email, or CRM APIs. Do not use for styling UI layouts or internal database tuning.",
      useWhen: "Building typed third-party HTTP clients, webhook handlers, or OAuth/API-key connectors.",
      notWhen: "Designing CSS animations, tuning SQL indexes, or auditing git commit history.",
      constraints: "Never hardcode API keys or log Authorization headers\nEnforce explicit connect/read timeouts on every outbound HTTP request",
      steps: [
        "Inspect provider authentication, rate-limit headers, pagination format, and idempotency semantics.",
        "Define strict request/response schemas and map provider errors into domain-specific typed errors.",
        "Configure explicit request timeouts and exponential backoff retries only for idempotent/429/5xx responses.",
        "Implement constant-time HMAC signature + timestamp replay checks for incoming webhooks.",
        "Add contract unit tests covering happy path, 429 retry-after, timeout failure, and invalid webhook signature."
      ],
      checks: [
        "All credentials load exclusively from environment variables or secret stores.",
        "Outbound calls enforce timeouts and bounded retry counts.",
        "Webhook endpoints reject replayed or invalid HMAC signatures with 401."
      ],
      antiPatterns: [
        "Retrying non-idempotent POST writes blindly without an Idempotency-Key.",
        "Using non-constant-time string equality (===) to verify webhook signatures.",
        "Coupling raw third-party JSON payloads directly across business domain code."
      ],
      output: "## API Integration Plan\n- **Client Surface:** <Typed methods + timeout/retry policy>\n- **Webhook Security:** <Signature & replay check>\n- **Contract Tests:** <Mocked failure & success scenarios>"
    },
    "blank": {
      name: "my-new-skill",
      title: "My New Skill",
      description: "Automates a focused engineering workflow with clear verification steps. Use when working on a specific repeatable task. Do not use for unrelated tasks.",
      useWhen: "Performing the specific target workflow.",
      notWhen: "Working outside this workflow's explicit scope.",
      constraints: "Verify facts directly against workspace files",
      steps: [
        "Inspect relevant workspace files and establish baseline facts.",
        "Execute the core workflow step-by-step.",
        "Verify outputs against the completion checklist."
      ],
      checks: [
        "All outputs were verified against actual repository evidence."
      ],
      antiPatterns: [
        "Guessing file paths or skipping verification steps."
      ],
      output: "## Result Summary\n- **Outcome:** <Concise summary>\n- **Verification:** <Checks run>"
    }
  };

  const state = {
    mode: "visual",
    exportTab: "antigravity",
    theme: "dark",
    targets: {
      antigravity: true,
      claude: true,
      codex: true,
      cursor: true
    },
    form: cloneTemplate("code-review"),
    rawMarkdown: "",
    simPrompt: ""
  };

  function cloneTemplate(key) {
    const t = TEMPLATES[key] || TEMPLATES["code-review"];
    return {
      name: t.name,
      title: t.title,
      description: t.description,
      useWhen: t.useWhen,
      notWhen: t.notWhen,
      constraints: t.constraints,
      steps: [...t.steps],
      checks: [...t.checks],
      antiPatterns: [...t.antiPatterns],
      output: t.output
    };
  }

  const els = {
    root: document.documentElement,
    templateSelect: document.getElementById("template-select"),
    themeToggle: document.getElementById("theme-toggle"),
    headerScorePill: document.getElementById("header-score-pill"),
    headerTokenPill: document.getElementById("header-token-pill"),
    btnDownloadSkill: document.getElementById("btn-download-skill"),
    btnDownloadSh: document.getElementById("btn-download-sh"),
    btnDownloadPs1: document.getElementById("btn-download-ps1"),
    modeVisualBtn: document.getElementById("mode-visual-btn"),
    modeRawBtn: document.getElementById("mode-raw-btn"),
    syncIndicator: document.getElementById("sync-indicator"),
    visualEditor: document.getElementById("visual-editor"),
    rawEditorWrap: document.getElementById("raw-editor-wrap"),
    rawEditor: document.getElementById("raw-editor"),
    rawStats: document.getElementById("raw-stats"),
    btnFormatFromVisual: document.getElementById("btn-format-from-visual"),
    btnCopyRaw: document.getElementById("btn-copy-raw"),
    fName: document.getElementById("f-name"),
    slugPreview: document.getElementById("slug-preview"),
    fTitle: document.getElementById("f-title"),
    fDescription: document.getElementById("f-description"),
    descQualityHint: document.getElementById("desc-quality-hint"),
    fUseWhen: document.getElementById("f-use-when"),
    fNotWhen: document.getElementById("f-not-when"),
    fConstraints: document.getElementById("f-constraints"),
    fOutput: document.getElementById("f-output"),
    tAntigravity: document.getElementById("t-antigravity"),
    tClaude: document.getElementById("t-claude"),
    tCodex: document.getElementById("t-codex"),
    tCursor: document.getElementById("t-cursor"),
    stepsList: document.getElementById("steps-list"),
    checksList: document.getElementById("checks-list"),
    antipatternsList: document.getElementById("antipatterns-list"),
    addStepBtn: document.getElementById("add-step-btn"),
    addCheckBtn: document.getElementById("add-check-btn"),
    addAntipatternBtn: document.getElementById("add-antipattern-btn"),
    linterScore: document.getElementById("linter-score"),
    scoreBarTrack: document.getElementById("score-bar-track"),
    scoreBarFill: document.getElementById("score-bar-fill"),
    linterSummary: document.getElementById("linter-summary"),
    tokenBudgetText: document.getElementById("token-budget-text"),
    linterList: document.getElementById("linter-list"),
    exportTabs: Array.from(document.querySelectorAll(".export-tab")),
    btnCopyActiveExport: document.getElementById("btn-copy-active-export"),
    exportPrimaryPath: document.getElementById("export-primary-path"),
    exportPrimaryCode: document.getElementById("export-primary-code"),
    btnCopyPrimary: document.getElementById("btn-copy-primary"),
    btnDownloadPrimary: document.getElementById("btn-download-primary"),
    exportCompanionWrap: document.getElementById("export-companion-wrap"),
    exportCompanionPath: document.getElementById("export-companion-path"),
    exportCompanionCode: document.getElementById("export-companion-code"),
    btnCopyCompanion: document.getElementById("btn-copy-companion"),
    simPrompt: document.getElementById("sim-prompt"),
    simSamples: document.getElementById("sim-samples"),
    simVerdictBadge: document.getElementById("sim-verdict-badge"),
    simScorePct: document.getElementById("sim-score-pct"),
    simBarFill: document.getElementById("sim-bar-fill"),
    simMatchedChips: document.getElementById("sim-matched-chips"),
    simFeedback: document.getElementById("sim-feedback"),
    toast: document.getElementById("toast")
  };

  let toastTimer = null;

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.hidden = true;
    }, 2400);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function slugify(str) {
    return String(str || "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-\s_]/g, "")
      .replace(/[\s_]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
  }

  async function copyText(text, msg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      showToast(msg || "Copied to clipboard");
    } catch (_) {
      showToast("Clipboard unavailable — select and copy manually");
    }
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime || "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function estimateTokens(text) {
    const trimmed = String(text || "").trim();
    if (!trimmed) return { lines: 0, words: 0, tokens: 0 };
    const lines = trimmed.split(/\r?\n/).length;
    const words = trimmed.split(/\s+/).filter(Boolean).length;
    const tokens = Math.round(words * 1.33);
    return { lines, words, tokens };
  }

  // Build canonical SKILL.md from Visual Form state
  function compileSkillMarkdown(form) {
    const slug = slugify(form.name) || "unnamed-skill";
    const desc = (form.description || "").replace(/\r?\n/g, " ").trim();
    const title = (form.title || slug).trim();

    const parts = [
      "---",
      `name: ${slug}`,
      `description: ${desc}`,
      "---",
      "",
      `# ${title}`,
      ""
    ];

    if ((form.useWhen || "").trim() || (form.notWhen || "").trim()) {
      parts.push("## Scope & Boundaries", "");
      if ((form.useWhen || "").trim()) {
        parts.push(`- **Use when:** ${form.useWhen.trim()}`);
      }
      if ((form.notWhen || "").trim()) {
        parts.push(`- **Do not use when:** ${form.notWhen.trim()}`);
      }
      parts.push("");
    }

    const constraints = (form.constraints || "")
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (constraints.length > 0) {
      parts.push("## Tools & Constraints", "");
      constraints.forEach((c) => parts.push(`- ${c}`));
      parts.push("");
    }

    const steps = (form.steps || []).map((s) => s.trim()).filter(Boolean);
    if (steps.length > 0) {
      parts.push("## Protocol", "");
      steps.forEach((s, idx) => parts.push(`${idx + 1}. ${s}`));
      parts.push("");
    }

    const checks = (form.checks || []).map((s) => s.trim()).filter(Boolean);
    if (checks.length > 0) {
      parts.push("## Verification Checklist", "");
      checks.forEach((c) => parts.push(`- [ ] ${c}`));
      parts.push("");
    }

    const antis = (form.antiPatterns || []).map((s) => s.trim()).filter(Boolean);
    if (antis.length > 0) {
      parts.push("## Anti-Patterns", "");
      antis.forEach((a) => parts.push(`- ${a}`));
      parts.push("");
    }

    if ((form.output || "").trim()) {
      parts.push("## Output Format", "", "```markdown", form.output.trim(), "```", "");
    }

    return parts.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd() + "\n";
  }

  // Parse raw SKILL.md back into structured form state (two-way sync)
  function parseRawMarkdown(raw) {
    const text = String(raw || "").replace(/\r\n/g, "\n");
    const parsed = {
      name: state.form.name,
      title: "",
      description: "",
      useWhen: "",
      notWhen: "",
      constraints: "",
      steps: [],
      checks: [],
      antiPatterns: [],
      output: ""
    };

    let body = text;
    const fmMatch = text.match(/^---\n([\s\S]*?)\n---\n?/);
    if (fmMatch) {
      const fm = fmMatch[1];
      const nameM = fm.match(/^name:\s*(.+)$/m);
      const descM = fm.match(/^description:\s*(.+)$/m);
      if (nameM) parsed.name = nameM[1].trim();
      if (descM) parsed.description = descM[1].trim();
      body = text.slice(fmMatch[0].length);
    }

    const h1M = body.match(/^#\s+(.+)$/m);
    if (h1M) parsed.title = h1M[1].trim();

    // Split by H2 headings
    const sections = {};
    const h2Regex = /^##\s+(.+)$/gm;
    let match;
    const indices = [];
    while ((match = h2Regex.exec(body)) !== null) {
      indices.push({ title: match[1].trim().toLowerCase(), start: match.index + match[0].length, headingIndex: match.index });
    }
    indices.forEach((sec, idx) => {
      const end = idx + 1 < indices.length ? indices[idx + 1].headingIndex : body.length;
      sections[sec.title] = body.slice(sec.start, end).trim();
    });

    const scopeText = sections["scope & boundaries"] || sections["scope"] || "";
    if (scopeText) {
      const useM = scopeText.match(/\*\*Use when:\*\*\s*(.+)/i);
      const notM = scopeText.match(/\*\*Do not use when:\*\*\s*(.+)/i);
      if (useM) parsed.useWhen = useM[1].trim();
      if (notM) parsed.notWhen = notM[1].trim();
    }

    const constraintsText = sections["tools & constraints"] || sections["constraints"] || "";
    if (constraintsText) {
      parsed.constraints = constraintsText
        .split("\n")
        .map((l) => l.replace(/^\s*[-*]\s+/, "").trim())
        .filter(Boolean)
        .join("\n");
    }

    const protoText = sections["protocol"] || sections["steps"] || sections["workflow"] || "";
    if (protoText) {
      parsed.steps = protoText
        .split("\n")
        .filter((l) => /^\s*\d+\.\s+/.test(l))
        .map((l) => l.replace(/^\s*\d+\.\s+/, "").trim());
    }

    const checkText = sections["verification checklist"] || sections["verification"] || "";
    if (checkText) {
      parsed.checks = checkText
        .split("\n")
        .filter((l) => /^\s*-\s+/.test(l))
        .map((l) => l.replace(/^\s*-\s+(\[\s?[xX]?\s?\]\s*)?/, "").trim());
    }

    const antiText = sections["anti-patterns"] || sections["guardrails"] || "";
    if (antiText) {
      parsed.antiPatterns = antiText
        .split("\n")
        .filter((l) => /^\s*[-*]\s+/.test(l))
        .map((l) => l.replace(/^\s*[-*]\s+/, "").trim());
    }

    const outText = sections["output format"] || sections["output"] || "";
    if (outText) {
      const fenceM = outText.match(/```[a-zA-Z0-9_-]*\n([\s\S]*?)\n```/);
      parsed.output = fenceM ? fenceM[1].trim() : outText.trim();
    }

    return parsed;
  }

  // 10-Point Real-Time Skill Linter
  function runLinter(raw) {
    const text = String(raw || "").replace(/\r\n/g, "\n");
    const stats = estimateTokens(text);
    const fmMatch = text.match(/^---\n([\s\S]*?)\n---\n?/);
    const fm = fmMatch ? fmMatch[1] : "";
    const nameMatch = fm.match(/^name:\s*(.+)$/m);
    const descMatch = fm.match(/^description:\s*(.+)$/m);
    const nameVal = nameMatch ? nameMatch[1].trim() : "";
    const descVal = descMatch ? descMatch[1].trim() : "";
    const body = fmMatch ? text.slice(fmMatch[0].length) : text;

    const checks = [];

    // 1. Valid YAML frontmatter
    if (fmMatch && nameVal && descVal) {
      checks.push({ id: "frontmatter", title: "Valid YAML Frontmatter", status: "pass", pts: 10, msg: "Found valid --- delimiter with name and description keys." });
    } else {
      checks.push({ id: "frontmatter", title: "Valid YAML Frontmatter", status: "fail", pts: 0, msg: "Missing --- YAML frontmatter block or required name/description keys.", fixable: true });
    }

    // 2. Kebab-case name
    if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(nameVal) && nameVal.length >= 3 && nameVal.length <= 48) {
      checks.push({ id: "name", title: "Kebab-Case Skill Slug", status: "pass", pts: 10, msg: `Slug "${nameVal}" is portable across filesystems and agent registries.` });
    } else {
      checks.push({ id: "name", title: "Kebab-Case Skill Slug", status: "fail", pts: 0, msg: "Name must be lowercase kebab-case (3-48 chars, e.g. code-review-runbook).", fixable: true });
    }

    // 3. Third-person trigger description quality
    const isVague = VAGUE_DESC_PATTERNS.some((re) => re.test(descVal));
    const hasTriggerCue = /\b(use when|trigger when|invoke when|for\s+[a-z]+ing)\b/i.test(descVal);
    const startsFirstPerson = /^(i |you |we |this skill helps me|please )/i.test(descVal);
    if (!descVal || descVal.length < 40 || isVague) {
      checks.push({ id: "description", title: "Trigger Description Precision", status: "fail", pts: 0, msg: isVague ? "Description uses vague filler ('helps with code'). Specify exact artifacts and trigger tasks." : "Description is too short (<40 chars) for reliable agent routing.", fixable: true });
    } else if (descVal.length < 70 || descVal.length > 400 || !hasTriggerCue || startsFirstPerson) {
      const hint = startsFirstPerson ? "Use third-person phrasing (e.g. 'Performs...', 'Audits...')." : !hasTriggerCue ? "Add an explicit 'Use when...' trigger clause." : "Aim for 70-380 characters.";
      checks.push({ id: "description", title: "Trigger Description Precision", status: "warn", pts: 5, msg: `${descVal.length} chars. ${hint}`, fixable: true });
    } else {
      checks.push({ id: "description", title: "Trigger Description Precision", status: "pass", pts: 10, msg: `${descVal.length} chars, third-person with explicit trigger cues.` });
    }

    // 4. Progressive disclosure token budget
    if (stats.tokens === 0) {
      checks.push({ id: "tokens", title: "Progressive Disclosure Token Budget", status: "fail", pts: 0, msg: "Skill content is empty." });
    } else if (stats.tokens <= 1400) {
      checks.push({ id: "tokens", title: "Progressive Disclosure Token Budget", status: "pass", pts: 10, msg: `~${stats.tokens} tokens (${stats.words} words) — lean and context-friendly.` });
    } else if (stats.tokens <= 2000) {
      checks.push({ id: "tokens", title: "Progressive Disclosure Token Budget", status: "warn", pts: 5, msg: `~${stats.tokens} tokens. Approaching 2000-token ceiling; trim verbose examples.` });
    } else {
      checks.push({ id: "tokens", title: "Progressive Disclosure Token Budget", status: "fail", pts: 0, msg: `~${stats.tokens} tokens exceeds 2000-token progressive disclosure budget.` });
    }

    // 5. Verification steps
    const hasVerification = /^##\s+.*verif/im.test(body) || /^\s*-\s+\[\s?\]/m.test(body);
    if (hasVerification) {
      checks.push({ id: "verification", title: "Verification Checklist", status: "pass", pts: 10, msg: "Explicit verification checklist guards completion quality." });
    } else {
      checks.push({ id: "verification", title: "Verification Checklist", status: "fail", pts: 0, msg: "Add a ## Verification Checklist section with testable - [ ] checks.", fixable: true });
    }

    // 6. Explicit scope boundaries
    const hasNegativeScope = /\b(do not use|don't use|out of scope|avoid using when|not for)\b/i.test(text);
    if (hasNegativeScope) {
      checks.push({ id: "scope", title: "Explicit Negative Scope Boundary", status: "pass", pts: 10, msg: "Negative 'Do not use when...' guard prevents false-positive triggering." });
    } else {
      checks.push({ id: "scope", title: "Explicit Negative Scope Boundary", status: "fail", pts: 0, msg: "Missing 'Do not use when...' boundary to stop misfires on unrelated prompts.", fixable: true });
    }

    // 7. Concrete output format
    const hasOutput = /^##\s+.*output/im.test(body) && (/```/.test(body) || /^###\s+/m.test(body));
    const hasOutputHeadOnly = /^##\s+.*output/im.test(body);
    if (hasOutput) {
      checks.push({ id: "output", title: "Concrete Output Format", status: "pass", pts: 10, msg: "Deterministic output format template defined." });
    } else if (hasOutputHeadOnly) {
      checks.push({ id: "output", title: "Concrete Output Format", status: "warn", pts: 5, msg: "Output heading exists — add a fenced Markdown/JSON skeleton for consistency.", fixable: true });
    } else {
      checks.push({ id: "output", title: "Concrete Output Format", status: "fail", pts: 0, msg: "Missing ## Output Format section specifying expected deliverable shape.", fixable: true });
    }

    // 8. No generic prompt bloat
    const bloatMatch = BLOAT_PATTERNS.find((re) => re.test(body));
    if (!bloatMatch) {
      checks.push({ id: "bloat", title: "Zero Generic Prompt Bloat", status: "pass", pts: 10, msg: "Free of low-signal persona fluff and filler adjectives." });
    } else {
      const sample = body.match(bloatMatch)[0];
      checks.push({ id: "bloat", title: "Zero Generic Prompt Bloat", status: "warn", pts: 5, msg: `Detected filler phrasing ("${sample}"). Replace with concrete engineering criteria.`, fixable: true });
    }

    // 9. Clear structured headings & numbered steps
    const hasH1 = /^#\s+\S/m.test(body);
    const h2Count = (body.match(/^##\s+\S/gm) || []).length;
    const numberedSteps = (body.match(/^\s*\d+\.\s+\S/gm) || []).length;
    if (hasH1 && h2Count >= 3 && numberedSteps >= 2) {
      checks.push({ id: "structure", title: "Structured Headings & Steps", status: "pass", pts: 10, msg: `Clean H1 + ${h2Count} H2 sections + ${numberedSteps} numbered protocol steps.` });
    } else if (h2Count >= 2) {
      checks.push({ id: "structure", title: "Structured Headings & Steps", status: "warn", pts: 5, msg: `Found ${h2Count} H2 sections and ${numberedSteps} numbered steps. Aim for H1 + ≥3 H2s + numbered protocol.`, fixable: true });
    } else {
      checks.push({ id: "structure", title: "Structured Headings & Steps", status: "fail", pts: 0, msg: "Unstructured wall of text. Break into H1, H2 sections, and numbered steps.", fixable: true });
    }

    // 10. Cross-agent portability
    const selectedTargets = Object.values(state.targets).filter(Boolean).length;
    const vendorHardcode = body.match(/(\.claude\/|\.codex\/|\.cursor\/|CLAUDE\.md|AGENTS\.md|antigravity only)/i);
    if (vendorHardcode && selectedTargets > 1) {
      checks.push({ id: "portability", title: "Cross-Agent Portability", status: "warn", pts: 5, msg: `Body references vendor-specific path "${vendorHardcode[0]}" while targeting ${selectedTargets} runtimes.`, fixable: true });
    } else {
      checks.push({ id: "portability", title: "Cross-Agent Portability", status: "pass", pts: 10, msg: `Portable across all ${selectedTargets || 1} selected agent runtime(s).` });
    }

    const score = checks.reduce((sum, c) => sum + c.pts, 0);
    return { score, stats, checks };
  }

  function applyQuickFix(checkId) {
    // Ensure form is synced with latest raw text if user was editing raw
    if (state.mode === "raw") {
      state.form = { ...state.form, ...parseRawMarkdown(state.rawMarkdown) };
    }

    switch (checkId) {
      case "frontmatter":
      case "name":
        state.form.name = slugify(state.form.name || state.form.title || "custom-agent-skill") || "custom-agent-skill";
        break;
      case "description": {
        const cleanTitle = (state.form.title || state.form.name || "engineering workflow").toLowerCase();
        if (!state.form.description || state.form.description.length < 70 || VAGUE_DESC_PATTERNS.some((r) => r.test(state.form.description))) {
          state.form.description = `Executes a structured ${cleanTitle} workflow with evidence checks and deterministic output. Use when ${state.form.useWhen || "performing this targeted engineering task"}. Do not use when ${state.form.notWhen || "working on unrelated requests"}.`;
        } else {
          if (!/use when/i.test(state.form.description)) {
            state.form.description = `${state.form.description.replace(/\.$/, "")}. Use when ${state.form.useWhen || "running this workflow"}.`;
          }
          state.form.description = state.form.description.replace(/^(i |you |we |please )/i, "Performs ");
        }
        break;
      }
      case "verification":
        if (state.form.checks.length === 0) {
          state.form.checks = [
            "Every cited file path and command was verified against the workspace.",
            "All edge cases and regression checks pass without silent fallbacks."
          ];
        }
        break;
      case "scope":
        if (!state.form.notWhen.trim()) {
          state.form.notWhen = "Working outside this workflow's explicit domain or modifying unrelated files.";
        }
        if (!/do not use/i.test(state.form.description)) {
          state.form.description = `${state.form.description.replace(/\.$/, "")}. Do not use when ${state.form.notWhen}`;
        }
        break;
      case "output":
        if (!state.form.output.trim()) {
          state.form.output = "## Summary\n- **Findings:** <Verified items>\n- **Actions Taken:** <Exact changes>\n- **Verification:** <Checks executed>";
        }
        break;
      case "bloat":
        state.form.steps = state.form.steps.map((s) =>
          s.replace(/\b(act as a world-class|act as an expert|be thorough and helpful|seamless|revolutionary|delve)\b/gi, "").replace(/\s{2,}/g, " ").trim()
        );
        state.form.description = state.form.description
          .replace(/\b(seamless|revolutionary|game-changing|delve)\b/gi, "")
          .replace(/\s{2,}/g, " ")
          .trim();
        break;
      case "structure":
        if (!state.form.title.trim()) state.form.title = "Engineering Skill Runbook";
        if (state.form.steps.length < 2) {
          state.form.steps = [
            "Inspect repository files and establish verified ground truth.",
            "Apply the minimal deterministic changes required by the scope.",
            "Run verification checks and report concrete evidence."
          ];
        }
        break;
      case "portability": {
        const clean = (s) => s.replace(/(\.claude\/|\.codex\/|\.cursor\/|CLAUDE\.md|AGENTS\.md)/gi, "the project skills directory");
        state.form.constraints = clean(state.form.constraints);
        state.form.steps = state.form.steps.map(clean);
        break;
      }
      default:
        break;
    }

    state.rawMarkdown = compileSkillMarkdown(state.form);
    populateVisualInputs();
    els.rawEditor.value = state.rawMarkdown;
    refreshAnalyticsAndExports();
    showToast(`Applied Quick Fix for "${checkId}"`);
  }

  // Cross-Agent Compiler
  function getExportBundle(targetKey) {
    const slug = slugify(state.form.name) || "unnamed-skill";
    const desc = (state.form.description || "").replace(/\r?\n/g, " ").trim();
    const skillMd = state.rawMarkdown;
    const bodyWithoutFm = skillMd.replace(/^---\n[\s\S]*?\n---\n?/, "").trim();

    if (targetKey === "antigravity") {
      return {
        primaryPath: `.agents/skills/${slug}/SKILL.md`,
        primaryFilename: `${slug}-SKILL.md`,
        primaryCode: skillMd,
        companionPath: "skills.json registry snippet",
        companionCode: JSON.stringify({
          skills: [
            {
              name: slug,
              path: `.agents/skills/${slug}/SKILL.md`,
              globalPath: `~/.gemini/config/skills/${slug}/SKILL.md`,
              description: desc
            }
          ]
        }, null, 2)
      };
    }

    if (targetKey === "claude") {
      return {
        primaryPath: `.claude/skills/${slug}/SKILL.md`,
        primaryFilename: `${slug}-SKILL.md`,
        primaryCode: skillMd,
        companionPath: "CLAUDE.md reference snippet",
        companionCode: `## Skills\n- **\`${slug}\`** (\`.claude/skills/${slug}/SKILL.md\`): ${desc}\n`
      };
    }

    if (targetKey === "codex") {
      return {
        primaryPath: `.codex/skills/${slug}/SKILL.md`,
        primaryFilename: `${slug}-SKILL.md`,
        primaryCode: skillMd,
        companionPath: "AGENTS.md instruction block",
        companionCode: `## Skill: ${slug}\n- **Path:** \`.codex/skills/${slug}/SKILL.md\` (also compatible with \`.agents/skills/${slug}/SKILL.md\`)\n- **When to load:** ${desc}\n`
      };
    }

    // Cursor Rule (.mdc)
    const mdc = [
      "---",
      `description: ${desc}`,
      'globs: "**/*"',
      "alwaysApply: false",
      "---",
      "",
      bodyWithoutFm,
      ""
    ].join("\n");

    return {
      primaryPath: `.cursor/rules/${slug}.mdc`,
      primaryFilename: `${slug}.mdc`,
      primaryCode: mdc,
      companionPath: "Cursor rule activation note",
      companionCode: `Save to .cursor/rules/${slug}.mdc\nCursor evaluates the YAML 'description' field to decide when Agent Requested rules attach.\nSet 'globs' (e.g. "src/**/*.ts" or "**/*.sql") to scope auto-attachment by file type.`
    };
  }

  // Trigger Router Simulator
  function tokenize(str) {
    return String(str || "")
      .toLowerCase()
      .replace(/[^a-z0-9-\s]/g, " ")
      .split(/\s+/)
      .flatMap((w) => (w.includes("-") ? [w, ...w.split("-")] : [w]))
      .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  }

  function stemRough(word) {
    return word.replace(/(ing|ed|es|s|tion|ment)$/, "");
  }

  function simulateTrigger(prompt) {
    const cleanPrompt = String(prompt || "").trim();
    if (!cleanPrompt) {
      return { idle: true };
    }

    const fmMatch = state.rawMarkdown.match(/^---\n([\s\S]*?)\n---\n?/);
    const fm = fmMatch ? fmMatch[1] : "";
    const nameVal = (fm.match(/^name:\s*(.+)$/m) || [])[1] || state.form.name || "";
    const descVal = (fm.match(/^description:\s*(.+)$/m) || [])[1] || state.form.description || "";

    // Split description into positive clause and negative ("Do not use...") clause
    const negSplitIdx = descVal.search(/\b(do not use|don't use|avoid using|not for)\b/i);
    const posDesc = negSplitIdx >= 0 ? descVal.slice(0, negSplitIdx) : descVal;
    const negDesc = (negSplitIdx >= 0 ? descVal.slice(negSplitIdx) : "") + " " + (state.form.notWhen || "");

    const promptTokens = Array.from(new Set(tokenize(cleanPrompt)));
    const nameTokens = new Set(tokenize(nameVal).map(stemRough));
    const posTokens = new Set(tokenize(posDesc + " " + state.form.useWhen).map(stemRough));
    const negTokens = new Set(tokenize(negDesc).map(stemRough));

    const matchedPositive = [];
    const matchedNegative = [];
    let weightedHits = 0;

    promptTokens.forEach((rawTok) => {
      const st = stemRough(rawTok);
      if (nameTokens.has(st)) {
        matchedPositive.push(rawTok);
        weightedHits += 2.2;
      } else if (posTokens.has(st)) {
        matchedPositive.push(rawTok);
        weightedHits += 1.3;
      }
      if (negTokens.has(st) && !nameTokens.has(st)) {
        matchedNegative.push(rawTok);
      }
    });

    const denom = Math.max(3, Math.min(promptTokens.length, 6));
    let confidence = Math.min(98, Math.round((weightedHits / (denom * 1.15)) * 100));

    // Apply negative-boundary penalty
    const negativeBlocked = matchedNegative.length >= 2 && matchedNegative.length >= matchedPositive.length;
    if (matchedNegative.length > 0) {
      confidence = Math.max(0, confidence - matchedNegative.length * 22);
    }

    let verdict = "NO MATCH";
    let verdictClass = "verdict-miss";
    let suggestion = "";

    if (negativeBlocked) {
      verdict = "BLOCKED BY NEGATIVE SCOPE";
      verdictClass = "verdict-miss";
      suggestion = `Good guardrail! This prompt overlaps your negative boundary (${matchedNegative.join(", ")}), so an agent router should skip this skill.`;
    } else if (confidence >= 65) {
      verdict = "LIKELY TRIGGER";
      verdictClass = "verdict-hit";
      suggestion = "Strong lexical alignment between the user prompt and your YAML name/description.";
    } else if (confidence >= 35) {
      verdict = "BORDERLINE";
      verdictClass = "verdict-mid";
      const missing = promptTokens.filter((t) => !matchedPositive.includes(t)).slice(0, 3);
      suggestion = missing.length > 0
        ? `Borderline match. If you want this prompt to reliably trigger, weave domain terms like "${missing.join('", "')}" into the YAML description.`
        : "Borderline match. Add more specific action verbs or artifact nouns to your description.";
    } else {
      verdict = "NO MATCH";
      verdictClass = "verdict-miss";
      const missing = promptTokens.filter((t) => !matchedPositive.includes(t)).slice(0, 3);
      suggestion = missing.length > 0
        ? `Low overlap. If this prompt SHOULD trigger the skill, add explicit phrases like "${missing.join('", "')}" to your description.`
        : "Low overlap — router is unlikely to activate this skill for this prompt.";
    }

    return {
      idle: false,
      confidence,
      verdict,
      verdictClass,
      matchedPositive,
      matchedNegative,
      suggestion
    };
  }

  // Generate self-contained Cross-Agent Install Scripts
  function buildMultiAgentBash() {
    const slug = slugify(state.form.name) || "unnamed-skill";
    const skillMd = state.rawMarkdown.trimEnd();
    const mdcCode = getExportBundle("cursor").primaryCode.trimEnd();
    const lines = [
      "#!/usr/bin/env bash",
      "set -euo pipefail",
      `# Generated by SkillForge Studio — Cross-Agent Installer for "${slug}"`,
      ""
    ];

    const writeSkill = (dir, label) => {
      lines.push(`mkdir -p "${dir}/${slug}"`);
      lines.push(`cat <<'SKILLFORGE_EOF' > "${dir}/${slug}/SKILL.md"`);
      lines.push(skillMd);
      lines.push("SKILLFORGE_EOF");
      lines.push(`echo "  [OK] ${label} -> ${dir}/${slug}/SKILL.md"`);
      lines.push("");
    };

    if (state.targets.antigravity) writeSkill(".agents/skills", "Google Antigravity");
    if (state.targets.claude) writeSkill(".claude/skills", "Claude Code");
    if (state.targets.codex) writeSkill(".codex/skills", "OpenAI Codex");

    if (state.targets.cursor) {
      lines.push('mkdir -p ".cursor/rules"');
      lines.push(`cat <<'SKILLFORGE_MDC_EOF' > ".cursor/rules/${slug}.mdc"`);
      lines.push(mdcCode);
      lines.push("SKILLFORGE_MDC_EOF");
      lines.push(`echo "  [OK] Cursor Rule -> .cursor/rules/${slug}.mdc"`);
      lines.push("");
    }

    lines.push(`echo "Installed ${slug} across selected agent directories."`);
    return lines.join("\n") + "\n";
  }

  function buildMultiAgentPs1() {
    const slug = slugify(state.form.name) || "unnamed-skill";
    const skillB64 = btoa(unescape(encodeURIComponent(state.rawMarkdown)));
    const mdcB64 = btoa(unescape(encodeURIComponent(getExportBundle("cursor").primaryCode)));
    const lines = [
      `# Generated by SkillForge Studio — Cross-Agent PowerShell Installer for "${slug}"`,
      '$ErrorActionPreference = "Stop"',
      `$SkillBytes = [System.Convert]::FromBase64String("${skillB64}")`,
      ""
    ];

    const writeTarget = (relDir, label) => {
      lines.push(`$Dir = Join-Path (Get-Location) "${relDir}\\${slug}"`);
      lines.push("New-Item -ItemType Directory -Path $Dir -Force | Out-Null");
      lines.push('[System.IO.File]::WriteAllBytes((Join-Path $Dir "SKILL.md"), $SkillBytes)');
      lines.push(`Write-Host "  [OK] ${label} -> $Dir\\SKILL.md" -ForegroundColor Green`);
      lines.push("");
    };

    if (state.targets.antigravity) writeTarget(".agents\\skills", "Google Antigravity");
    if (state.targets.claude) writeTarget(".claude\\skills", "Claude Code");
    if (state.targets.codex) writeTarget(".codex\\skills", "OpenAI Codex");

    if (state.targets.cursor) {
      lines.push(`$MdcBytes = [System.Convert]::FromBase64String("${mdcB64}")`);
      lines.push('$CursorDir = Join-Path (Get-Location) ".cursor\\rules"');
      lines.push("New-Item -ItemType Directory -Path $CursorDir -Force | Out-Null");
      lines.push(`[System.IO.File]::WriteAllBytes((Join-Path $CursorDir "${slug}.mdc"), $MdcBytes)`);
      lines.push(`Write-Host "  [OK] Cursor Rule -> $CursorDir\\${slug}.mdc" -ForegroundColor Green`);
      lines.push("");
    }

    lines.push(`Write-Host "Installed ${slug} across selected agent directories." -ForegroundColor Cyan`);
    return lines.join("\n") + "\n";
  }

  // Render Dynamic Builder Lists
  function renderBuilderList(container, items, listKey, placeholder, allowReorder) {
    container.innerHTML = items.map((val, idx) => `
      <div class="builder-row" data-list="${listKey}" data-index="${idx}">
        <span class="row-idx">${listKey === "steps" ? idx + 1 : listKey === "checks" ? "☐" : "!"}</span>
        <input type="text" class="text-input" value="${escapeHtml(val)}" placeholder="${escapeHtml(placeholder)}" data-list-input="${listKey}" data-index="${idx}" />
        <div class="row-controls">
          ${allowReorder ? `<button type="button" class="mini-btn" data-move="up" data-list="${listKey}" data-index="${idx}" title="Move up" ${idx === 0 ? "disabled" : ""}>↑</button>` : ""}
          ${allowReorder ? `<button type="button" class="mini-btn" data-move="down" data-list="${listKey}" data-index="${idx}" title="Move down" ${idx === items.length - 1 ? "disabled" : ""}>↓</button>` : ""}
          <button type="button" class="mini-btn mini-btn-danger" data-remove="${listKey}" data-index="${idx}" title="Remove item">×</button>
        </div>
      </div>
    `).join("");
  }

  function populateVisualInputs() {
    const f = state.form;
    els.fName.value = f.name;
    els.fTitle.value = f.title;
    els.fDescription.value = f.description;
    els.fUseWhen.value = f.useWhen;
    els.fNotWhen.value = f.notWhen;
    els.fConstraints.value = f.constraints;
    els.fOutput.value = f.output;

    const slug = slugify(f.name) || "unnamed-skill";
    els.slugPreview.textContent = `.agents/skills/${slug}/SKILL.md`;
    updateDescHint();

    renderBuilderList(els.stepsList, f.steps, "steps", "Describe actionable protocol step...", true);
    renderBuilderList(els.checksList, f.checks, "checks", "Testable verification criterion...", false);
    renderBuilderList(els.antipatternsList, f.antiPatterns, "antiPatterns", "Common pitfall to avoid...", false);
  }

  function updateDescHint() {
    const d = (state.form.description || "").trim();
    const len = d.length;
    let label = `${len} chars · Sharp trigger`;
    let cls = "field-hint hint-good";
    if (len < 60) {
      label = `${len} chars · Too short — add trigger cues`;
      cls = "field-hint hint-bad";
    } else if (len > 380) {
      label = `${len} chars · Trim for tighter routing`;
      cls = "field-hint hint-warn";
    } else if (!/use when/i.test(d)) {
      label = `${len} chars · Add "Use when..." cue`;
      cls = "field-hint hint-warn";
    }
    els.descQualityHint.textContent = label;
    els.descQualityHint.className = cls;
  }

  function renderLinterUI() {
    const { score, stats, checks } = runLinter(state.rawMarkdown);
    const passCount = checks.filter((c) => c.status === "pass").length;
    const warnCount = checks.filter((c) => c.status === "warn").length;
    const failCount = checks.filter((c) => c.status === "fail").length;

    els.linterScore.textContent = String(score);
    els.headerScorePill.textContent = `${score} / 100`;
    els.headerTokenPill.textContent = `~${stats.tokens} tok`;
    els.rawStats.textContent = `${stats.lines} lines · ${stats.words} words · ~${stats.tokens} tokens`;
    els.linterSummary.textContent = `${passCount} pass · ${warnCount} warn · ${failCount} fail`;
    els.tokenBudgetText.textContent = `Token budget: ~${stats.tokens} / 2000`;

    els.scoreBarFill.style.width = `${score}%`;
    els.scoreBarTrack.setAttribute("aria-valuenow", String(score));

    const pillCls = score >= 85 ? "score-pill score-high" : score >= 60 ? "score-pill score-mid" : "score-pill score-low";
    els.headerScorePill.className = pillCls;
    els.scoreBarFill.style.background = score >= 85 ? "var(--pass)" : score >= 60 ? "var(--warn)" : "var(--fail)";

    els.linterList.innerHTML = checks.map((c) => {
      const badgeCls = c.status === "pass" ? "badge-pass" : c.status === "warn" ? "badge-warn" : "badge-fail";
      const fixBtn = c.fixable && c.status !== "pass"
        ? `<button type="button" class="quickfix-btn" data-quickfix="${escapeHtml(c.id)}">Quick Fix</button>`
        : "";
      return `
        <li class="lint-item">
          <div class="lint-main">
            <span class="lint-badge ${badgeCls}">${c.status.toUpperCase()}</span>
            <div>
              <span class="lint-title">${escapeHtml(c.title)}</span>
              <span class="lint-msg">${escapeHtml(c.msg)}</span>
            </div>
          </div>
          ${fixBtn}
        </li>
      `;
    }).join("");
  }

  function renderExportUI() {
    const bundle = getExportBundle(state.exportTab);
    els.exportPrimaryPath.textContent = bundle.primaryPath;
    els.exportPrimaryCode.textContent = bundle.primaryCode;
    els.exportCompanionPath.textContent = bundle.companionPath;
    els.exportCompanionCode.textContent = bundle.companionCode;
  }

  function renderSimSamples() {
    const f = state.form;
    const posExample = f.useWhen ? f.useWhen.split(/[.,;]/)[0].trim() : `Run ${f.title}`;
    const negExample = f.notWhen ? f.notWhen.split(/[.,;]/)[0].trim() : "Write a poem about cats";
    const samples = [
      `Please help with ${posExample.toLowerCase()}`,
      `Apply ${f.name.replace(/-/g, " ")} to my current workspace`,
      `Can you handle ${negExample.toLowerCase()}?`
    ];
    els.simSamples.innerHTML = samples.map((s) =>
      `<button type="button" class="sample-chip" data-sample="${escapeHtml(s)}">${escapeHtml(s)}</button>`
    ).join("");
  }

  function renderSimulatorUI() {
    const res = simulateTrigger(state.simPrompt);
    if (res.idle) {
      els.simVerdictBadge.textContent = "Type a prompt";
      els.simVerdictBadge.className = "verdict-badge verdict-idle";
      els.simScorePct.textContent = "0%";
      els.simBarFill.style.width = "0%";
      els.simMatchedChips.innerHTML = `<span class="field-hint">Matched trigger tokens will appear here.</span>`;
      els.simFeedback.textContent = "Enter a sample user prompt above or click one of the quick-test chips to test how an agent router scores your YAML frontmatter.";
      return;
    }

    els.simVerdictBadge.textContent = res.verdict;
    els.simVerdictBadge.className = `verdict-badge ${res.verdictClass}`;
    els.simScorePct.textContent = `${res.confidence}%`;
    els.simBarFill.style.width = `${res.confidence}%`;
    els.simBarFill.style.background = res.confidence >= 65 ? "var(--pass)" : res.confidence >= 35 ? "var(--warn)" : "var(--fail)";

    const posChips = res.matchedPositive.map((w) => `<span class="kw-chip">+ ${escapeHtml(w)}</span>`);
    const negChips = res.matchedNegative.map((w) => `<span class="kw-chip kw-chip-neg">− ${escapeHtml(w)} (negative scope)</span>`);
    const allChips = [...posChips, ...negChips];
    els.simMatchedChips.innerHTML = allChips.length > 0
      ? allChips.join("")
      : `<span class="field-hint">No overlapping keywords matched.</span>`;
    els.simFeedback.textContent = res.suggestion;
  }

  function refreshAnalyticsAndExports() {
    renderLinterUI();
    renderExportUI();
    renderSimSamples();
    renderSimulatorUI();
  }

  function syncFromVisual() {
    state.rawMarkdown = compileSkillMarkdown(state.form);
    els.rawEditor.value = state.rawMarkdown;
    const slug = slugify(state.form.name) || "unnamed-skill";
    els.slugPreview.textContent = `.agents/skills/${slug}/SKILL.md`;
    updateDescHint();
    els.syncIndicator.textContent = "Synced Visual → Raw";
    refreshAnalyticsAndExports();
  }

  function setMode(mode) {
    state.mode = mode;
    const isVisual = mode === "visual";
    els.modeVisualBtn.classList.toggle("is-active", isVisual);
    els.modeVisualBtn.setAttribute("aria-selected", String(isVisual));
    els.modeRawBtn.classList.toggle("is-active", !isVisual);
    els.modeRawBtn.setAttribute("aria-selected", String(!isVisual));
    els.visualEditor.hidden = !isVisual;
    els.rawEditorWrap.hidden = isVisual;

    if (isVisual) {
      state.form = { ...state.form, ...parseRawMarkdown(state.rawMarkdown) };
      populateVisualInputs();
      els.syncIndicator.textContent = "Synced Raw → Visual";
    } else {
      els.rawEditor.value = state.rawMarkdown;
    }
  }

  function setTheme(theme) {
    state.theme = theme;
    els.root.setAttribute("data-theme", theme);
    els.themeToggle.textContent = theme === "dark" ? "Light" : "Dark";
    try {
      localStorage.setItem("sf_theme", theme);
    } catch (_) {
      // Ignore storage access errors
    }
  }

  function loadTemplate(key) {
    state.form = cloneTemplate(key);
    state.rawMarkdown = compileSkillMarkdown(state.form);
    populateVisualInputs();
    els.rawEditor.value = state.rawMarkdown;
    state.simPrompt = "";
    els.simPrompt.value = "";
    refreshAnalyticsAndExports();
  }

  function bindEvents() {
    els.templateSelect.addEventListener("change", (e) => {
      loadTemplate(e.target.value);
      showToast(`Loaded "${e.target.options[e.target.selectedIndex].text}" template`);
    });

    els.themeToggle.addEventListener("click", () => {
      setTheme(state.theme === "dark" ? "light" : "dark");
    });

    els.modeVisualBtn.addEventListener("click", () => setMode("visual"));
    els.modeRawBtn.addEventListener("click", () => setMode("raw"));

    // Visual inputs
    els.fName.addEventListener("input", (e) => {
      state.form.name = slugify(e.target.value);
      syncFromVisual();
    });
    els.fName.addEventListener("blur", (e) => {
      const s = slugify(e.target.value) || "custom-skill";
      state.form.name = s;
      e.target.value = s;
      syncFromVisual();
    });
    els.fTitle.addEventListener("input", (e) => {
      state.form.title = e.target.value;
      syncFromVisual();
    });
    els.fDescription.addEventListener("input", (e) => {
      state.form.description = e.target.value;
      syncFromVisual();
    });
    els.fUseWhen.addEventListener("input", (e) => {
      state.form.useWhen = e.target.value;
      syncFromVisual();
    });
    els.fNotWhen.addEventListener("input", (e) => {
      state.form.notWhen = e.target.value;
      syncFromVisual();
    });
    els.fConstraints.addEventListener("input", (e) => {
      state.form.constraints = e.target.value;
      syncFromVisual();
    });
    els.fOutput.addEventListener("input", (e) => {
      state.form.output = e.target.value;
      syncFromVisual();
    });

    // Target checkboxes
    [
      [els.tAntigravity, "antigravity"],
      [els.tClaude, "claude"],
      [els.tCodex, "codex"],
      [els.tCursor, "cursor"]
    ].forEach(([checkbox, key]) => {
      checkbox.addEventListener("change", (e) => {
        state.targets[key] = e.target.checked;
        refreshAnalyticsAndExports();
      });
    });

    // Dynamic builder inputs & controls
    els.visualEditor.addEventListener("input", (e) => {
      const inp = e.target.closest("[data-list-input]");
      if (!inp) return;
      const listKey = inp.dataset.listInput;
      const idx = Number(inp.dataset.index);
      state.form[listKey][idx] = inp.value;
      syncFromVisual();
    });

    els.visualEditor.addEventListener("click", (e) => {
      const moveBtn = e.target.closest("[data-move]");
      if (moveBtn) {
        const listKey = moveBtn.dataset.list;
        const idx = Number(moveBtn.dataset.index);
        const dir = moveBtn.dataset.move === "up" ? -1 : 1;
        const arr = state.form[listKey];
        const next = idx + dir;
        if (next >= 0 && next < arr.length) {
          const tmp = arr[idx];
          arr[idx] = arr[next];
          arr[next] = tmp;
          populateVisualInputs();
          syncFromVisual();
        }
        return;
      }

      const remBtn = e.target.closest("[data-remove]");
      if (remBtn) {
        const listKey = remBtn.dataset.remove;
        const idx = Number(remBtn.dataset.index);
        state.form[listKey].splice(idx, 1);
        populateVisualInputs();
        syncFromVisual();
      }
    });

    els.addStepBtn.addEventListener("click", () => {
      state.form.steps.push("");
      populateVisualInputs();
      syncFromVisual();
      const inputs = els.stepsList.querySelectorAll("input");
      if (inputs.length) inputs[inputs.length - 1].focus();
    });

    els.addCheckBtn.addEventListener("click", () => {
      state.form.checks.push("");
      populateVisualInputs();
      syncFromVisual();
      const inputs = els.checksList.querySelectorAll("input");
      if (inputs.length) inputs[inputs.length - 1].focus();
    });

    els.addAntipatternBtn.addEventListener("click", () => {
      state.form.antiPatterns.push("");
      populateVisualInputs();
      syncFromVisual();
      const inputs = els.antipatternsList.querySelectorAll("input");
      if (inputs.length) inputs[inputs.length - 1].focus();
    });

    // Raw editor two-way sync
    els.rawEditor.addEventListener("input", (e) => {
      state.rawMarkdown = e.target.value;
      const parsed = parseRawMarkdown(state.rawMarkdown);
      state.form = { ...state.form, ...parsed };
      els.syncIndicator.textContent = "Live Raw → Diagnostics synced";
      refreshAnalyticsAndExports();
    });

    els.btnFormatFromVisual.addEventListener("click", () => {
      state.rawMarkdown = compileSkillMarkdown(state.form);
      els.rawEditor.value = state.rawMarkdown;
      refreshAnalyticsAndExports();
      showToast("Rebuilt canonical SKILL.md from Visual Builder");
    });

    els.btnCopyRaw.addEventListener("click", () => {
      copyText(state.rawMarkdown, "Copied raw SKILL.md");
    });

    // Linter quick fixes
    els.linterList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-quickfix]");
      if (!btn) return;
      applyQuickFix(btn.dataset.quickfix);
    });

    // Export tabs & buttons
    els.exportTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        state.exportTab = tab.dataset.export;
        els.exportTabs.forEach((t) => {
          const active = t.dataset.export === state.exportTab;
          t.classList.toggle("is-active", active);
          t.setAttribute("aria-selected", String(active));
        });
        renderExportUI();
      });
    });

    els.btnCopyActiveExport.addEventListener("click", () => {
      const b = getExportBundle(state.exportTab);
      copyText(b.primaryCode, `Copied ${b.primaryPath}`);
    });

    els.btnCopyPrimary.addEventListener("click", () => {
      const b = getExportBundle(state.exportTab);
      copyText(b.primaryCode, `Copied ${b.primaryPath}`);
    });

    els.btnDownloadPrimary.addEventListener("click", () => {
      const b = getExportBundle(state.exportTab);
      downloadFile(b.primaryFilename, b.primaryCode, "text/markdown;charset=utf-8");
      showToast(`Downloaded ${b.primaryFilename}`);
    });

    els.btnCopyCompanion.addEventListener("click", () => {
      const b = getExportBundle(state.exportTab);
      copyText(b.companionCode, `Copied ${b.companionPath}`);
    });

    // Header global downloads
    els.btnDownloadSkill.addEventListener("click", () => {
      const slug = slugify(state.form.name) || "skill";
      downloadFile(`${slug}-SKILL.md`, state.rawMarkdown, "text/markdown;charset=utf-8");
      showToast(`Downloaded ${slug}-SKILL.md`);
    });

    els.btnDownloadSh.addEventListener("click", () => {
      if (!Object.values(state.targets).some(Boolean)) {
        showToast("Select at least one target agent first");
        return;
      }
      const slug = slugify(state.form.name) || "skill";
      downloadFile(`install-${slug}.sh`, buildMultiAgentBash(), "text/x-shellscript;charset=utf-8");
      showToast(`Downloaded cross-agent install-${slug}.sh`);
    });

    els.btnDownloadPs1.addEventListener("click", () => {
      if (!Object.values(state.targets).some(Boolean)) {
        showToast("Select at least one target agent first");
        return;
      }
      const slug = slugify(state.form.name) || "skill";
      downloadFile(`install-${slug}.ps1`, buildMultiAgentPs1(), "text/plain;charset=utf-8");
      showToast(`Downloaded cross-agent install-${slug}.ps1`);
    });

    // Simulator
    els.simPrompt.addEventListener("input", (e) => {
      state.simPrompt = e.target.value;
      renderSimulatorUI();
    });

    els.simSamples.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-sample]");
      if (!btn) return;
      state.simPrompt = btn.dataset.sample;
      els.simPrompt.value = state.simPrompt;
      renderSimulatorUI();
    });
  }

  function init() {
    try {
      const saved = localStorage.getItem("sf_theme");
      if (saved === "light" || saved === "dark") setTheme(saved);
    } catch (_) {
      // Ignore storage errors
    }

    loadTemplate("code-review");
    bindEvents();
  }

  init();
})();
