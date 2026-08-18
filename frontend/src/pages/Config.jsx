import { PageHeader, Card, SectionLabel, MetricRow, Badge } from '../components/UI'
import { Server, Monitor, Brain, Database, Network, Cpu, FileCode, GitBranch } from 'lucide-react'

function InfoBlock({ icon: Icon, title, color, children }) {
  return (
    <Card style={{ padding: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
        <div style={{
          width: 30, height: 30, borderRadius: 8, flexShrink: 0,
          background: `${color}18`, border: `1px solid ${color}33`,
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <Icon size={14} color={color} />
        </div>
        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-200)' }}>{title}</span>
      </div>
      {children}
    </Card>
  )
}

function CmdBlock({ label, cmd }) {
  const copy = () => navigator.clipboard.writeText(cmd).catch(() => {})
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ fontSize: 10, color: 'var(--text-400)', marginBottom: 4, fontWeight: 500 }}>{label}</div>
      <div onClick={copy}
        title="Click to copy"
        style={{
          background: 'var(--bg-900)', border: '1px solid var(--border)',
          borderLeft: '3px solid #10b981', borderRadius: 8,
          padding: '9px 14px', fontFamily: 'var(--font-mono)', fontSize: 12,
          color: '#6ee7b7', cursor: 'pointer', transition: 'background 0.2s',
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
        }}>
        {cmd}
      </div>
    </div>
  )
}

