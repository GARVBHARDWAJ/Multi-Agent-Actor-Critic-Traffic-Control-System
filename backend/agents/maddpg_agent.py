"""MADDPG — Actor, Critic, ReplayBuffer, OUNoise"""
import torch, torch.nn as nn, torch.optim as optim
import numpy as np
from typing import List


class Actor(nn.Module):
    def __init__(self, obs_dim, act_dim, hidden=256):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(obs_dim, hidden), nn.LayerNorm(hidden), nn.ReLU(),
            nn.Linear(hidden, hidden),  nn.LayerNorm(hidden), nn.ReLU(),
            nn.Linear(hidden, act_dim), nn.Sigmoid()
        )
        for m in self.net:
            if isinstance(m, nn.Linear):
                nn.init.orthogonal_(m.weight, 0.01)
                nn.init.zeros_(m.bias)

    def forward(self, x): return self.net(x)


class Critic(nn.Module):
    def __init__(self, total_obs, total_act, hidden=256):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(total_obs+total_act, hidden), nn.LayerNorm(hidden), nn.ReLU(),
            nn.Linear(hidden, hidden), nn.LayerNorm(hidden), nn.ReLU(),
            nn.Linear(hidden, 1)
        )

    def forward(self, obs, act): return self.net(torch.cat([obs,act],-1))


class ReplayBuffer:
    def __init__(self, cap, n, obs_dims, act_dims):
        self.cap=cap; self.n=n; self.ptr=0; self.size=0
        self.obs  = [np.zeros((cap,d),np.float32) for d in obs_dims]
        self.nobs = [np.zeros((cap,d),np.float32) for d in obs_dims]
        self.acts = [np.zeros((cap,d),np.float32) for d in act_dims]
        self.rews = np.zeros((cap,n),np.float32)
        self.done = np.zeros((cap,1),np.float32)

    def add(self, obs, acts, rews, nobs, done):
        for i in range(self.n):
            self.obs[i][self.ptr]=obs[i]; self.nobs[i][self.ptr]=nobs[i]
            self.acts[i][self.ptr]=acts[i]; self.rews[self.ptr,i]=rews[i]
        self.done[self.ptr]=done
        self.ptr=(self.ptr+1)%self.cap; self.size=min(self.size+1,self.cap)

    def sample(self, batch):
        idx=np.random.randint(0,self.size,batch)
        return ([torch.FloatTensor(self.obs[i][idx]) for i in range(self.n)],
                [torch.FloatTensor(self.acts[i][idx]) for i in range(self.n)],
                torch.FloatTensor(self.rews[idx]),
                [torch.FloatTensor(self.nobs[i][idx]) for i in range(self.n)],
                torch.FloatTensor(self.done[idx]))

    def __len__(self): return self.size


class OUNoise:
    def __init__(self, size, mu=0., theta=0.15, sigma=0.2):
        self.mu=mu*np.ones(size); self.theta=theta; self.sigma=sigma
        self.state=self.mu.copy()
    def reset(self): self.state=self.mu.copy()
    def sample(self):
        self.state+=self.theta*(self.mu-self.state)+self.sigma*np.random.randn(len(self.state))
        return self.state


class MADDPGAgent:
    def __init__(self, aid, obs_dim, act_dim, total_obs, total_act,
                 lr_a=1e-4, lr_c=1e-3, gamma=0.95, tau=0.01, device="cpu"):
        self.id=aid; self.gamma=gamma; self.tau=tau
        self.dev=torch.device(device)
        self.actor  =Actor(obs_dim,act_dim).to(self.dev)
        self.actor_t=Actor(obs_dim,act_dim).to(self.dev)
        self.actor_t.load_state_dict(self.actor.state_dict())
        self.critic  =Critic(total_obs,total_act).to(self.dev)
        self.critic_t=Critic(total_obs,total_act).to(self.dev)
        self.critic_t.load_state_dict(self.critic.state_dict())
        self.opt_a=optim.Adam(self.actor.parameters(),lr=lr_a)
        self.opt_c=optim.Adam(self.critic.parameters(),lr=lr_c)
        self.noise=OUNoise(act_dim)

    def select_action(self, obs, explore=True):
        t=torch.FloatTensor(obs).unsqueeze(0).to(self.dev)
        with torch.no_grad(): a=self.actor(t).cpu().numpy().flatten()
        return np.clip(a+(self.noise.sample() if explore else 0), 0, 1)

    def update(self, buf, agents, batch=256):
        if len(buf)<batch: return 0.,0.
        obs,acts,rews,nobs,done=buf.sample(batch)
        obs=[o.to(self.dev) for o in obs]; acts=[a.to(self.dev) for a in acts]
        nobs=[n.to(self.dev) for n in nobs]; rews=rews.to(self.dev); done=done.to(self.dev)
        with torch.no_grad():
            ta=[ag.actor_t(nobs[i]) for i,ag in enumerate(agents)]
            tQ=self.critic_t(torch.cat(nobs,-1),torch.cat(ta,-1))
            yQ=rews[:,self.id:self.id+1]+self.gamma*(1-done)*tQ
        cQ=self.critic(torch.cat(obs,-1),torch.cat(acts,-1))
        cl=nn.MSELoss()(cQ,yQ)
        self.opt_c.zero_grad(); cl.backward()
        nn.utils.clip_grad_norm_(self.critic.parameters(),0.5); self.opt_c.step()
        ca=list(acts); ca[self.id]=self.actor(obs[self.id])
        al=-self.critic(torch.cat(obs,-1),torch.cat(ca,-1)).mean()
        self.opt_a.zero_grad(); al.backward()
        nn.utils.clip_grad_norm_(self.actor.parameters(),0.5); self.opt_a.step()
        for src,tgt in [(self.actor,self.actor_t),(self.critic,self.critic_t)]:
            for tp,sp in zip(tgt.parameters(),src.parameters()):
                tp.data.copy_(self.tau*sp.data+(1-self.tau)*tp.data)
        return al.item(), cl.item()

    def save(self, path):
        torch.save({"actor":self.actor.state_dict(),"critic":self.critic.state_dict()}, path)
    def load(self, path):
        c=torch.load(path,map_location=self.dev)
        self.actor.load_state_dict(c["actor"]); self.critic.load_state_dict(c["critic"])
