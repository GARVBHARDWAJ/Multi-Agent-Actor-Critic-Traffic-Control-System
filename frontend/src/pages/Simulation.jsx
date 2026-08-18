import { useState } from 'react'
import { Wifi, WifiOff, MapPin, Gauge, Wind, Zap, Users, Clock } from 'lucide-react'
import { PageHeader, Card, StatCard, SectionLabel, Badge, Progress, MetricRow, GlowNumber } from '../components/UI'

function TrafficLight({ phase }) {
  const states = [
    [true,false,false],   // NS Green → red off, amber off, green ON
    [false,true,false],   // NS Yellow
    [true,false,false],   // EW Green
    [false,true,false],   // EW Yellow
  ]
  const [r,a,g] = states[phase]??[false,false,false]
  return (
    <div className="tl-housing" style={{ width:24 }}>
      <div className="tl-lens" style={{ background:r?'#f43f5e':'rgba(244,63,94,0.12)', boxShadow:r?'0 0 8px #f43f5e':'' }}/>
      <div className="tl-lens" style={{ background:a?'#f59e0b':'rgba(245,158,11,0.12)', boxShadow:a?'0 0 8px #f59e0b':'' }}/>
      <div className="tl-lens" style={{ background:g?'#10b981':'rgba(16,185,129,0.12)', boxShadow:g?'0 0 8px #10b981':'' }}/>
    </div>
  )
}

function QueueBar({ label, value, max=15, color }) {
  return (
    <div style={{ marginBottom:8 }}>
      <div style={{ display:'flex', justifyContent:'space-between', fontSize:11, color:'var(--text-400)', marginBottom:3 }}>
        <span>{label}</span><span style={{ color, fontFamily:'var(--font-mono)' }}>{value} veh</span>
      </div>
      <Progress value={value} max={max} color={color} height={5}/>
    </div>
  )
}

function IntersectionCard({ node, selected, onSelect }) {
  if (!node) return <div className="card" style={{ padding:20, minHeight:200, opacity:0.3 }}><div style={{color:'var(--text-400)'}}>Loading…</div></div>
  const phaseColors = ['#10b981','#f59e0b','#10b981','#f59e0b']
  const pc = phaseColors[node.phase]??'#6366f1'
  const congestion = Math.min(100, (node.total_queue/15)*100)

  return (
    <div className={`card${selected?' card-glow':''}`}
      style={{ padding:18, cursor:'pointer', borderColor:selected?'rgba(99,102,241,0.5)':'', transition:'all 0.3s' }}
      onClick={()=>onSelect(selected?null:node.id)}>

      {/* Header */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:12 }}>
        <div style={{ flex:1 }}>
          <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:2 }}>
            <MapPin size={11} color="var(--text-400)"/>
            <span style={{ fontSize:10, color:'var(--text-400)' }}>{node.district}</span>
          </div>
          <div style={{ fontSize:13, fontWeight:600, color:'var(--text-100)', lineHeight:1.2 }}>{node.name}</div>
        </div>
        <TrafficLight phase={node.phase}/>
      </div>

      {/* Phase badge */}
      <div style={{ marginBottom:12 }}>
        <span style={{ fontSize:10, padding:'2px 8px', borderRadius:20, fontWeight:600,
          background:`${pc}18`, color:pc, border:`1px solid ${pc}44` }}>
          {node.phase_name}
        </span>
        <span style={{ fontSize:10, color:'var(--text-400)', marginLeft:6 }}>
          {node.time_in_phase}s
        </span>
      </div>

      {/* Queues */}
      <QueueBar label="N-S Queue" value={node.queue_ns} color="#6366f1"/>
      <QueueBar label="E-W Queue" value={node.queue_ew} color="#8b5cf6"/>

      {/* Stats grid */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginTop:10 }}>
        <div style={{ padding:'6px 8px', borderRadius:8, background:'rgba(245,158,11,0.08)', border:'1px solid rgba(245,158,11,0.15)' }}>
          <div style={{ fontSize:9, color:'#fcd34d', marginBottom:1 }}>WAIT</div>
          <div style={{ fontSize:15, fontWeight:700, color:'#f59e0b', fontFamily:'var(--font-display)' }}>{node.wait}s</div>
        </div>
        <div style={{ padding:'6px 8px', borderRadius:8, background:'rgba(16,185,129,0.08)', border:'1px solid rgba(16,185,129,0.15)' }}>
          <div style={{ fontSize:9, color:'#6ee7b7', marginBottom:1 }}>FLOW</div>
          <div style={{ fontSize:15, fontWeight:700, color:'#10b981', fontFamily:'var(--font-display)' }}>{node.flow}</div>
        </div>
        <div style={{ padding:'6px 8px', borderRadius:8, background:'rgba(139,92,246,0.08)', border:'1px solid rgba(139,92,246,0.15)' }}>
          <div style={{ fontSize:9, color:'#c4b5fd', marginBottom:1 }}>SPEED</div>
          <div style={{ fontSize:15, fontWeight:700, color:'#8b5cf6', fontFamily:'var(--font-display)' }}>{node.speed} m/s</div>
        </div>
        <div style={{ padding:'6px 8px', borderRadius:8, background:'rgba(99,102,241,0.08)', border:'1px solid rgba(99,102,241,0.15)' }}>
          <div style={{ fontSize:9, color:'#a5b4fc', marginBottom:1 }}>REWARD</div>
          <div style={{ fontSize:15, fontWeight:700, color:node.reward>0?'#34d399':'#fb7185', fontFamily:'var(--font-display)' }}>{node.reward}</div>
        </div>
      </div>

      {/* Congestion bar */}
      <div style={{ marginTop:10 }}>
        <div style={{ fontSize:9, color:'var(--text-400)', marginBottom:3 }}>CONGESTION</div>
        <Progress value={congestion} max={100}
          color={congestion>70?'#f43f5e':congestion>40?'#f59e0b':'#10b981'} height={4}/>
      </div>
    </div>
  )
}

