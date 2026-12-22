# Quantum Repeater Policy Explorer

An interactive game and simulator of a linear quantum repeater chain with noisy memories.
You are the agent that controls the chain: create an end-to-end entangled link above the target
fidelity in as few time steps as you can, and compare your result with a policy trained by
reinforcement learning (PPO).

**Play it here: https://jigyenbhavsar2002.github.io/REPOSITORY_NAME/**

Nothing has to be installed. The simulator runs entirely in the browser.

## How to play

1. **Choose the physical parameters** on the left: number of nodes N, memories per node side M,
   generation probability p_g, swap probability p_s, fidelity of a fresh link f_0, target
   fidelity f_T, coherence time T_coh, the node of the agent, and whether classical
   communication takes time. The list at the top holds the settings studied in the paper.
2. **Read the hint.** The line "... would send: ..." shows the action of the best policy for the
   chosen parameters; the same choices are marked on the chain and in the instruction list.
3. **Send an instruction** each time step:
   - `+` / `−` under a segment orders generation attempts,
   - clicking two links that meet at a node orders a swap,
   - clicking two links between the same nodes orders a distillation,
   - a selected link can be discarded,
   - or press "Step with ..." to let the policy play the step.
4. **Watch what happens.** "True state of the chain" shows the real links; "What the agent
   knows" shows the delayed information the agent acts on.
5. **Deliver.** The episode ends when the agent knows of an end-to-end link with fidelity
   at least f_T. A summary compares your waiting time with the policy's average ("par").

Switch off "Show the hint" to test your own strategy; after every step the page still tells you
whether the policy would have done the same. Times are in units of l/c, where l is the distance
between neighbouring nodes.

## The model

- N nodes in a line, M memories on each side of a node; all links are Werner states.
- Heralded entanglement generation on each segment (success probability p_g, fidelity f_0).
- Entanglement swapping at the middle nodes (success probability p_s).
- 2-to-1 distillation of two links between the same nodes.
- Depolarising memory noise with coherence time T_coh; links below fidelity 0.5 are dropped.
- One agent at node k sends all instructions; with delays switched on, instructions and reports
  travel at the speed of light, so the agent acts on delayed information.

## The policies

- **PPO** (maskable proximal policy optimisation) policies were trained for 17 parameter
  settings. For these the page shows the waiting time measured in 2000 episodes.
- **Hand-written policies** for comparison: SN and FN swap-ASAP, DISTILL-SWAP and DISTILL-SYNC.
- For parameters without a policy trained exactly for them, the page tests all available
  policies on the chosen parameters and uses the best one. This is the best available policy,
  not a proven optimum.

## Files

| File | Content |
|---|---|
| `index.html` | the interface |
| `engine.js` | the simulator, the hand-written policies and the PPO network |
| `presets.js` | the trained settings and their measured waiting times |
| `policies/` | network weights of the trained PPO policies |
| `.nojekyll` | tells GitHub Pages to serve the files as they are |

## How the simulator was checked

`engine.js` is a JavaScript version of the Python environment used for training. Recorded Python
episodes (22,796 time steps, 20 parameter sets, N = 2 to 5, M = 1 to 4) were replayed through it
with the same random numbers: every state, observation and action mask was identical, and the
PPO policies chose the same action on all 17,914 states compared.

## Running it on your own computer

Download the repository and open `index.html` in a browser.

## Reference

This tool accompanies a paper in preparation on optimising entanglement distribution policies
with distillation using reinforcement learning. The reference will be added here on publication.

Contact: Jigyen Bhavsar (GitHub: [jigyenbhavsar2002](https://github.com/jigyenbhavsar2002))
