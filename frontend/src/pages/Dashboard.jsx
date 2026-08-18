import { useMemo } from 'react'
import {
  LineChart, Line, AreaChart, Area, XAxis, YAxis, Tooltip,
  CartesianGrid, ResponsiveContainer, ReferenceLine
} from 'recharts'
import {
  Activity, Clock, Car, Zap, Flame, Wind,
  TrendingUp, Award, Cpu, Database
} from 'lucide-react'
import { PageHeader, StatCard, Card, SectionLabel, Progress, GlowNumber, TIP } from '../components/UI'

export default function Dashboard({ metrics = [], status = {} }) {
  const last = metrics[metrics.length - 1]

  const chart = useMemo(() => metrics.slice(-120).map(m => ({
    ep:       m.episode,
    reward:   +m.mean_reward?.toFixed(2),
    wait:     +m.avg_waiting_time?.toFixed(1),
    tp:       m.throughput,
    fuel:     +m.fuel_consumption?.toFixed(1),
    co2:      +m.co2_emissions?.toFixed(1),
    speed:    +m.avg_speed?.toFixed(2),
  })), [metrics])

  const pct = status.total_episodes > 0
    ? Math.min(100, Math.round(status.episode/status.total_episodes*100)) : 0

  const elapsed = status.elapsed
    ? `${Math.floor(status.elapsed/60)}m ${Math.round(status.elapsed%60)}s`
    : '—'

  return (
    <div style={{ padding:28, display:'flex', flexDirection:'column', gap:20 }}>
      <PageHeader
        title="Dashboard"
        subtitle="Real-time MADDPG training metrics — Multi-Agent Actor-Critic Framework for Traffic Signal Control"
        badge={
          <span className={`badge badge-${status.training_active?'emerald':'indigo'}`}>
            <span className={status.training_active?'pulse-dot':''} style={{
              width:6, height:6, borderRadius:'50%', display:'inline-block',
              background:'currentColor', color:status.training_active?'#10b981':'#6366f1'
            }}/>
            {status.training_active ? 'Training' : 'Idle'}
          </span>
        }
      />

      {/* ── KPI Grid ─────────────────────────────── */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:14 }}>
        <StatCard icon={Award}    delay={0}   label="Mean Reward"       value={last?.mean_reward?.toFixed(2)}           color="#6366f1" sub={`Best: ${status.best_reward?.toFixed(2)??'—'}`} trend={last?.mean_reward>0?1:-1}/>
        <StatCard icon={Clock}    delay={60}  label="Avg Wait Time"     value={last?.avg_waiting_time?.toFixed(1)} unit="s" color="#f59e0b" sub="per vehicle"/>
        <StatCard icon={Car}      delay={120} label="Throughput"        value={last?.throughput}                         color="#8b5cf6" sub="vehicles / episode"/>
        <StatCard icon={Activity} delay={180} label="Avg Speed"         value={last?.avg_speed?.toFixed(1)}         unit=" m/s" color="#10b981" sub="network average"/>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:14 }}>
        <StatCard icon={Cpu}      delay={0}   label="Total Steps"       value={status.total_steps?.toLocaleString()}     color="#06b6d4" sub="environment interactions"/>
        <StatCard icon={Database} delay={60}  label="Buffer Fill"       value={last?.buffer_size?.toLocaleString()??'—'} color="#a78bfa" sub="replay buffer entries"/>
        <StatCard icon={Flame}    delay={120} label="Fuel Consumption"  value={last?.fuel_consumption?.toFixed(1)}       color="#f43f5e" sub="relative index"/>
        <StatCard icon={Wind}     delay={180} label="CO₂ Emissions"     value={last?.co2_emissions?.toFixed(1)}          color="#34d399" sub="relative index"/>
      </div>

      {/* ── Progress ─────────────────────────────── */}
      {status.training_active && (
        <Card style={{ padding:18 }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10 }}>
            <div>
              <span style={{ fontSize:13, color:'var(--text-200)', fontWeight:500 }}>Training Progress</span>
              <span style={{ fontSize:11, color:'var(--text-400)', marginLeft:8 }}>
                Episode {status.episode} / {status.total_episodes} · {elapsed}
              </span>
            </div>
            <GlowNumber value={`${pct}%`} color="#6366f1" size={20}/>
          </div>
          <Progress value={status.episode} max={status.total_episodes}/>
        </Card>
      )}

      {/* ── Reward Chart ─────────────────────────── */}
      <Card style={{ padding:20 }}>
        <SectionLabel>Episode reward convergence</SectionLabel>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={chart}>
            <defs>
              <linearGradient id="gr" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%"   stopColor="#6366f1" stopOpacity={0.3}/>
                <stop offset="100%" stopColor="#6366f1" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)"/>
            <XAxis dataKey="ep" {...TIP} tick={{fill:'#505070',fontSize:10}}/>
            <YAxis {...TIP} tick={{fill:'#505070',fontSize:10}}/>
            <Tooltip {...TIP}/>
            <ReferenceLine y={0} stroke="rgba(255,255,255,0.1)" strokeDasharray="4 4"/>
            <Area type="monotone" dataKey="reward" stroke="#6366f1" fill="url(#gr)" strokeWidth={2} dot={false} name="Reward"/>
          </AreaChart>
        </ResponsiveContainer>
      </Card>

      {/* ── Three charts row ─────────────────────── */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:14 }}>
        <Card style={{ padding:20 }}>
          <SectionLabel>Avg waiting time (s)</SectionLabel>
          <ResponsiveContainer width="100%" height={140}>
            <AreaChart data={chart}>
              <defs>
                <linearGradient id="ga" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.25}/>
                  <stop offset="100%" stopColor="#f59e0b" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)"/>
              <XAxis dataKey="ep" tick={{fill:'#505070',fontSize:9}} hide/>
              <YAxis tick={{fill:'#505070',fontSize:9}}/>
              <Tooltip {...TIP}/>
              <Area type="monotone" dataKey="wait" stroke="#f59e0b" fill="url(#ga)" strokeWidth={2} dot={false} name="Wait (s)"/>
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card style={{ padding:20 }}>
          <SectionLabel>Vehicle throughput</SectionLabel>
          <ResponsiveContainer width="100%" height={140}>
            <AreaChart data={chart}>
              <defs>
                <linearGradient id="gp" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.25}/>
                  <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)"/>
              <XAxis dataKey="ep" tick={{fill:'#505070',fontSize:9}} hide/>
              <YAxis tick={{fill:'#505070',fontSize:9}}/>
              <Tooltip {...TIP}/>
              <Area type="monotone" dataKey="tp" stroke="#8b5cf6" fill="url(#gp)" strokeWidth={2} dot={false} name="Throughput"/>
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card style={{ padding:20 }}>
          <SectionLabel>Avg network speed (m/s)</SectionLabel>
          <ResponsiveContainer width="100%" height={140}>
            <AreaChart data={chart}>
              <defs>
                <linearGradient id="gs" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.25}/>
                  <stop offset="100%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)"/>
              <XAxis dataKey="ep" tick={{fill:'#505070',fontSize:9}} hide/>
              <YAxis tick={{fill:'#505070',fontSize:9}}/>
              <Tooltip {...TIP}/>
              <Area type="monotone" dataKey="speed" stroke="#10b981" fill="url(#gs)" strokeWidth={2} dot={false} name="Speed"/>
            </AreaChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* ── Recent episodes table ─────────────────── */}
      {metrics.length > 0 && (
        <Card style={{ padding:20 }}>
          <SectionLabel>Recent episodes log</SectionLabel>
          <div style={{ overflowX:'auto' }}>
            <table style={{ width:'100%', borderCollapse:'collapse', fontSize:12 }}>
              <thead>
                <tr style={{ borderBottom:'1px solid rgba(99,102,241,0.2)' }}>
                  {['Ep','Reward','Wait (s)','Throughput','Speed','Fuel','CO₂','Halting','A-Loss','C-Loss'].map(h=>(
                    <th key={h} style={{ textAlign:'left',padding:'6px 10px',color:'var(--text-400)',fontWeight:500,fontSize:11,letterSpacing:'0.5px' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...metrics].reverse().slice(0,12).map((m,i)=>(
                  <tr key={m.episode} style={{ borderBottom:'1px solid rgba(255,255,255,0.03)',
                    background: i===0?'rgba(99,102,241,0.05)':'transparent',
                    transition:'background 0.2s' }}>
                    <td style={{ padding:'6px 10px',color:'#818cf8',fontFamily:'var(--font-mono)' }}>{m.episode}</td>
                    <td style={{ padding:'6px 10px',color:m.mean_reward>0?'#34d399':'#fb7185',fontFamily:'var(--font-mono)',fontWeight:600 }}>{m.mean_reward?.toFixed(3)}</td>
                    <td style={{ padding:'6px 10px',color:'#fcd34d',fontFamily:'var(--font-mono)' }}>{m.avg_waiting_time?.toFixed(1)}</td>
                    <td style={{ padding:'6px 10px',color:'#c4b5fd',fontFamily:'var(--font-mono)' }}>{m.throughput}</td>
                    <td style={{ padding:'6px 10px',color:'#6ee7b7',fontFamily:'var(--font-mono)' }}>{m.avg_speed?.toFixed(2)}</td>
                    <td style={{ padding:'6px 10px',color:'#fca5a5',fontFamily:'var(--font-mono)' }}>{m.fuel_consumption?.toFixed(1)}</td>
                    <td style={{ padding:'6px 10px',color:'#86efac',fontFamily:'var(--font-mono)' }}>{m.co2_emissions?.toFixed(1)}</td>
                    <td style={{ padding:'6px 10px',color:'var(--text-400)',fontFamily:'var(--font-mono)' }}>{m.total_halting}</td>
                    <td style={{ padding:'6px 10px',color:'var(--text-400)',fontFamily:'var(--font-mono)' }}>{m.actor_loss?.toFixed(5)}</td>
                    <td style={{ padding:'6px 10px',color:'var(--text-400)',fontFamily:'var(--font-mono)' }}>{m.critic_loss?.toFixed(5)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  )
}