export default function Simulation({ simData, connected }) {
  const [selected, setSelected] = useState(null)
  const g = simData?.global
  const nodes = simData?.intersections ?? Array(4).fill(null)

  return (
    <div style={{ padding:28, display:'flex', flexDirection:'column', gap:20 }}>
      <PageHeader
        title="Live Simulation"
        subtitle="Real-time SUMO intersection state — MARL agents controlling 4 traffic signals via MADDPG"
        badge={<Badge color={connected?'emerald':'rose'}>
          {connected ? <><Wifi size={10}/>Connected</> : <><WifiOff size={10}/>Disconnected</>}
        </Badge>}>
        <div style={{ fontSize:11, fontFamily:'var(--font-mono)', color:'var(--text-400)' }}>
          Sim time: {g ? `${g.sim_time}s` : '—'}
        </div>
      </PageHeader>

      {/* Global KPIs */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:14 }}>
        <StatCard icon={Users}  label="Total Vehicles"   value={g?.total_vehicles}                  color="#6366f1"/>
        <StatCard icon={Clock}  label="Avg Wait"         value={g?.avg_waiting?.toFixed(1)} unit="s" color="#f59e0b"/>
        <StatCard icon={Gauge}  label="Network Speed"    value={g?.avg_speed?.toFixed(1)}  unit=" m/s" color="#10b981"/>
        <StatCard icon={Zap}    label="Total Flow"       value={g?.total_flow}                       color="#8b5cf6"/>
      </div>

      {/* Congestion gauge */}
      {g && (
        <Card style={{ padding:18 }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10 }}>
            <SectionLabel>Network congestion level</SectionLabel>
            <GlowNumber value={`${g.congestion}%`}
              color={g.congestion>70?'#f43f5e':g.congestion>40?'#f59e0b':'#10b981'} size={18}/>
          </div>
          <Progress value={g.congestion} max={100}
            color={g.congestion>70?'linear-gradient(90deg,#f43f5e,#fb923c)':
                   g.congestion>40?'linear-gradient(90deg,#f59e0b,#fbbf24)':
                   'linear-gradient(90deg,#10b981,#34d399)'} height={8}/>
          <div style={{ display:'flex', justifyContent:'space-between', fontSize:10, color:'var(--text-600)', marginTop:4 }}>
            <span>0% — Free flow</span><span>100% — Gridlock</span>
          </div>
        </Card>
      )}

      {/* Intersection grid */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
        {nodes.map((n,i)=>(
          <IntersectionCard key={i} node={n} selected={selected===i} onSelect={setSelected}/>
        ))}
      </div>

      {!simData && (
        <Card style={{ padding:40, textAlign:'center' }}>
          <div style={{ color:'var(--text-400)', marginBottom:8 }}>Connecting to simulation WebSocket…</div>
          <div style={{ fontSize:11, color:'var(--text-600)' }}>Make sure the backend server is running on port 8000</div>
        </Card>
      )}
    </div>
  )
}
