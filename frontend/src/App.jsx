import { Routes, Route, NavLink, useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'
import {
  LayoutDashboard, Brain, Radio, BarChart3,
  Settings, ChevronRight, Activity, Wifi, WifiOff,
  TrafficCone, Cpu, Network, Zap
} from 'lucide-react'
import { useStore } from './hooks/useStore'
import Dashboard   from './pages/Dashboard'
import Training    from './pages/Training'
import Simulation  from './pages/Simulation'
import Comparison  from './pages/Comparison'
import Config      from './pages/Config'

const NAV = [
  { to:'/',           icon:LayoutDashboard, label:'Dashboard',   sub:'Overview & KPIs' },
  { to:'/training',   icon:Brain,           label:'Training',    sub:'MADDPG Learning'  },
  { to:'/simulation', icon:Radio,           label:'Live Sim',    sub:'SUMO + MARL'      },
  { to:'/comparison', icon:BarChart3,       label:'Benchmarks',  sub:'vs Baselines'     },
  { to:'/config',     icon:Settings,        label:'Config',      sub:'Hyperparameters'  },
]

const TAGS = ['SUMO','MARL','RL','MADDPG','Actor-Critic']

export default function App() {
  const { metrics, simData, status, connected } = useStore()
  const [collapsed, setCollapsed] = useState(false)
  const location = useLocation()
  const pct = status.total_episodes > 0
    ? Math.min(100, Math.round(status.episode / status.total_episodes * 100)) : 0

  return (
    <div style={{ display:'flex', height:'100vh', overflow:'hidden', position:'relative' }}>
      {/* Ambient background */}
      <div className="bg-grid"/>
      <div className="orb orb-1"/><div className="orb orb-2"/><div className="orb orb-3"/>

      {/* ── Sidebar ───────────────────────────────────── */}
      <aside style={{
        width: collapsed ? 64 : 240, flexShrink:0, position:'relative', zIndex:10,
        background:'linear-gradient(180deg, rgba(7,7,26,0.98) 0%, rgba(2,2,9,0.98) 100%)',
        borderRight:'1px solid rgba(99,102,241,0.15)',
        display:'flex', flexDirection:'column',
        transition:'width 0.3s cubic-bezier(0.4,0,0.2,1)',
        backdropFilter:'blur(20px)',
      }}>

        {/* Logo */}
        <div style={{ padding:'20px 16px 14px', borderBottom:'1px solid rgba(99,102,241,0.1)', overflow:'hidden' }}>
          <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom: collapsed?0:8 }}>
            <div style={{
              width:36, height:36, borderRadius:10, flexShrink:0,
              background:'linear-gradient(135deg,#6366f1,#8b5cf6)',
              display:'flex', alignItems:'center', justifyContent:'center',
              boxShadow:'0 0 16px rgba(99,102,241,0.5)',
            }}>
              <TrafficCone size={18} color="#fff"/>
            </div>
            {!collapsed && (
              <div>
                <div style={{ fontFamily:'var(--font-display)', fontWeight:800, fontSize:13, color:'#a5b4fc', lineHeight:1.2 }}>MAAC-TSC</div>
                <div style={{ fontSize:9, color:'var(--text-400)', lineHeight:1.2 }}>v2.0 Framework</div>
              </div>
            )}
          </div>
          {!collapsed && (
            <div style={{ display:'flex', flexWrap:'wrap', gap:3, marginTop:8 }}>
              {TAGS.map(t=>(
                <span key={t} style={{ fontSize:8, padding:'1px 5px', borderRadius:4,
                  background:'rgba(99,102,241,0.12)', color:'#818cf8',
                  border:'1px solid rgba(99,102,241,0.2)', fontWeight:600, letterSpacing:'0.5px' }}>
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Status pill */}
        {!collapsed && (
          <div style={{ padding:'10px 16px', borderBottom:'1px solid rgba(99,102,241,0.08)' }}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
              <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                <span className={status.training_active ? 'pulse-dot' : ''}
                  style={{ width:7, height:7, borderRadius:'50%', display:'inline-block', flexShrink:0,
                    background: status.training_active ? '#10b981' : 'rgba(255,255,255,0.15)',
                    color:'#10b981' }} />
                <span style={{ fontSize:11, color: status.training_active ? '#6ee7b7' : 'var(--text-400)' }}>
                  {status.training_active ? `Ep ${status.episode}/${status.total_episodes}` : 'Idle'}
                </span>
              </div>
              <div style={{ display:'flex', alignItems:'center', gap:4 }}>
                {connected
                  ? <Wifi size={11} color="#10b981"/>
                  : <WifiOff size={11} color="#f43f5e"/>}
              </div>
            </div>
            {status.training_active && (
              <div style={{ marginTop:6 }}>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width:`${pct}%` }}/>
                </div>
                <div style={{ fontSize:10, color:'var(--text-400)', marginTop:3, textAlign:'right' }}>{pct}%</div>
              </div>
            )}
          </div>
        )}

        {/* Nav */}
        <nav style={{ flex:1, padding:'8px 8px', overflowY:'auto' }}>
          {NAV.map(({ to, icon:Icon, label, sub }) => (
            <NavLink key={to} to={to} end={to==='/'}
              style={({ isActive }) => ({
                display:'flex', alignItems:'center', gap:10,
                padding: collapsed ? '10px 0' : '9px 10px',
                borderRadius:10, marginBottom:2,
                textDecoration:'none', position:'relative',
                justifyContent: collapsed ? 'center' : 'flex-start',
                background: isActive ? 'linear-gradient(135deg,rgba(99,102,241,0.15),rgba(139,92,246,0.1))' : 'transparent',
                border: isActive ? '1px solid rgba(99,102,241,0.25)' : '1px solid transparent',
                transition:'all 0.2s',
              })}>
              {({ isActive }) => (<>
                {isActive && !collapsed && <span className="nav-indicator"/>}
                <Icon size={16} color={isActive ? '#a5b4fc' : '#505080'} style={{ flexShrink:0 }}/>
                {!collapsed && (
                  <div>
                    <div style={{ fontSize:12, fontWeight:500, color: isActive ? '#c7d2fe' : '#707090', lineHeight:1.2 }}>{label}</div>
                    <div style={{ fontSize:10, color: isActive ? '#818cf8' : '#404060', lineHeight:1.2 }}>{sub}</div>
                  </div>
                )}
              </>)}
            </NavLink>
          ))}
        </nav>

        {/* Collapse button + Best reward */}
        <div style={{ padding:'12px 12px', borderTop:'1px solid rgba(99,102,241,0.1)' }}>
          {!collapsed && status.best_reward != null && (
            <div style={{ marginBottom:10, padding:'8px 10px', borderRadius:8,
              background:'rgba(16,185,129,0.08)', border:'1px solid rgba(16,185,129,0.2)' }}>
              <div style={{ fontSize:9, color:'#6ee7b7', letterSpacing:'1px', textTransform:'uppercase', marginBottom:2 }}>Best Reward</div>
              <div style={{ fontFamily:'var(--font-display)', fontSize:22, fontWeight:800, color:'#10b981' }}>
                {status.best_reward.toFixed(2)}
              </div>
            </div>
          )}
          <button onClick={() => setCollapsed(c=>!c)}
            style={{ width:'100%', display:'flex', alignItems:'center', justifyContent:'center',
              padding:'6px', border:'1px solid rgba(99,102,241,0.2)', borderRadius:8,
              background:'transparent', color:'var(--text-400)', cursor:'pointer', transition:'all 0.2s' }}>
            <ChevronRight size={14} style={{ transform: collapsed?'':'rotate(180deg)', transition:'transform 0.3s' }}/>
          </button>
        </div>
      </aside>

      {/* ── Main ────────────────────────────────────────── */}
      <main style={{ flex:1, overflowY:'auto', position:'relative', zIndex:1 }}>
        <Routes>
          <Route path="/"           element={<Dashboard  metrics={metrics} status={status} />}/>
          <Route path="/training"   element={<Training   metrics={metrics} status={status} />}/>
          <Route path="/simulation" element={<Simulation simData={simData} connected={connected}/>}/>
          <Route path="/comparison" element={<Comparison />}/>
          <Route path="/config"     element={<Config     status={status} />}/>
        </Routes>
      </main>
    </div>
  )
}