export default function Config({ status = {} }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <PageHeader
        title="Configuration"
        subtitle="Multi-Agent Actor-Critic Framework for Traffic Signal Control — project architecture & quick-start reference"
        badge={<Badge color="indigo">v2.0.0</Badge>}
      />

      <div style={{ padding: '0 28px 28px', display: 'flex', flexDirection: 'column', gap: 16 }}>

        {/* Project title banner */}
        <Card style={{ padding: 22, borderColor: 'rgba(99,102,241,0.3)' }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 700, color: '#a5b4fc', marginBottom: 6 }}>
            Multi-Agent Actor-Critic Framework for Traffic Signal Control
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-400)', lineHeight: 1.7 }}>
            Full-stack research platform combining <strong style={{ color: '#6ee7b7' }}>SUMO microscopic traffic simulation</strong>,
            <strong style={{ color: '#a5b4fc' }}> Multi-Agent Reinforcement Learning (MARL)</strong>,
            <strong style={{ color: '#c4b5fd' }}> Deep Reinforcement Learning (DRL)</strong>, and
            <strong style={{ color: '#fcd34d' }}> Multi-Agent Deep Deterministic Policy Gradient (MADDPG)</strong> with
            centralized training and decentralized execution (CTDE).
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
            {['SUMO Simulation','MARL','Reinforcement Learning','MADDPG','Actor-Critic','CTDE','PyTorch','FastAPI','React'].map(t => (
              <span key={t} style={{
                fontSize: 10, padding: '2px 8px', borderRadius: 20, fontWeight: 600,
                background: 'rgba(99,102,241,0.1)', color: '#818cf8',
                border: '1px solid rgba(99,102,241,0.2)'
              }}>{t}</span>
            ))}
          </div>
        </Card>

        {/* 2-col grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>

          <InfoBlock icon={Server} title="Backend — FastAPI" color="#10b981">
            <MetricRow label="Framework"    value="FastAPI 0.110 + Uvicorn" color="#6ee7b7" />
            <MetricRow label="Backend URL"  value="http://localhost:8000" color="#10b981" />
            <MetricRow label="API Docs"     value="http://localhost:8000/docs" color="#6366f1" />
            <MetricRow label="WS Training"  value="ws://localhost:8000/ws/training" color="#8b5cf6" />
            <MetricRow label="WS Sim"       value="ws://localhost:8000/ws/simulation" color="#8b5cf6" />
            <MetricRow label="Python"       value="3.10 or higher" />
          </InfoBlock>

          <InfoBlock icon={Monitor} title="Frontend — React" color="#6366f1">
            <MetricRow label="Framework"    value="React 18 + Vite 5" color="#a5b4fc" />
            <MetricRow label="Dev URL"      value="http://localhost:3000" color="#10b981" />
            <MetricRow label="Charts"       value="Recharts 2.12" />
            <MetricRow label="Animations"   value="Framer Motion 11" />
            <MetricRow label="Icons"        value="Lucide React" />
            <MetricRow label="Node.js"      value="18 LTS or higher" />
          </InfoBlock>

          <InfoBlock icon={Brain} title="MADDPG Architecture" color="#8b5cf6">
            <MetricRow label="Algorithm"    value="MADDPG (Lowe et al. 2017)" color="#c4b5fd" />
            <MetricRow label="Actor"        value="FC(256)→LN→ReLU×2→Sigmoid" />
            <MetricRow label="Critic"       value="FC(256)→LN→ReLU×2→Linear" />
            <MetricRow label="Obs space"    value="17-dim (queue, wait, phase, time)" />
            <MetricRow label="Action space" value="4-dim continuous → phase select" />
            <MetricRow label="Exploration"  value="Ornstein-Uhlenbeck (θ=0.15, σ=0.2)" />
            <MetricRow label="Target nets"  value="Polyak averaging τ = 0.01" />
            <MetricRow label="Grad clip"    value="0.5 (actor & critic)" />
          </InfoBlock>

          <InfoBlock icon={Database} title="SUMO Simulation" color="#f59e0b">
            <MetricRow label="SUMO_HOME (Win)"  value="C:\Program Files (x86)\Eclipse\Sumo" />
            <MetricRow label="SUMO_HOME (Mac)"  value="/usr/local/opt/sumo/share/sumo" />
            <MetricRow label="Config file"      value="sumo_configs/intersection.sumocfg" color="#fcd34d" />
            <MetricRow label="Network"          value="4-way signalized intersection" />
            <MetricRow label="Vehicle types"    value="car, truck, bus" />
            <MetricRow label="Sim duration"     value="3600 s (1 hour)" />
            <MetricRow label="Current mode"     value="Mock (SUMO optional)" color="#10b981" />
          </InfoBlock>

          <InfoBlock icon={Network} title="MARL Setup" color="#06b6d4">
            <MetricRow label="Paradigm"     value="Centralized Train / Decentralized Exec" color="#67e8f9" />
            <MetricRow label="N agents"     value="4 (one per intersection)" />
            <MetricRow label="Reward"       value="-0.4·queue - 0.4·wait + 0.2·throughput" />
            <MetricRow label="Replay buf"   value="100,000 transitions (shared)" />
            <MetricRow label="Batch size"   value="256" />
            <MetricRow label="Warmup"       value="1,000 steps before training" />
            <MetricRow label="Update freq"  value="Every 10 environment steps" />
          </InfoBlock>

          <InfoBlock icon={Cpu} title="Training Defaults" color="#f43f5e">
            <MetricRow label="Episodes"     value="500" />
            <MetricRow label="LR Actor"     value="1e-4" color="#fda4af" />
            <MetricRow label="LR Critic"    value="1e-3" color="#fda4af" />
            <MetricRow label="Gamma (γ)"    value="0.95" />
            <MetricRow label="Tau (τ)"      value="0.01" />
            <MetricRow label="Hidden dim"   value="256" />
            <MetricRow label="Max steps/ep" value="360 (= 3600 sim-s at 10s/step)" />
          </InfoBlock>

        </div>

        {/* Quick-start commands */}
        <Card style={{ padding: 20 }}>
          <SectionLabel>Quick-start commands — run in VS Code Terminal</SectionLabel>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginTop: 4 }}>
            <div>
              <div style={{ fontSize: 11, color: '#818cf8', fontWeight: 600, marginBottom: 8 }}>Terminal 1 — Backend</div>
              <CmdBlock label="1. Navigate to backend"    cmd="cd backend" />
              <CmdBlock label="2. Create virtual env"     cmd="python -m venv venv" />
              <CmdBlock label="3. Activate (Windows)"     cmd="venv\Scripts\activate" />
              <CmdBlock label="4. Install packages"       cmd="pip install -r requirements.txt" />
              <CmdBlock label="5. Start server"           cmd="python main.py" />
            </div>
            <div>
              <div style={{ fontSize: 11, color: '#10b981', fontWeight: 600, marginBottom: 8 }}>Terminal 2 — Frontend</div>
              <CmdBlock label="1. Navigate to frontend"   cmd="cd frontend" />
              <CmdBlock label="2. Install packages"       cmd="npm install" />
              <CmdBlock label="3. Start dev server"       cmd="npm run dev" />
              <CmdBlock label="4. Open in browser"        cmd="http://localhost:3000" />
              <CmdBlock label="5. API explorer"           cmd="http://localhost:8000/docs" />
            </div>
          </div>
        </Card>

        {/* File tree */}
        <Card style={{ padding: 20 }}>
          <SectionLabel><FileCode size={11} style={{ display: 'inline', marginRight: 6 }} />Project file structure</SectionLabel>
          <pre style={{
            fontFamily: 'var(--font-mono)', fontSize: 12, lineHeight: 2,
            color: 'var(--text-200)', overflow: 'auto', margin: 0
          }}>
{`MAAC-TSC/
├── start.bat                         ← double-click to launch everything
├── README.md
├── backend/
│   ├── main.py                       ← FastAPI server (port 8000)
│   ├── train.py                      ← CLI training script
│   ├── evaluate.py                   ← CLI evaluation + baseline compare
│   ├── requirements.txt
│   ├── agents/
│   │   └── maddpg_agent.py           ← Actor, Critic, ReplayBuffer, OUNoise
│   ├── environment/
│   │   └── sumo_env.py               ← SUMO TraCI wrapper
│   ├── api/
│   │   ├── training_manager.py       ← MADDPG training loop + WebSocket
│   │   └── simulation_state.py       ← Live intersection state generator
│   └── sumo_configs/
│       ├── intersection.net.xml      ← 4-way junction network
│       ├── intersection.rou.xml      ← Vehicle demand flows
│       └── intersection.sumocfg      ← SUMO configuration
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── index.html
    └── src/
        ├── App.jsx                   ← Routing + animated sidebar
        ├── main.jsx
        ├── index.css                 ← Global dark theme + animations
        ├── hooks/
        │   └── useStore.js           ← WebSocket state management
        ├── components/
        │   └── UI.jsx                ← Design system components
        └── pages/
            ├── Dashboard.jsx         ← Live KPIs + convergence charts
            ├── Training.jsx          ← Controls + loss charts + hyperparams
            ├── Simulation.jsx        ← Animated intersection cards
            ├── Comparison.jsx        ← Benchmark research charts
            └── Config.jsx            ← This page`}
          </pre>
        </Card>

      </div>
    </div>
  )
}
