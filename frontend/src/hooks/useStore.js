import { useState, useEffect, useRef, useCallback } from 'react'

export function useStore() {
  const [metrics,  setMetrics]  = useState([])
  const [simData,  setSimData]  = useState(null)
  const [status,   setStatus]   = useState({
    training_active:false, paused:false,
    episode:0, total_episodes:0, best_reward:null,
    elapsed:0, total_steps:0
  })
  const [connected, setConnected] = useState(false)
  const trainWs = useRef(null)
  const simWs   = useRef(null)

  // Training WebSocket
  const connectTrain = useCallback(() => {
    try {
      trainWs.current = new WebSocket('ws://localhost:8000/ws/training')
      trainWs.current.onopen  = () => setConnected(true)
      trainWs.current.onclose = () => { setConnected(false); setTimeout(connectTrain, 3000) }
      trainWs.current.onmessage = ({ data }) => {
        try {
          const m = JSON.parse(data)
          if (m.type === 'episode_metrics') {
            setMetrics(p => [...p.slice(-599), m])
            setStatus(s => ({
              ...s, training_active:true,
              episode:m.episode, total_episodes:m.total_episodes,
              best_reward:m.best_reward, elapsed:m.elapsed, total_steps:m.total_steps
            }))
          } else if (m.type === 'training_complete') {
            setStatus(s => ({ ...s, training_active:false, best_reward:m.best_reward }))
          } else if (m.type === 'training_started') {
            setMetrics([]); setStatus(s => ({ ...s, training_active:true, episode:0 }))
          } else if (m.type === 'error') {
            console.error('Training error:', m.message)
          }
        } catch {}
      }
    } catch {}
  }, [])

  // Simulation WebSocket
  const connectSim = useCallback(() => {
    try {
      simWs.current = new WebSocket('ws://localhost:8000/ws/simulation')
      simWs.current.onmessage = ({ data }) => {
        try {
          const m = JSON.parse(data)
          if (m.type === 'sim') setSimData(m.data)
        } catch {}
      }
      simWs.current.onclose = () => setTimeout(connectSim, 3000)
    } catch {}
  }, [])

  useEffect(() => {
    connectTrain(); connectSim()
    // Restore existing metrics
    fetch('/api/metrics').then(r=>r.json()).then(d=>{ if(d.history?.length) setMetrics(d.history) }).catch(()=>{})
    fetch('/api/status').then(r=>r.json()).then(d=>setStatus(s=>({...s,...d}))).catch(()=>{})
    return () => { trainWs.current?.close(); simWs.current?.close() }
  }, [connectTrain, connectSim])

  return { metrics, simData, status, connected }
}

// API helpers
export const api = {
  start:  (cfg) => fetch('/api/training/start', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(cfg) }).then(r=>r.json()),
  stop:   ()    => fetch('/api/training/stop',  { method:'POST' }).then(r=>r.json()),
  pause:  ()    => fetch('/api/training/pause', { method:'POST' }).then(r=>r.json()),
  compare:()    => fetch('/api/comparison').then(r=>r.json()),
}
