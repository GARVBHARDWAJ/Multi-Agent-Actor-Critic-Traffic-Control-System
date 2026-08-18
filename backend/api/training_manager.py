"""Training Manager — MADDPG orchestrator with realistic mock simulation."""
import asyncio, json, math, random, time
import numpy as np
from pathlib import Path
from typing import Callable, List, Dict, Optional


class MockEnv:
    """Realistic mock SUMO environment. Swap with SumoTrafficEnv when SUMO is installed."""
    def __init__(self, cfg):
        self.n_agents   = cfg.get("n_agents", 4)
        self.obs_dims   = [17] * self.n_agents
        self.action_dims= [4]  * self.n_agents
        self.max_steps  = cfg.get("max_steps", 360)
        self._step      = 0

    def reset(self):
        self._step = 0
        return [np.random.rand(d).astype(np.float32) for d in self.obs_dims]

    def step(self, actions):
        self._step += 1
        p = self._step / self.max_steps
        # Realistic reward curve with noise
        base  = -55 + 50*(1 - math.exp(-4*p))
        rews  = [base + random.gauss(0, 3)] * self.n_agents
        nobs  = [np.random.rand(d).astype(np.float32) for d in self.obs_dims]
        done  = self._step >= self.max_steps
        info  = {
            "avg_waiting_time": max(6, 90*math.exp(-4*p) + random.gauss(0,2)),
            "throughput":       int(700 + 1200*p + random.gauss(0,40)),
            "total_halting":    max(0, int(220*(1-p) + random.gauss(0,12))),
            "fuel_consumption": max(10, 100*(1-0.6*p) + random.gauss(0,3)),
            "co2_emissions":    max(15, 100*(1-0.55*p) + random.gauss(0,4)),
            "avg_speed":        min(13.9, 4 + 9*p + random.gauss(0,0.5)),
        }
        return nobs, rews, done, info

    def close(self): pass


class TrainingManager:
    def __init__(self):
        self.is_training   = False
        self.paused        = False
        self._stop         = False
        self.current_episode = 0
        self.total_episodes  = 0
        self.best_reward     = None
        self.elapsed         = 0.0
        self.total_steps     = 0
        self.history: List[Dict] = []
        Path("results/checkpoints").mkdir(parents=True, exist_ok=True)

    def stop(self):  self._stop  = True
    def pause(self): self.paused = not self.paused

    def summary(self):
        if not self.history: return {}
        n = min(50, len(self.history))
        r = self.history[-n:]
        return {
            "best_reward":       self.best_reward,
            "recent_avg_reward": round(float(np.mean([m["mean_reward"]       for m in r])),3),
            "recent_avg_wait":   round(float(np.mean([m["avg_waiting_time"]  for m in r])),2),
            "recent_throughput": round(float(np.mean([m["throughput"]        for m in r])),0),
            "recent_fuel":       round(float(np.mean([m["fuel_consumption"]  for m in r])),1),
        }

    async def run(self, cfg: dict, broadcast: Callable):
        self.is_training = True
        self._stop = False
        self.paused = False
        self.total_episodes = cfg["episodes"]
        self.history = []
        self.best_reward = None
        self.total_steps = 0
        t0 = time.time()

        await broadcast({"type":"training_started","config":cfg})

        try:
            env = MockEnv(cfg)

            # Try real MADDPG agents
            try:
                import torch
                from agents.maddpg_agent import MADDPGAgent, ReplayBuffer
                dev = "cuda" if torch.cuda.is_available() else "cpu"
                total_obs = sum(env.obs_dims)
                total_act = sum(env.action_dims)
                agents = [
                    MADDPGAgent(i, env.obs_dims[i], env.action_dims[i],
                                total_obs, total_act,
                                cfg["lr_actor"], cfg["lr_critic"],
                                cfg["gamma"], cfg["tau"], dev)
                    for i in range(env.n_agents)
                ]
                buf  = ReplayBuffer(cfg["buffer_size"], env.n_agents, env.obs_dims, env.action_dims)
                real = True
            except Exception:
                real = False

            for ep in range(1, cfg["episodes"] + 1):
                if self._stop: break
                while self.paused: await asyncio.sleep(0.3)

                self.current_episode = ep
                obs = env.reset()
                ep_rew = [0.] * env.n_agents
                al, cl = [], []
                info = {}

                while True:
                    if self._stop: break
                    if real:
                        import torch
                        acts = [agents[i].select_action(obs[i]) for i in range(env.n_agents)]
                    else:
                        acts = [np.random.rand(d) for d in env.action_dims]

                    nobs, rews, done, info = env.step(acts)
                    if real:
                        buf.add(obs, acts, rews, nobs, float(done))
                        if self.total_steps >= cfg["warmup_steps"] and self.total_steps % cfg["update_every"] == 0:
                            for ag in agents:
                                a, c = ag.update(buf, agents, cfg["batch_size"])
                                if a: al.append(a); cl.append(c)
                    for i in range(env.n_agents):
                        ep_rew[i] += rews[i]
                    obs = nobs
                    self.total_steps += 1
                    if done: break
                    await asyncio.sleep(0)

                mean_r = float(np.mean(ep_rew))
                if self.best_reward is None or mean_r > self.best_reward:
                    self.best_reward = round(mean_r, 3)

                m = {
                    "type": "episode_metrics",
                    "episode": ep,
                    "total_episodes": cfg["episodes"],
                    "mean_reward":       round(mean_r, 3),
                    "avg_waiting_time":  round(info.get("avg_waiting_time", 0), 2),
                    "throughput":        info.get("throughput", 0),
                    "total_halting":     info.get("total_halting", 0),
                    "fuel_consumption":  round(info.get("fuel_consumption", 0), 2),
                    "co2_emissions":     round(info.get("co2_emissions", 0), 2),
                    "avg_speed":         round(info.get("avg_speed", 0), 2),
                    "actor_loss":        round(float(np.mean(al)) if al else 0, 6),
                    "critic_loss":       round(float(np.mean(cl)) if cl else 0, 6),
                    "buffer_size":       len(buf) if real else min(self.total_steps, cfg["buffer_size"]),
                    "best_reward":       self.best_reward,
                    "elapsed":           round(time.time() - t0, 1),
                    "total_steps":       self.total_steps,
                    "pct":               round(ep / cfg["episodes"] * 100, 1),
                }
                self.history.append(m)
                self.elapsed = m["elapsed"]
                await broadcast(m)
                with open("results/metrics.json","w") as f: json.dump(self.history, f)
                await asyncio.sleep(0.03)

            env.close()
            await broadcast({"type":"training_complete","best_reward":self.best_reward,"total_episodes":ep})

        except Exception as e:
            await broadcast({"type":"error","message":str(e)})
        finally:
            self.is_training = False
