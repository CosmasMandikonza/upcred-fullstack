# Upcred Architecture

## Why this matters for Hack2Build: Payments x402

- **Tooling & Infrastructure:** Upcred is a reliability console for x402 payments on Avalanche Fuji, acting like Postman + Datadog for payment agents.
- **Data-Powered AI for Payments:** It ingests real x402 / Thirdweb error payloads and uses rules + AI to turn them into structured diagnostics and fixes.
- **AI-Powered Financial Agents:** By surfacing agent trust via Reap (ERC-8004), it gives payment agents a portable reputation signal other apps can read.

---

## Overview

Upcred is an **x402 Reliability & Trust Copilot** for the Avalanche ecosystem. It's designed as a critical infrastructure tool for developers building AI agents with x402 payments on Avalanche Fuji.

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                           UPCRED CONSOLE                             │
│                      (Next.js 15 + React)                           │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────┐ │
│  │ Setup Wizard │  │    Error     │  │ Facilitator  │  │  Agent   │ │
│  │   Component  │  │ Interpreter  │  │   Health     │  │  Trust   │ │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘  └────┬─────┘ │
│         │                 │                 │               │       │
└─────────┼─────────────────┼─────────────────┼───────────────┼───────┘
          │                 │                 │               │
          ▼                 ▼                 ▼               ▼
┌─────────────────────────────────────────────────────────────────────┐
│                         API LAYER (Next.js API Routes)               │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  /api/setup/validate     - Configuration validation                  │
│  /api/errors/interpret   - Error analysis                           │
│  /api/facilitator/check  - Health monitoring                        │
│  /api/reap/trust         - Agent trust metrics                      │
│  /api/test-x402          - x402 flow simulation                     │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
          │                 │                 │               │
          ▼                 ▼                 ▼               ▼
┌─────────────────────────────────────────────────────────────────────┐
│                        CORE MODULES (src/lib/)                       │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐      │
│  │   avalanche.ts  │  │ errorInterpreter│  │facilitatorHealth│      │
│  │  RPC helpers,   │  │  Pattern match, │  │ SRE metrics,    │      │
│  │  chain config   │  │  AI enhancement │  │ gas estimates   │      │
│  └────────┬────────┘  └────────┬────────┘  └────────┬────────┘      │
│           │                    │                    │               │
│  ┌────────┴────────┐  ┌────────┴────────┐  ┌────────┴────────┐      │
│  │  agentTrust.ts  │  │ x402TestFlow.ts │  │  validation.ts  │      │
│  │  Reap metrics,  │  │ End-to-end test │  │  Zod schemas    │      │
│  │  trust scores   │  │ x402 flows      │  │                 │      │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘      │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
          │                 │                 │               │
          ▼                 ▼                 ▼               ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      EXTERNAL INTEGRATIONS                           │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐      │
│  │  Avalanche RPC  │  │   Reap Protocol │  │   Thirdweb      │      │
│  │     (viem)      │  │   (ERC-8004)    │  │   (ERC-4337)    │      │
│  │                 │  │                 │  │                 │      │
│  │ • Chain queries │  │ • Agent registry│  │ • Bundler API   │      │
│  │ • Balance check │  │ • Reputation    │  │ • Smart accounts│      │
│  │ • Tx broadcast  │  │ • Job history   │  │ • Facilitator   │      │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘      │
│                                                                      │
│  ┌─────────────────┐  ┌─────────────────┐                           │
│  │    LLM API      │  │    Prisma DB    │                           │
│  │   (Optional)    │  │   (SQLite)      │                           │
│  │                 │  │                 │                           │
│  │ • Error explain │  │ • Health history│                           │
│  │ • AI copilot    │  │ • Error cache   │                           │
│  └─────────────────┘  └─────────────────┘                           │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

## Module Details

### 1. Setup Wizard (`/api/setup/validate`)

**Purpose:** Validates complete x402 + Thirdweb + ERC-4337 configuration before developers waste hours debugging.

**Key Validations:**
- Chain ID check (must be 43113 for Fuji)
- ERC-4337 mode detection (warns if 7702 is attempted)
- RPC endpoint health and rate-limit risk assessment
- Facilitator wallet balance verification
- Optional x402 endpoint test flow

**Why It Matters:**
Most hackathon builders hit the "Chain does not support EIP-7702" error because they don't know Fuji requires ERC-4337. This validator catches that immediately.

### 2. Error Interpreter (`/api/errors/interpret`)

**Purpose:** Translates cryptic x402 and Thirdweb errors into actionable fixes.

