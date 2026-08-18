import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

export function PageHeader({ title, subtitle, badge, children }) {
  return (
    <div style={{
      padding:'24px 28px 20px',
      borderBottom:'1px solid rgba(99,102,241,0.1)',
      background:'linear-gradient(180deg,rgba(13,13,36,0.5) 0%,transparent 100%)',
      backdropFilter:'blur(8px)',
      position:'sticky', top:0, zIndex:8,
    }}>
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between' }}>
        <div>
          <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:4 }}>
            <h1 style={{ fontFamily:'var(--font-display)', fontSize:22, fontWeight:700, color:'var(--text-100)', lineHeight:1.2 }}>{title}</h1>
            {badge}
          </div>
          {subtitle && <p style={{ fontSize:12, color:'var(--text-400)', lineHeight:1.5 }}>{subtitle}</p>}
        </div>
        {children && <div style={{ display:'flex', gap:8, alignItems:'center' }}>{children}</div>}
      </div>
    </div>
  )
}

export function Card({ children, style, glow, className, onClick }) {
  return (
    <div className={`card anim-up${glow?' card-glow':''} ${className||''}`}
      style={{ padding:18, ...style }} onClick={onClick}>
      {children}
    </div>
  )
}

export function StatCard({ label, value, unit='', color='#a5b4fc', sub, trend, icon:Icon, delay=0 }) {
  const trendIcon = trend > 0 ? <TrendingUp size={12} color="#10b981"/>
    : trend < 0 ? <TrendingDown size={12} color="#f43f5e"/> : null
  return (
    <div className="card anim-up" style={{ padding:18, animationDelay:`${delay}ms` }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:10 }}>
        <span style={{ fontSize:11, color:'var(--text-400)', fontWeight:500 }}>{label}</span>
        {Icon && (
          <div style={{ width:28, height:28, borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center',
            background:`${color}18`, border:`1px solid ${color}33` }}>
            <Icon size={13} color={color}/>
          </div>
        )}
      </div>
      <div style={{ fontFamily:'var(--font-display)', fontSize:28, fontWeight:700, color, lineHeight:1.1, marginBottom:4 }}>
        {value ?? '—'}{unit && <span style={{ fontSize:16, marginLeft:3 }}>{unit}</span>}
      </div>
      {(sub || trendIcon) && (
        <div style={{ display:'flex', alignItems:'center', gap:5, fontSize:11, color:'var(--text-400)' }}>
          {trendIcon}
          <span>{sub}</span>
        </div>
      )}
    </div>
  )
}

export function SectionLabel({ children }) {
  return <div className="section-label">{children}</div>
}

export function Btn({ children, onClick, variant='primary', disabled, style, size='md' }) {
  const sizes = { sm:'6px 12px', md:'8px 18px', lg:'10px 24px' }
  return (
    <button className={`btn btn-${variant}`} onClick={onClick} disabled={disabled}
      style={{ padding:sizes[size], ...style }}>
      {children}
    </button>
  )
}

export function Badge({ children, color='indigo' }) {
  return <span className={`badge badge-${color}`}>{children}</span>
}

export function Progress({ value=0, max=100, color, height=4 }) {
  const pct = max > 0 ? Math.min(100, (value/max)*100) : 0
  return (
    <div style={{ height, borderRadius:height/2, background:'rgba(255,255,255,0.06)', overflow:'hidden' }}>
      <div style={{
        height:'100%', borderRadius:height/2,
        width:`${pct}%`, transition:'width 0.5s cubic-bezier(0.4,0,0.2,1)',
        background: color || 'linear-gradient(90deg,#6366f1,#8b5cf6)',
        position:'relative'
      }}>
        {pct > 5 && (
          <div style={{ position:'absolute', right:0, top:0, bottom:0, width:20,
            background:'linear-gradient(90deg,transparent,rgba(255,255,255,0.3))', borderRadius:height/2 }}/>
        )}
      </div>
    </div>
  )
}

export function MetricRow({ label, value, unit='', color='#a5b4fc' }) {
  return (
    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center',
      padding:'7px 0', borderBottom:'1px solid rgba(255,255,255,0.04)' }}>
      <span style={{ fontSize:12, color:'var(--text-400)' }}>{label}</span>
      <span style={{ fontSize:12, fontWeight:600, color, fontFamily:'var(--font-mono)' }}>
        {value ?? '—'}{unit}
      </span>
    </div>
  )
}

export function GlowNumber({ value, color='#10b981', size=32 }) {
  return (
    <span style={{
      fontFamily:'var(--font-display)', fontWeight:800, fontSize:size,
      color, textShadow:`0 0 24px ${color}88`, lineHeight:1.1
    }}>{value}</span>
  )
}

const TIP_STYLE = {
  contentStyle:{ background:'rgba(7,7,26,0.95)', border:'1px solid rgba(99,102,241,0.25)',
    borderRadius:10, fontFamily:'var(--font-mono)', fontSize:11, backdropFilter:'blur(12px)' },
  itemStyle:{ color:'#c7d2fe' },
  labelStyle:{ color:'#818cf8', marginBottom:4 },
  cursor:{ stroke:'rgba(99,102,241,0.3)', strokeWidth:1 },
}
export const TIP = TIP_STYLE
