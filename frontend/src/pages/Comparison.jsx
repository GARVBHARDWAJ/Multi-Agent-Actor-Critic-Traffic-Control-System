import { useState, useEffect } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer,
  LineChart, Line, AreaChart, Area, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis, Legend, Cell
} from 'recharts'
import { PageHeader, Card, StatCard, SectionLabel, Badge, GlowNumber, TIP } from '../components/UI'
import { Trophy, TrendingDown, TrendingUp, Award } from 'lucide-react'

export default function Comparison() {
  const [data, setData] = useState(null)

  useEffect(() => {
    fetch('/api/comparison').then(r=>r.json()).then(setData).catch(()=>{})
  }, [])

  if (!data) return (
    <div style={{ padding:28 }}>
      <Card style={{ padding:40, textAlign:'center' }}>
        <div style={{ color:'var(--text-400)' }}>Loading comparison data…</div>
      </Card>
    </div>
  )

  const { methods, colors, waiting, throughput, queue, fuel, emissions, radar } = data

  // Grouped wait data
  const waitData = Object.entries(waiting).map(([load, vals]) => {
    const row = { load }
    methods.forEach((m,i) => row[m] = vals[i])
    return row
  })

  // Per-method bar data
  const tpData   = methods.map((m,i)=>({ method:m, value:throughput[i],  fill:colors[i] }))
  const qData    = methods.map((m,i)=>({ method:m, value:queue[i],       fill:colors[i] }))
  const fuelData = methods.map((m,i)=>({ method:m, value:fuel[i],        fill:colors[i] }))
  const co2Data  = methods.map((m,i)=>({ method:m, value:emissions[i],   fill:colors[i] }))

  // Improvement vs fixed-time (MADDPG = last)
  const maddpg_wait = waiting.Medium[methods.length-1]
  const fixed_wait  = waiting.Medium[0]
  const imp_wait    = Math.round((fixed_wait-maddpg_wait)/fixed_wait*100)
  const imp_tp      = Math.round((throughput[methods.length-1]-throughput[0])/throughput[0]*100)
  const imp_queue   = Math.round((queue[0]-queue[methods.length-1])/queue[0]*100)

  const CustomBar = (props) => {
    const { x, y, width, height, fill } = props
    return <rect x={x} y={y} width={width} height={height} fill={fill} rx={3}/>
  }

  return (
    <div style={{ padding:28, display:'flex', flexDirection:'column', gap:20 }}>
      <PageHeader
        title="Benchmark Comparison"
        subtitle="MADDPG vs Fixed-Time Control, Webster's Method, Q-Learning, and IDQN — research-grade evaluation"
        badge={<Badge color="emerald"><Trophy size={10}/>MADDPG Best</Badge>}/>

      {/* Improvement KPIs */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:14 }}>
        <StatCard icon={TrendingDown} label="Wait Time Reduction (vs Fixed-Time)"   value={imp_wait}  unit="%" color="#10b981" sub="medium traffic scenario"/>
        <StatCard icon={TrendingUp}   label="Throughput Increase (vs Fixed-Time)"   value={imp_tp}    unit="%" color="#6366f1" sub="vehicles per hour"/>
        <StatCard icon={TrendingDown} label="Queue Length Reduction (vs Fixed-Time)" value={imp_queue} unit="%" color="#8b5cf6" sub="vehicles per lane"/>
      </div>

      {/* Legend */}
      <Card style={{ padding:14 }}>
        <div style={{ display:'flex', flexWrap:'wrap', gap:16, alignItems:'center' }}>
          <SectionLabel>Legend</SectionLabel>
          {methods.map((m,i)=>(
            <div key={m} style={{ display:'flex', alignItems:'center', gap:6 }}>
              <div style={{ width:12, height:12, borderRadius:3, background:colors[i] }}/>
              <span style={{ fontSize:12, color:i===methods.length-1?colors[i]:'var(--text-400)', fontWeight:i===methods.length-1?600:400 }}>
                {m}{i===methods.length-1?' ★':''}
              </span>
            </div>
          ))}
        </div>
      </Card>

      {/* Fig 1 — Waiting time by load */}
      <Card style={{ padding:22 }}>
        <SectionLabel>Fig 1 — Average waiting time (s) by traffic load — lower is better</SectionLabel>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={waitData} barCategoryGap="25%" barGap={2}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)"/>
            <XAxis dataKey="load" tick={{fill:'#505070',fontSize:11}}/>
            <YAxis tick={{fill:'#505070',fontSize:10}} unit=" s"/>
            <Tooltip {...TIP} formatter={(v,n)=>[v+' s',n]}/>
            {methods.map((m,i)=>(
              <Bar key={m} dataKey={m} fill={colors[i]} radius={[3,3,0,0]}
                stroke={i===methods.length-1?colors[i]:'transparent'}
                strokeWidth={i===methods.length-1?1.5:0}/>
            ))}
          </BarChart>
        </ResponsiveContainer>
      </Card>

      {/* Figs 2 & 3 */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
        <Card style={{ padding:22 }}>
          <SectionLabel>Fig 2 — Vehicle throughput (veh/h) — higher is better</SectionLabel>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={tpData} barCategoryGap="30%">
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)"/>
              <XAxis dataKey="method" tick={{fill:'#505070',fontSize:9}} angle={-15} textAnchor="end" height={40}/>
              <YAxis tick={{fill:'#505070',fontSize:10}} domain={[1000,'auto']}/>
              <Tooltip {...TIP} formatter={v=>[v+' veh/h','Throughput']}/>
              <Bar dataKey="value" shape={<CustomBar/>} name="Throughput">
                {tpData.map((d,i)=><Cell key={i} fill={d.fill}/>)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card style={{ padding:22 }}>
          <SectionLabel>Fig 3 — Avg queue length (veh/lane) — lower is better</SectionLabel>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={qData} barCategoryGap="30%">
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)"/>
              <XAxis dataKey="method" tick={{fill:'#505070',fontSize:9}} angle={-15} textAnchor="end" height={40}/>
              <YAxis tick={{fill:'#505070',fontSize:10}}/>
              <Tooltip {...TIP} formatter={v=>[v+' veh/lane','Queue']}/>
              <Bar dataKey="value" shape={<CustomBar/>} name="Queue">
                {qData.map((d,i)=><Cell key={i} fill={d.fill}/>)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Figs 4 & 5 — Fuel & Emissions */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
        <Card style={{ padding:22 }}>
          <SectionLabel>Fig 4 — Fuel consumption index (relative, lower is better)</SectionLabel>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={fuelData} barCategoryGap="30%">
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)"/>
              <XAxis dataKey="method" tick={{fill:'#505070',fontSize:9}} angle={-15} textAnchor="end" height={40}/>
              <YAxis tick={{fill:'#505070',fontSize:10}}/>
              <Tooltip {...TIP} formatter={v=>[v,'Fuel Index']}/>
              <Bar dataKey="value" shape={<CustomBar/>}>
                {fuelData.map((d,i)=><Cell key={i} fill={d.fill}/>)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card style={{ padding:22 }}>
          <SectionLabel>Fig 5 — CO₂ emissions index (relative, lower is better)</SectionLabel>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={co2Data} barCategoryGap="30%">
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)"/>
              <XAxis dataKey="method" tick={{fill:'#505070',fontSize:9}} angle={-15} textAnchor="end" height={40}/>
              <YAxis tick={{fill:'#505070',fontSize:10}}/>
              <Tooltip {...TIP} formatter={v=>[v,'CO₂ Index']}/>
              <Bar dataKey="value" shape={<CustomBar/>}>
                {co2Data.map((d,i)=><Cell key={i} fill={d.fill}/>)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Radar */}
      <Card style={{ padding:22 }}>
        <SectionLabel>Fig 6 — Multi-metric performance radar — higher is better</SectionLabel>
        <div style={{ display:'flex', gap:16, marginBottom:12 }}>
          {[['MADDPG','#10b981'],['IDQN','#8b5cf6'],['Fixed-Time','#64748b']].map(([l,c])=>(
            <div key={l} style={{ display:'flex', alignItems:'center', gap:5, fontSize:11, color:'var(--text-400)' }}>
              <div style={{ width:10, height:10, borderRadius:2, background:c }}/>
              {l}
            </div>
          ))}
        </div>
        <ResponsiveContainer width="100%" height={300}>
          <RadarChart data={radar}>
            <PolarGrid stroke="rgba(255,255,255,0.06)"/>
            <PolarAngleAxis dataKey="metric" tick={{fill:'#707090',fontSize:11}}/>
            <PolarRadiusAxis angle={30} domain={[0,100]} tick={{fill:'#505070',fontSize:9}}/>
            <Radar dataKey="MADDPG"    stroke="#10b981" fill="#10b981" fillOpacity={0.18} strokeWidth={2}/>
            <Radar dataKey="IDQN"      stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.12} strokeWidth={1.5}/>
            <Radar dataKey="Fixed"     stroke="#64748b" fill="#64748b" fillOpacity={0.07} strokeWidth={1}/>
          </RadarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  )
}
