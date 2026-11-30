# Skills shortlist (round 2, researched November 29, 2026)

Which Claude skills and plugins each lane should load. **Official** = published by the company behind the tool (✓ marks "Anthropic verified" in Claude's plugin marketplace). **Community** = written by individuals: read every community skill's SKILL.md and any scripts before installing (GYM-24), and keep only what holds up. Nothing here has been installed yet.

## Install first (official, low risk)
| Need | Pick | Type | Install | Lane |
|---|---|---|---|---|
| Postgres + Supabase | **Supabase plugin** ✓: the `supabase` and `supabase-postgres-best-practices` skills plus the Supabase MCP server (118k installs) | Official (Supabase) | `claude plugin install supabase@claude-plugins-official` | `postgres`, `auth` |
| Migration safety | **pg-aiguide** (locks, CONCURRENTLY, backfills, rollback; Postgres manual search) | Official (Timescale), Apache-2.0 | `claude plugin marketplace add timescale/pg-aiguide` then `claude plugin install pg@aiguide` | `postgres` |
| App screens, design system, animation, store release | **Expo plugin** (expo-design-system, expo-native-ui, expo-ui, expo-animation, expo-router, eas-app-stores, eas-workflows, eas-update, eas-observe, eas-simulator) | Official (Expo), MIT | `claude plugin install expo@claude-plugins-official` | `expo-app`, `devops` |
| React Native + web UI rules | **Vercel `vercel-react-native-skills`** (renamed from react-native-guidelines) and **`web-design-guidelines`** (100+ accessibility and UX rules) | Official (Vercel), MIT | `npx skills add vercel-labs/agent-skills` | `expo-app`, `qa` |
| Look and feel | **Frontend Design** | Official (Anthropic) | `/plugin install frontend-design@claude-plugins-official` | `expo-app` |
| Web testing (Chrome, Edge) | **Playwright CLI + skill** (Microsoft recommends it for coding agents) and **Playwright MCP** for long login sessions | Official (Microsoft), Apache-2.0 | `npm install -g @playwright/cli@latest` then `playwright-cli install --skills`; `claude mcp add playwright npx @playwright/mcp@latest` | `qa` |
| Phone testing (iPhone, Android) | **Maestro MCP** (built into the Maestro CLI: devices, screens, screenshots, flows) | Official (mobile.dev) | `claude mcp add maestro -- maestro mcp` | `qa` |
| GitHub for Steve | **GitHub plugin** ✓ (issues, pull requests, reviews, projects) | Official | `/plugin install github@claude-plugins-official` | Steve, `devops` |
| Pull request review | **code-review** ✓ and **pr-review-toolkit** ✓ | Official (Anthropic) | `/plugin install code-review@claude-plugins-official` | Steve, `qa` |
| Security of our own code | **security-guidance** (checks each edit, turn and commit; our rules for Supabase row-level security and API keys go in `.claude/claude-security-guidance.md`) plus the built-in `/security-review` | Official (Anthropic) | `/plugin install security-guidance@claude-plugins-official` | all lanes |
| AI coach | **claude-api** skill (Messages API, streaming, tool use, caching, models) | Official (Anthropic) | Built into Claude Code (`/claude-api`) | `ai` |
| Web crawling | **Firecrawl** ✓ (scrape, crawl, map, search; free 1,000 credits a month, then paid) | Official, MIT | `claude plugin install firecrawl@claude-plugins-official` then `/firecrawl:setup` | `research` |
| Research with sources | **Exa** ✓ (works without a key, rate-limited) and Anthropic **deep-research** (built in, free) | Official | `claude plugin install exa@claude-plugins-official` | `research` |
| Crash monitoring | **Sentry plugin** ✓ plus `sentry-react-native-sdk` setup skill | Official (Sentry), MIT | Sentry plugin from the marketplace; `npx skills add https://github.com/getsentry/sentry-agent-skills --skill sentry-react-native-sdk` | `devops` |
| Docs and change documents | **doc-coauthoring** | Official (Anthropic) | `npx skills add https://github.com/anthropics/skills --skill doc-coauthoring` | all lanes |
| Writing our own skills | **Skill Creator** | Official (Anthropic) | Built in | GYM-24 |

## Add after a review (community, read first)
| Need | Pick | Notes | Install | Lane |
|---|---|---|---|---|
| Phone accessibility | **mobile-accessibility** (Community-Access, MIT, 448 stars, passed 3 security audits) | The only well-used skill for React Native accessibility | `npx skills add https://github.com/community-access/accessibility-agents --skill mobile-accessibility` | `expo-app`, `qa` |
| Smooth animation and performance | Callstack **react-native-best-practices** (MIT) | Optional; from a React Native consultancy | `npx skills@latest add callstackincubator/agent-skills --skill react-native-best-practices` | `expo-app`, `3d-player` |
| 3D (React Three Fiber, GLB animation) | CloudAI-X **threejs-skills** (MIT, very widely used): keep only animation, loaders, react-three-fiber, asset-pipeline, performance; plus **native-three-r3f** (the only skill aimed at React Native 3D) | Check sources first; README links a different repo | `npx skills add cloudai-x/threejs-skills` | `3d-player` |
| Login and row-level security pen testing | **supabase-pentest-skills** (MIT, 24 skills, read-only checks) | Test project only, never production; small project | `npx skills add yoanbernabeu/supabase-pentest-skills` | `qa` |
| Requirements traced to issues (Steve) | **CCPM** (MIT, 8.4k stars): PRD → epic → task → issue → code | Best fit for linking what you asked for to GitHub issues | Clone, then link `skill/ccpm` into `.claude/skills/` | Steve |
| Board sync and PR gates (Steve) | **gh-pms** (MIT) | Very new; use as a pattern to copy, not as-is | `/plugin marketplace add fadymondy/gh-pms` | Steve |
| Spec format | **cc-sdd** (MIT): requirements with acceptance criteria | For the specs Steve checks against | `npx cc-sdd@latest` | Steve |
| General PM know-how | **phuryn/pm-skills** (MIT) or **product-on-purpose/pm-skills** (Apache-2.0) | Both fine for a commercial app | see each repo | Steve |
| Store privacy compliance | **app-store-compliance** (Apple privacy labels + Play data safety) | Very new; a privacy lawyer should still review fitness and photo data | `npx skills add https://github.com/cookiemonsterdev/agents-skills --skill app-store-compliance` | `devops` |

## Exercise science, kinesiology, physical therapy: write our own
No credentialed, evidence-cited, openly licensed fitness skill exists. Plan:
- **Ground it in data, not a prompt:** free-exercise-db (public domain, 800+ exercises with primary and secondary muscles) as a baseline to check names and muscle mappings; the Uberon anatomy ontology (CC BY 3.0) for standard muscle names and IDs across all 2,871 animations.
- **Set and rep defaults from the ACSM 2026 resistance training position stand** (each muscle group twice a week; strength about 80% of 1RM for 2–3 sets; hypertrophy about 10 sets per muscle per week). Cite NSCA's *Essentials of Strength Training and Conditioning* by name only.
- **Borrow guardrails** from the community exercise-science skill (MIT): separate established from emerging evidence, refer out on red flags, no medical claims; and the exercise-instruction pattern from its physical-therapist plugin for writing cues.
- **Have a qualified kinesiologist or physical therapist review it** before the coach or feedback report relies on it.
- Avoid copying content summarised from copyrighted books, and AGPL code (wger) in a closed app.

## Dropped since round 1
- **Product Manager Skills (Dean Peters):** non-commercial licence; replaced by MIT/Apache options.
- **AccessLint for the phone app:** web-only; keep only for the web build if needed.
- **Community Maestro skill (tovimx):** no licence; replaced by the official Maestro MCP.
- **Anthropic webapp-testing:** still fine, but Microsoft's official Playwright tools are the main pick.

## App store research: terms of service
Apple's terms forbid automated scraping of App Store content. Google forbids harvesting reviewers' personal data and automated access against robots.txt. For competitor research, use Apple's official search/RSS endpoints and manual or browser-assisted review, not bulk scrapers.

## Sources
[Supabase plugin](https://claude.com/marketplace/plugins/supabase) · [supabase/agent-skills](https://github.com/supabase/agent-skills) · [pg-aiguide](https://github.com/timescale/pg-aiguide) · [Expo skills](https://github.com/expo/skills) · [Vercel agent skills](https://github.com/vercel-labs/agent-skills) · [Anthropic skills](https://github.com/anthropics/skills) · [Playwright CLI](https://github.com/microsoft/playwright-cli) · [Playwright MCP](https://github.com/microsoft/playwright-mcp) · [Maestro MCP](https://docs.maestro.dev/get-started/maestro-mcp) · [GitHub plugin](https://claude.com/plugins/github) · [code-review](https://claude.com/plugins/code-review) · [security-guidance](https://code.claude.com/docs/en/security-guidance) · [claude-api skill](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/claude-api-skill) · [Firecrawl plugin](https://claude.com/marketplace/plugins/firecrawl) · [Exa](https://github.com/exa-labs/exa-mcp-server) · [Sentry plugin](https://claude.com/marketplace/plugins/sentry) · [accessibility-agents](https://github.com/Community-Access/accessibility-agents) · [Callstack skills](https://github.com/callstackincubator/agent-skills) · [threejs-skills](https://skills.sh/cloudai-x/threejs-skills) · [supabase-pentest-skills](https://github.com/yoanbernabeu/supabase-pentest-skills) · [CCPM](https://github.com/automazeio/ccpm) · [gh-pms](https://github.com/fadymondy/gh-pms) · [cc-sdd](https://github.com/gotalab/cc-sdd) · [phuryn/pm-skills](https://github.com/phuryn/pm-skills) · [product-on-purpose/pm-skills](https://github.com/product-on-purpose/pm-skills) · [app-store-compliance](https://www.skills.sh/cookiemonsterdev/agents-skills/app-store-compliance) · [exercise-science skill](https://github.com/alexclowe/awesome-claude-cowork-plugins) · [free-exercise-db](https://github.com/yuhonas/free-exercise-db) · [Uberon](https://github.com/obophenotype/uberon) · [ACSM 2026 guidelines](https://acsm.org/resistance-training-guidelines-update/) · [Apple media services terms](https://www.apple.com/legal/internet-services/itunes/us/terms.html)
