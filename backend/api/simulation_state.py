"""Live simulation state — rich intersection data for animated frontend."""
import time, math, random


class SimulationState:
    def __init__(self):
        self._t = 0
        self._episode_step = 0
        self._global_reward = -50.0

    def tick(self):
        self._t += 1
        self._episode_step += 1
        t = self._t * 0.12
        # Slowly improve global reward over time (simulates learning)
        self._global_reward = min(15, self._global_reward + random.gauss(0.03, 0.1))

        intersections = []
        configs = [
            (0.0,  1.3, "Main St & 1st Ave",   "North District"),
            (1.7,  1.0, "Main St & 2nd Ave",   "North District"),
            (3.3,  1.5, "Oak Rd & 1st Ave",    "South District"),
            (5.0,  0.8, "Oak Rd & 2nd Ave",    "South District"),
        ]

        for i, (offset, scale, name, district) in enumerate(configs):
            phase     = int((t + offset) / 5) % 4
            phase_names  = ["N-S Green","N-S Yellow","E-W Green","E-W Yellow"]
            phase_colors = ["#10b981","#f59e0b","#10b981","#f59e0b"]
            q_ns = max(0, int(scale*(4 + 3*math.sin(t+offset)) + random.gauss(0,0.5)))
            q_ew = max(0, int(scale*(3 + 3*math.cos(t+offset+1)) + random.gauss(0,0.5)))
            wait = round(abs(12 + 9*math.sin(t*0.8+offset) + random.gauss(0,1)), 1)
            flow = max(0, int(140 + 50*math.cos(t*0.25+offset) + random.gauss(0,6)))
            speed= round(min(13.9, 6 + 5*math.cos(t*0.3+offset+2) + random.gauss(0,0.3)), 1)
            reward = round(self._global_reward + random.gauss(0,2), 2)

            intersections.append({
                "id":           i,
                "name":         name,
                "district":     district,
                "phase":        phase,
                "phase_name":   phase_names[phase],
                "phase_color":  phase_colors[phase],
                "time_in_phase":int((t + offset) % 5 * 10),
                "queue_ns":     q_ns,
                "queue_ew":     q_ew,
                "total_queue":  q_ns + q_ew,
                "wait":         wait,
                "flow":         flow,
                "speed":        speed,
                "reward":       reward,
                "is_learning":  wait > 15,
            })

        g = {
            "total_vehicles": sum(n["queue_ns"]+n["queue_ew"] for n in intersections)*5,
            "avg_waiting":    round(sum(n["wait"] for n in intersections)/4, 1),
            "total_flow":     sum(n["flow"] for n in intersections),
            "avg_speed":      round(sum(n["speed"] for n in intersections)/4, 1),
            "congestion":     min(100, int(sum(n["wait"] for n in intersections)*3)),
            "global_reward":  round(self._global_reward, 2),
            "sim_time":       self._t * 10,
            "episode_step":   self._episode_step % 360,
        }
        return {"timestamp": round(time.time(),3), "intersections": intersections, "global": g}

    def get_agent_detail(self, agent_id: int):
        return {
            "id": agent_id,
            "obs_dim": 17,
            "action_dim": 4,
            "actor_params": "~66k",
            "critic_params": "~132k",
            "network": "FC(256)→LN→ReLU→FC(256)→LN→ReLU→Output",
            "exploration": "Ornstein-Uhlenbeck (θ=0.15, σ=0.2)",
            "target_update": "Polyak averaging τ=0.01",
        }
