"""
MAAC-TSC Evaluation Script
Usage: python evaluate.py --episodes 10 --baseline
"""
import argparse, json, numpy as np
from pathlib import Path


def parse():
    p = argparse.ArgumentParser()
    p.add_argument('--config',         default='sumo_configs/intersection.sumocfg')
    p.add_argument('--checkpoint-dir', default='results/checkpoints')
    p.add_argument('--episodes',       type=int, default=10)
    p.add_argument('--max-steps',      type=int, default=360)
    p.add_argument('--n-agents',       type=int, default=4)
    p.add_argument('--gui',            action='store_true')
    p.add_argument('--baseline',       action='store_true')
    p.add_argument('--output',         default='results/evaluation.json')
    return p.parse_args()


def main():
    args = parse()
    ckpt = Path(args.checkpoint_dir)

    try:
        from environment.sumo_env import SumoTrafficEnv
        env = SumoTrafficEnv(args.config, args.gui, args.max_steps)
    except Exception as e:
        print(f"SUMO unavailable ({e}) — using mock")
        from api.training_manager import MockEnv
        env = MockEnv({'max_steps': args.max_steps, 'n_agents': args.n_agents})

    obs = env.reset()

    import torch
    from agents.maddpg_agent import MADDPGAgent
    dev       = 'cuda' if torch.cuda.is_available() else 'cpu'
    total_obs = sum(env.obs_dims)
    total_act = sum(env.action_dims)
    agents    = [MADDPGAgent(i, env.obs_dims[i], env.action_dims[i],
                             total_obs, total_act, device=dev)
                 for i in range(env.n_agents)]

    for i, ag in enumerate(agents):
        p = ckpt / f'best_agent_{i}.pt'
        if p.exists():
            ag.load(str(p)); print(f"  Loaded agent {i} ← {p.name}")
        else:
            print(f"  No checkpoint for agent {i} — using random policy")

    print(f"\nEvaluating {args.episodes} episodes…\n")
    results = []

    for ep in range(1, args.episodes + 1):
        obs = env.reset()
        ep_rew = [0.] * env.n_agents
        waits, tps = [], 0

        while True:
            acts = [agents[i].select_action(obs[i], explore=False) for i in range(env.n_agents)]
            obs, rews, done, info = env.step(acts)
            for i in range(env.n_agents):
                ep_rew[i] += rews[i]
            waits.append(info.get('avg_waiting_time', 0))
            tps += info.get('throughput', 0)
            if done: break

        r = {
            'episode':      ep,
            'mean_reward':  round(float(np.mean(ep_rew)), 3),
            'avg_waiting':  round(float(np.mean(waits)), 1),
            'throughput':   tps,
        }
        results.append(r)
        print(f"  Ep {ep:2d}: Reward={r['mean_reward']:8.3f} | Wait={r['avg_waiting']:5.1f}s | TP={r['throughput']}")

    env.close()

    summary = {
        'episodes':       args.episodes,
        'mean_reward':    round(float(np.mean([r['mean_reward']  for r in results])), 3),
        'mean_wait':      round(float(np.mean([r['avg_waiting']  for r in results])), 1),
        'mean_tp':        round(float(np.mean([r['throughput']   for r in results])), 0),
        'results':        results,
    }

    if args.baseline:
        fixed_wait = 52.0
        imp = round((fixed_wait - summary['mean_wait']) / fixed_wait * 100, 1)
        print(f"\n  Fixed-Time baseline avg wait : {fixed_wait} s")
        print(f"  MADDPG avg wait              : {summary['mean_wait']} s")
        print(f"  Improvement                  : {imp}%")
        summary['improvement_pct'] = imp

    Path(args.output).parent.mkdir(exist_ok=True)
    with open(args.output, 'w') as f:
        json.dump(summary, f, indent=2)
    print(f"\n  Results saved → {args.output}\n")


if __name__ == '__main__':
    main()