**Pattern Categories:**
| Category | Trigger Patterns | Severity |
|----------|------------------|----------|
| `FUJI_7702_UNSUPPORTED` | "EIP-7702", "does not support" | Critical |
| `THIRDWEB_BUNDLER_ERROR` | "BUNDLER_CALL_FAILED", "AA21", "AA22" | High |
| `RPC_RATE_LIMIT_OR_UNAVAILABLE` | "429", "rate limit", "ETIMEDOUT" | Medium |
| `FACILITATOR_UNDERFUNDED` | "insufficient funds", "balance too low" | High |
| `INVALID_CHAIN_ID` | "wrong chain", "43114" (mainnet ID) | High |

**AI Enhancement:**
If `LLM_API_KEY` is configured, errors are enriched with natural language explanations using GPT-3.5/4 or compatible API.

### 3. Facilitator Health (`/api/facilitator/check`)

**Purpose:** SRE-grade monitoring for x402 facilitator wallets.

**Metrics Provided:**
- AVAX balance with estimated transactions remaining
- RPC latency and health status
- Rate-limit risk assessment (public vs dedicated RPC)
- ERC-7702 on Fuji warning

**Thresholds:**
- Critical: < 0.05 AVAX or RPC > 3000ms
- Degraded: < 0.2 AVAX or RPC > 1500ms
- Healthy: ≥ 0.5 AVAX and RPC < 500ms

### 4. Agent Trust (`/api/reap/trust`)

**Purpose:** Surfaces on-chain reputation from Reap Protocol (ERC-8004).

**Metrics:**
- Jobs completed
- Total payment volume (USDC)
- Average rating (1-5)
- Completion and dispute rates

**Upcred Trust Score:**
Combined 0-100 score factoring:
- Reputation (40%): Rating + job count
- Reliability (40%): Completion rate - disputes
- Volume (20%): Transaction history

> **Note:** MVP uses a mocked Reap adapter; real integration would plug into ERC-8004 contracts on Avalanche and/or Reap's API.

### 5. x402 Test Flow (`/api/test-x402`)

**Purpose:** End-to-end validation of x402 payment stack.

**Test Scenarios:**
- `dry-run`: Mock responses matching real x402 error patterns
- `live`: Actual calls to configured x402 gateway (when configured)

**Simulated Errors:**
- 7702 unsupported error
- Bundler call failures
- RPC rate limiting
- Underfunded facilitator

## Data Flow

### Setup Validation Flow
```
User Input → Zod Validation → RPC Health Check → Balance Query → ERC Mode Check → Results
     │              │                │                 │              │
     └──────────────┴────────────────┴─────────────────┴──────────────┘
                              │
                              ▼
                    Structured Validation Report
                    (Issues, Warnings, Recommendations)
```

### Error Interpretation Flow
```
Raw Error JSON → Safe Parse → Extract Strings → Pattern Match → Category → Interpretation
                                                      │
                                        (If LLM_API_KEY) LLM Enhancement
                                                      │
                                                      ▼
                                          ErrorInterpretation Object
```

### Trust Assessment Flow
```
Agent Address → Reap API/Mock → Metrics → Trust Score Calculation
       │              │             │              │
       └──────────────┴─────────────┴──────────────┘
                       │
    (If provided)      │
Facilitator Health ────┘
                       │
                       ▼
              Upcred Trust Score
              (0-100, Grade A-F, Badges)
```

## Technology Choices

| Layer | Technology | Rationale |
|-------|------------|-----------|
| Frontend | Next.js 15 + React | Fast iteration, SSR for SEO |
| Styling | Tailwind CSS | Rapid prototyping, dark theme |
| Web3 | viem | Type-safe, modern Ethereum library |
| Database | Prisma + SQLite | Zero-config local dev, easy migration |
| Validation | Zod | Runtime type safety for API inputs |
| Charts | Chart.js | Lightweight, easy visualization |

## Security Considerations

- **No private keys stored**: Facilitator addresses only, never keys
- **RPC URL validation**: Must be valid URL format
- **Address checksums**: All addresses normalized and validated
- **Rate limiting**: API routes should implement rate limiting in production
- **Environment isolation**: All secrets via `.env`, never committed

## Hackathon Criteria Alignment

| Criterion | How Upcred Addresses It |
|-----------|-------------------------|
| **Innovation** | First tool combining x402 reliability + ERC-8004 trust for Avalanche |
| **Technical Excellence** | Typed SDKs, clean abstractions, real RPC integration |
| **User Experience** | Wizard-based validation, clear error explanations |
| **Real-World Impact** | Directly solves #1 pain point from hackathon Discord |

## Future Roadmap

### Technical
- [ ] Real Reap Protocol SDK integration
- [ ] Thirdweb SDK deep integration
- [ ] WebSocket for real-time balance alerts
- [ ] Multi-network support (Mainnet, other EVMs)

### Product
- [ ] Discord/Telegram alerts for low balance
- [ ] Embeddable trust badges for agent websites
- [ ] API access for CI/CD integration
- [ ] Team collaboration features

---

*Upcred: The reliability & trust copilot for the Avalanche x402 ecosystem.*
