"""SUMO Traffic Environment — real TraCI wrapper. Falls back gracefully if SUMO not installed."""
import os, sys, numpy as np

if "SUMO_HOME" in os.environ:
    sys.path.append(os.path.join(os.environ["SUMO_HOME"],"tools"))

try:
    import traci
    AVAILABLE = True
except ImportError:
    AVAILABLE = False


class TrafficAgent:
    MIN_GREEN=10; MAX_GREEN=60; YELLOW=3

    def __init__(self, ts_id):
        self.ts_id=ts_id
        self.lanes=list(dict.fromkeys(traci.trafficlight.getControlledLanes(ts_id)))
        logic=traci.trafficlight.getAllProgramLogics(ts_id)[0]
        self.phases=[p for p in logic.phases if "G" in p.state or "g" in p.state]
        self.n_phases=len(self.phases); self.n_lanes=len(self.lanes)
        self.cur_phase=0; self.time_in=0
        self.is_yellow=False; self.ytimer=0; self.next_ph=0
        self.obs_dim=2*self.n_lanes+self.n_phases+1
        self.action_dim=self.n_phases

    def observe(self):
        q=[min(traci.lane.getLastStepHaltingNumber(l)/30.,1.) for l in self.lanes]
        w=[]
        for l in self.lanes:
            vs=traci.lane.getLastStepVehicleIDs(l)
            w.append(min(np.mean([traci.vehicle.getAccumulatedWaitingTime(v) for v in vs])/120.,1.) if vs else 0.)
        ph=np.zeros(self.n_phases)
        if not self.is_yellow: ph[self.cur_phase]=1.
        return np.concatenate([q,w,ph,[min(self.time_in/self.MAX_GREEN,1.)]],dtype=np.float32)

    def reward(self):
        q=sum(traci.lane.getLastStepHaltingNumber(l) for l in self.lanes)
        w=sum(traci.lane.getWaitingTime(l) for l in self.lanes)/60.
        tp=sum(traci.lane.getLastStepVehicleNumber(l) for l in self.lanes)
        return float(-0.4*q-0.4*w+0.2*tp)

    def act(self, action):
        s=int(np.argmax(action))
        if s!=self.cur_phase and not self.is_yellow:
            self.is_yellow=True; self.ytimer=0; self.next_ph=s
            ys=self.phases[self.cur_phase].state.replace("G","y").replace("g","y")
            traci.trafficlight.setRedYellowGreenState(self.ts_id,ys)

    def step(self):
        if self.is_yellow:
            self.ytimer+=1
            if self.ytimer>=self.YELLOW:
                self.is_yellow=False; self.cur_phase=self.next_ph; self.time_in=0
                traci.trafficlight.setPhase(self.ts_id,self.cur_phase*2)
        else: self.time_in+=1


class SumoTrafficEnv:
    def __init__(self, cfg_path, gui=False, max_steps=360):
        if not AVAILABLE: raise ImportError("TraCI not found. Install SUMO and set SUMO_HOME.")
        self.cfg=cfg_path; self.gui=gui; self.max_steps=max_steps
        self.agents={}; self._step=0; self._on=False

    def _start(self):
        traci.start(["sumo-gui" if self.gui else "sumo","-c",self.cfg,
                     "--no-step-log","--no-warnings","--time-to-teleport","-1"])
        self._on=True

    def _init(self):
        self.agents={tid:TrafficAgent(tid) for tid in traci.trafficlight.getIDList()}

    @property
    def n_agents(self): return len(self.agents)
    @property
    def obs_dims(self): return [a.obs_dim for a in self.agents.values()]
    @property
    def action_dims(self): return [a.action_dim for a in self.agents.values()]

    def reset(self):
        if self._on: traci.close()
        self._start(); self._init(); self._step=0
        for _ in range(100): traci.simulationStep()
        return [a.observe() for a in self.agents.values()]

    def step(self, actions):
        for i,ag in enumerate(self.agents.values()): ag.act(actions[i])
        for _ in range(10):
            traci.simulationStep()
            for ag in self.agents.values(): ag.step()
        self._step+=1
        obs=[a.observe() for a in self.agents.values()]
        rews=[a.reward() for a in self.agents.values()]
        done=self._step>=self.max_steps
        n=traci.vehicle.getIDCount()
        tw=sum(traci.vehicle.getWaitingTime(v) for v in traci.vehicle.getIDList())
        info={"avg_waiting_time":tw/max(n,1),"throughput":traci.simulation.getArrivedNumber(),
              "total_halting":sum(1 for v in traci.vehicle.getIDList() if traci.vehicle.getSpeed(v)<0.1)}
        return obs,rews,done,info

    def close(self):
        if self._on: traci.close(); self._on=False
