"""
Multi-Agent Actor-Critic Framework for Traffic Signal Control
CLI Training Script
Usage: python train.py --episodes 500
"""
import argparse, json, time, numpy as np
from pathlib import Path


def parse():
    p = argparse.ArgumentParser(description='MAAC-TSC Training')
    p.add_argument('--config',        default='sumo_configs/intersection.sumocfg')
    p.add_argument('--episodes',      type=int,   default=500)
    p.add_argument('--max-steps',     type=int,   default=360)
    p.add_argument('--lr-actor',      type=float, default=1e-4)
    p.add_argument('--lr-critic',     type=float, default=1e-3)
    p.add_argument('--gamma',         type=float, default=0.95)
    p.add_argument('--tau',           type=float, default=0.01)
    p.add_argument('--batch-size',    type=int,   default=256)
    p.add_argument('--buffer-size',   type=int,   default=100000)
    p.add_argument('--hidden-dim',    type=int,   default=256)
    p.add_argument('--warmup-steps',  type=int,   default=1000)
    p.add_argument('--update-every',  type=int,   default=10)
    p.add_argument('--n-agents',      type=int,   default=4)
    p.add_argument('--gui',           action='store_true')
    p.add_argument('--results-dir',   default='results')
    return p.parse_args()


def main():
    args = parse()
    rd   = Path(args.results_dir)
    ckpt = rd / 'checkpoints'
    rd.mkdir(exist_ok=True); ckpt.mkdir(exist_ok=True)

    print(f"\n{'='*60}")
    print(f"  Multi-Agent Actor-Critic Framework for Traffic Signal Control")
    print(f"  MADDPG + MARL + SUMO Simulation")
    print(f"{'='*60}")
    print(f"  Episodes  : {args.episodes}")
    print(f"  Agents    : {args.n_agents}")
    print(f"  Max steps : {args.max_steps}")
    print(f"  GUI       : {args.gui}")
    print(f"{'='*60}\n")

    # Try real SUMO, fall back to mock
    try:
        from environment.sumo_env import SumoTrafficEnv
        env = SumoTrafficEnv(args.config, args.gui, args.max_steps)
        print("  Using: Real SUMO Environment")
    except Exception as e:
        print(f"  SUMO unavailable ({e})")
        print("  Using: Mock Environment")
        from api.training_manager import MockEnv
        cfg = vars(args); cfg['max_steps'] = args.max_steps; cfg['n_agents'] = args.n_agents
        env = MockEnv(cfg)

    obs = env.reset()

    import torch
    from agents.maddpg_agent import MADDPGAgent, ReplayBuffer
    dev = 'cuda' if torch.cuda.is_available() else 'cpu'
    print(f"  Device    : {dev}\n")

    total_obs = sum(env.obs_dims)
    total_act = sum(env.action_dims)
    agents = [
        MADDPGAgent(i, env.obs_dims[i], env.action_dims[i],
                    total_obs, total_act,
                    args.lr_actor, args.lr_critic,
                    args.gamma, args.tau, dev)
        for i in range(env.n_agents)
    ]
    buf   = ReplayBuffer(args.buffer_size, env.n_agents, env.obs_dims, env.action_dims)
    hist  = []; best = float('-inf'); t0 = time.time(); total_steps = 0

    for ep in range(1, args.episodes + 1):
        obs = env.reset()
        ep_rew = [0.] * env.n_agents
        a_loss, c_loss = [], []
        info = {}

        while True:
            acts = [agents[i].select_action(obs[i]) for i in range(env.n_agents)]
            nobs, rews, done, info = env.step(acts)
            buf.add(obs, acts, rews, nobs, float(done))
            for i in range(env.n_agents):
                ep_rew[i] += rews[i]
            if total_steps >= args.warmup_steps and total_steps % args.update_every == 0:
                for ag in agents:
                    al, cl = ag.update(buf, agents, args.batch_size)
                    if al: a_loss.append(al); c_loss.append(cl)
            obs = nobs; total_steps += 1
            if done: break

        mean_r = float(np.mean(ep_rew))
        if mean_r > best:
            best = mean_r
            for i, ag in enumerate(agents):
                ag.save(ckpt / f'best_agent_{i}.pt')

        row = {
            'episode': ep,
            'mean_reward':      round(mean_r, 3),
            'avg_waiting_time': round(info.get('avg_waiting_time', 0), 2),
            'throughput':       info.get('throughput', 0),
            'actor_loss':       round(float(np.mean(a_loss)) if a_loss else 0, 6),
            'critic_loss':      round(float(np.mean(c_loss)) if c_loss else 0, 6),
            'best_reward':      round(best, 3),
            'elapsed':          round(time.time() - t0, 1),
        }
        hist.append(row)

        print(f"Ep {ep:5d}/{args.episodes} | "
              f"R: {mean_r:8.3f} | "
              f"Wait: {row['avg_waiting_time']:5.1f}s | "
              f"TP: {row['throughput']:5d} | "
              f"Best: {best:7.3f} | "
              f"AL: {row['actor_loss']:.5f} | "
              f"CL: {row['critic_loss']:.5f}")

        if ep % 50 == 0:
            for i, ag in enumerate(agents):
                ag.save(ckpt / f'agent_{i}_ep{ep}.pt')
            with open(rd / 'metrics.json', 'w') as f:
                json.dump(hist, f, indent=2)
            print(f"  → Checkpoint saved (ep {ep})")

    env.close()
    for i, ag in enumerate(agents):
        ag.save(ckpt / f'final_agent_{i}.pt')
    with open(rd / 'metrics.json', 'w') as f:
        json.dump(hist, f, indent=2)

    print(f"\n{'='*60}")
    print(f"  Training complete!")
    print(f"  Best reward  : {best:.3f}")
    print(f"  Total time   : {round(time.time()-t0)}s")
    print(f"  Checkpoints  : {ckpt}/")
    print(f"{'='*60}\n")


if __name__ == '__main__':
    main()
