import { useState } from 'react'
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, Legend } from 'recharts'
import { Play, Square, Pause, ChevronDown, ChevronUp, RotateCcw, Download } from 'lucide-react'
import { PageHeader, Card, StatCard, SectionLabel, Btn, Badge, Progress, GlowNumber, TIP } from '../components/UI'
import { api } from '../hooks/useStore'

const DEFAULTS = {
  episodes:500, lr_actor:0.0001, lr_critic:0.001,
  gamma:0.95, tau:0.01, batch_size:256, buffer_size:100000,
  hidden_dim:256, warmup_steps:1000, update_every:10,
  max_steps:360, n_agents:4
}

const CFG_META = {
  episodes:     { label:'Episodes',      desc:'Total training episodes',              min:50,  max:2000, step:50  },
  lr_actor:     { label:'LR Actor',      desc:'Actor network learning rate',          min:1e-5,max:1e-2, step:1e-5},
  lr_critic:    { label:'LR Critic',     desc:'Critic network learning rate',         min:1e-5,max:1e-2, step:1e-5},
  gamma:        { label:'Gamma (γ)',      desc:'Discount factor for future rewards',   min:0.8, max:0.999,step:0.01},
  tau:          { label:'Tau (τ)',        desc:'Polyak averaging coefficient',         min:0.001,max:0.1, step:0.001},
  batch_size:   { label:'Batch Size',    desc:'Minibatch size from replay buffer',    min:32,  max:1024, step:32  },
  buffer_size:  { label:'Buffer Size',   desc:'Replay buffer capacity',               min:5000,max:500000,step:5000},
  hidden_dim:   { label:'Hidden Dim',    desc:'Neural network hidden layer size',     min:64,  max:512,  step:64  },
  warmup_steps: { label:'Warmup Steps', desc:'Steps before training begins',         min:100, max:10000,step:100 },
  update_every: { label:'Update Every', desc:'Steps between gradient updates',       min:1,   max:50,   step:1   },
  max_steps:    { label:'Max Steps/Ep', desc:'Maximum steps per episode',            min:100, max:3600, step:50  },
  n_agents:     { label:'N Agents',     desc:'Number of traffic signal agents',      min:1,   max:8,    step:1   },
}

