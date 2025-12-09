# Upcred – Postman + Datadog for x402 Payments

**Built for Hack2Build: Payments x402 on Avalanche.**

Instead of wasting days on `BUNDLER_CALL_FAILED`, bad chain IDs, and underfunded facilitators, Upcred turns x402 debugging into a guided 5-minute flow.

**Here's the workflow:**

1. **Validate config** – Run the Fuji + Thirdweb + x402 Setup Wizard.
2. **Paste an error** – Send any x402 / Thirdweb error JSON to the Error Interpreter.
3. **Check health & trust** – Confirm your facilitator wallet + RPC are healthy and see your agent's trust signal via Reap (ERC-8004).

Upcred makes "Does my payment agent actually work?" a 30-second question instead of a 3-day grind.

---

## Avalanche & x402 Integration

| Component | Details |
|-----------|---------|
| **Network** | Avalanche Fuji (chain ID `43113`) |
| **Payments** | x402-protected endpoints, tested via dry-run and live test flows |
| **Account Abstraction** | ERC-4337 vs 7702 detection (catches the common "Chain does not support EIP-7702 on Fuji" error) |
| **SDK** | Thirdweb bundler + RPC calls for x402 flows |
| **Agent Trust** | Reap Protocol (ERC-8004) integration surface (mock metrics in this MVP; real contract/API can drop into the same adapter) |

---

## AI Error Interpreter

Upcred uses a hybrid approach:

1. **Deterministic rules** for known x402 / Thirdweb patterns (e.g. ERC-7702 on Fuji, `BUNDLER_CALL_FAILED`, RPC rate limits, underfunded facilitator wallets).
2. **LLM-enhanced explanations** on top of those rules when `LLM_API_KEY` is configured, adding richer root-cause analysis and remediation steps tailored to Avalanche Fuji.

This keeps the core logic predictable while still giving judges a clear AI component.

### Detected Error Patterns

| Pattern | Severity | What Upcred Does |
|---------|----------|------------------|
| `Chain does not support EIP-7702` | 🔴 Critical | Explains Fuji requires ERC-4337, provides Thirdweb toggle instructions |
| `BUNDLER_CALL_FAILED` / AA21-AA25 | 🟠 High | Identifies UserOperation issue, suggests gas/nonce fixes |
| RPC 429 / rate limit | 🟡 Medium | Recommends switching to Alchemy/Infura |
| Insufficient funds | 🟠 High | Links to Fuji faucet with coupon code |
| Wrong chain ID | 🟠 High | Shows correct Fuji config |

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env with your RPC URL, optional LLM_API_KEY

# 3. Initialize database
npx prisma generate
npx prisma migrate dev --name init

# 4. Run the app
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Demo Path for Judges (2 minutes)

1. **Landing** (`/`) → Click "Launch Console"
2. **Setup Wizard** → Click "Load Example Config" → "Validate Configuration"
   - See pass/fail for each check with ✅❌⚠️ indicators
3. **Error Interpreter** → Click "Load Sample Error" → "Interpret Error"
   - See categorized diagnosis with severity badge
   - If `LLM_API_KEY` is set, see "AI-enhanced explanation" badge
4. **Facilitator Health** → Enter any address → "Run Health Check"
   - See balance, estimated TX left, RPC latency
5. **Agent Trust** → See Reap metrics (mock data with note)

---

## Environment Variables

```bash
# Required
FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
DATABASE_URL="file:./dev.db"

# Recommended
FUJI_CHAIN_ID=43113

# AI Enhancement (Optional)
LLM_API_KEY=your_openai_key        # Enables AI-enhanced error explanations
LLM_ENDPOINT=https://api.openai.com/v1/chat/completions
LLM_MODEL=gpt-3.5-turbo

# Reap Protocol (Optional)
REAP_API_KEY=your_reap_key
```

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    UPCRED CONSOLE                        │
│           (Next.js 15 + Tailwind + TypeScript)          │
├─────────────────────────────────────────────────────────┤
│  Setup Wizard │ Error Interpreter │ Health │ Trust      │
└──────────────────────────┬──────────────────────────────┘
                           │
          ┌────────────────┼────────────────┐
          ▼                ▼                ▼
   ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
   │ Avalanche RPC│ │ LLM API      │ │Reap Protocol │
   │   (viem)     │ │ (Optional)   │ │ (ERC-8004)   │
   └──────────────┘ └──────────────┘ └──────────────┘
```

See [docs/architecture.md](./docs/architecture.md) for full technical details.

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Web3 | viem |
| Database | Prisma + SQLite |
| Validation | Zod |

---

## Hackathon Track Alignment

### Tooling & Infrastructure ← Primary Track
Upcred is a reliability console for x402 payments on Avalanche Fuji, acting like **Postman + Datadog** for payment agents.

### Data-Powered AI for Payments
Ingests real x402 / Thirdweb error payloads and uses rules + AI to turn them into structured diagnostics and fixes.

### AI-Powered Financial Agents
By surfacing agent trust via Reap (ERC-8004), it gives payment agents a portable reputation signal.

---

## License

MIT

---

**Built for Hack2Build: Payments x402 Edition**

*Upcred: Debug x402 in minutes, not days.*