export default function Training({ metrics = [], status = {} }) {
  const [cfg, setCfg]     = useState(DEFAULTS)
  const [open, setOpen]   = useState(false)
  const [msg, setMsg]     = useState('')
  const [msgT, setMsgT]   = useState('info')

  const notify = (text, type='info') => { setMsg(text); setMsgT(type); setTimeout(()=>setMsg(''),4000) }

  const onStart  = async () => { try { const r=await api.start(cfg); notify(r.message||'Started','success') } catch(e){ notify('Error: '+e.message,'error') } }
  const onStop   = async () => { await api.stop();  notify('Training stopped','warn') }
  const onPause  = async () => { const r=await api.pause(); notify(r.paused?'Paused':'Resumed',r.paused?'warn':'success') }
  const onReset  = () => { setCfg(DEFAULTS); notify('Config reset to defaults','info') }

  const lossData = metrics.slice(-150).map(m => ({ ep:m.episode, actor:m.actor_loss, critic:m.critic_loss }))
  const pct = status.total_episodes > 0 ? Math.round(status.episode/status.total_episodes*100) : 0
  const elapsed = status.elapsed ? `${Math.floor(status.elapsed/60)}m ${Math.round(status.elapsed%60)}s` : '—'

  return (
    <div style={{ padding:28, display:'flex', flexDirection:'column', gap:20 }}>
      <PageHeader title="Training Control"
        subtitle="Configure and monitor MADDPG multi-agent learning — Centralized Training / Decentralized Execution"
        badge={<Badge color={status.training_active?'emerald':status.paused?'amber':'indigo'}>
          {status.training_active?(status.paused?'Paused':'Training'):'Idle'}
        </Badge>}>
        <Btn onClick={onStart}  variant="success" disabled={status.training_active}><Play size={13}/>Start</Btn>
        <Btn onClick={onPause}  variant="ghost"   disabled={!status.training_active}><Pause size={13}/>{status.paused?'Resume':'Pause'}</Btn>
        <Btn onClick={onStop}   variant="danger"  disabled={!status.training_active}><Square size={13}/>Stop</Btn>
        <Btn onClick={onReset}  variant="ghost"   disabled={status.training_active}><RotateCcw size={13}/></Btn>
      </PageHeader>

      {/* Toast */}
      {msg && (
        <div style={{ padding:'10px 16px', borderRadius:10, fontSize:12, fontFamily:'var(--font-mono)',
          background: msgT==='success'?'rgba(16,185,129,0.12)':msgT==='error'?'rgba(244,63,94,0.12)':msgT==='warn'?'rgba(245,158,11,0.12)':'rgba(99,102,241,0.12)',
          border:`1px solid ${msgT==='success'?'rgba(16,185,129,0.3)':msgT==='error'?'rgba(244,63,94,0.3)':msgT==='warn'?'rgba(245,158,11,0.3)':'rgba(99,102,241,0.3)'}`,
          color: msgT==='success'?'#6ee7b7':msgT==='error'?'#fda4af':msgT==='warn'?'#fcd34d':'#a5b4fc',
          animation:'fadeSlideUp 0.3s ease' }}>
          {msg}
        </div>
      )}

      {/* Progress */}
      <Card style={{ padding:20 }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
          <div>
            <span style={{ fontSize:14, fontWeight:500, color:'var(--text-200)' }}>Training Progress</span>
            <span style={{ fontSize:11, color:'var(--text-400)', marginLeft:10 }}>
              Episode {status.episode??0} / {status.total_episodes||cfg.episodes} · {elapsed} · {status.total_steps?.toLocaleString()??0} steps
            </span>
          </div>
          <GlowNumber value={`${pct}%`} color="#6366f1" size={22}/>
        </div>
        <Progress value={status.episode} max={status.total_episodes||cfg.episodes}/>
      </Card>

      {/* Stats */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:14 }}>
        <StatCard label="Best Reward"   value={status.best_reward?.toFixed(3)} color="#10b981"/>
        <StatCard label="Latest Reward" value={metrics.at(-1)?.mean_reward?.toFixed(3)} color="#6366f1"/>
        <StatCard label="Wait Time"     value={metrics.at(-1)?.avg_waiting_time?.toFixed(1)} unit="s" color="#f59e0b"/>
        <StatCard label="Buffer Fill"   value={metrics.at(-1)?.buffer_size?.toLocaleString()} color="#8b5cf6"/>
      </div>

      {/* Loss charts */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
        <Card style={{ padding:20 }}>
          <SectionLabel>Actor network loss</SectionLabel>
          <ResponsiveContainer width="100%" height={170}>
            <AreaChart data={lossData}>
              <defs>
                <linearGradient id="la" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.25}/>
                  <stop offset="100%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)"/>
              <XAxis dataKey="ep" tick={{fill:'#505070',fontSize:9}}/>
              <YAxis tick={{fill:'#505070',fontSize:9}}/>
              <Tooltip {...TIP}/>
              <Area type="monotone" dataKey="actor" name="Actor Loss" stroke="#10b981" fill="url(#la)" strokeWidth={2} dot={false}/>
            </AreaChart>
          </ResponsiveContainer>
        </Card>
        <Card style={{ padding:20 }}>
          <SectionLabel>Critic network loss</SectionLabel>
          <ResponsiveContainer width="100%" height={170}>
            <AreaChart data={lossData}>
              <defs>
                <linearGradient id="lc" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.25}/>
                  <stop offset="100%" stopColor="#f43f5e" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)"/>
              <XAxis dataKey="ep" tick={{fill:'#505070',fontSize:9}}/>
              <YAxis tick={{fill:'#505070',fontSize:9}}/>
              <Tooltip {...TIP}/>
              <Area type="monotone" dataKey="critic" name="Critic Loss" stroke="#f43f5e" fill="url(#lc)" strokeWidth={2} dot={false}/>
            </AreaChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Hyperparameter panel */}
      <Card style={{ padding:20 }}>
        <button onClick={()=>setOpen(o=>!o)} style={{
          display:'flex', alignItems:'center', justifyContent:'space-between',
          width:'100%', background:'none', border:'none', cursor:'pointer', padding:0 }}>
          <SectionLabel>Hyperparameter Configuration</SectionLabel>
          {open ? <ChevronUp size={14} color="var(--text-400)"/> : <ChevronDown size={14} color="var(--text-400)"/>}
        </button>

        {open && (
          <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:14, marginTop:16 }}>
            {Object.entries(CFG_META).map(([k, meta])=>(
              <label key={k}>
                <div style={{ fontSize:11, color:'var(--text-400)', marginBottom:3, fontWeight:500 }}>{meta.label}</div>
                <div style={{ fontSize:9, color:'var(--text-600)', marginBottom:5 }}>{meta.desc}</div>
                <input type="number"
                  value={cfg[k]}
                  min={meta.min} max={meta.max} step={meta.step}
                  disabled={status.training_active}
                  onChange={e=>setCfg(c=>({...c,[k]:parseFloat(e.target.value)}))}
                />
              </label>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
