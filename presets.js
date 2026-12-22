// Settings trained for the paper: numbers of the second cluster run (2000 episodes, best of three PPO seeds).
window.REPEATER_PRESETS = [
 {
  "id": "ref",
  "name": "Reference setting of the paper",
  "short": "the reference",
  "config": {
   "M": 2,
   "N": 4,
   "T_coh": 400.0,
   "delays": true,
   "f0": 0.95,
   "fT": 0.86,
   "k": 1,
   "pg": 0.5,
   "ps": 1.0,
   "f_cut": 0.5
  },
  "ppo": {
   "seed": 2,
   "t": 5.7185,
   "se": 0.0437
  },
  "exact": null,
  "baselines": {
   "SN swap-ASAP": {
    "t": null,
    "ok": 0.0
   },
   "FN swap-ASAP": {
    "t": null,
    "ok": 0.0
   },
   "DISTILL-SWAP": {
    "t": 193.0561,
    "ok": 0.9355
   },
   "DISTILL-SYNC": {
    "t": 47.0075,
    "ok": 1.0
   }
  }
 },
 {
  "id": "fT0p8",
  "name": "Easy target, f_T = 0.80",
  "short": "f_T = 0.80",
  "config": {
   "M": 2,
   "N": 4,
   "T_coh": 400.0,
   "delays": true,
   "f0": 0.95,
   "fT": 0.8,
   "k": 1,
   "pg": 0.5,
   "ps": 1.0,
   "f_cut": 0.5
  },
  "ppo": {
   "seed": 0,
   "t": 4.87,
   "se": 0.0331
  },
  "exact": null,
  "baselines": {
   "SN swap-ASAP": {
    "t": 7.977,
    "ok": 1.0
   },
   "FN swap-ASAP": {
    "t": 7.6035,
    "ok": 1.0
   },
   "DISTILL-SWAP": {
    "t": 10.7805,
    "ok": 1.0
   },
   "DISTILL-SYNC": {
    "t": 7.5785,
    "ok": 1.0
   }
  }
 },
 {
  "id": "fT0p85",
  "name": "Target f_T = 0.85",
  "short": "f_T = 0.85",
  "config": {
   "M": 2,
   "N": 4,
   "T_coh": 400.0,
   "delays": true,
   "f0": 0.95,
   "fT": 0.85,
   "k": 1,
   "pg": 0.5,
   "ps": 1.0,
   "f_cut": 0.5
  },
  "ppo": {
   "seed": 0,
   "t": 4.899,
   "se": 0.0304
  },
  "exact": null,
  "baselines": {
   "SN swap-ASAP": {
    "t": 182.2107,
    "ok": 0.7975
   },
   "FN swap-ASAP": {
    "t": 207.5483,
    "ok": 0.859
   },
   "DISTILL-SWAP": {
    "t": 32.4665,
    "ok": 0.999
   },
   "DISTILL-SYNC": {
    "t": 17.1975,
    "ok": 1.0
   }
  }
 },
 {
  "id": "fT0p87",
  "name": "Harder target, f_T = 0.87",
  "short": "f_T = 0.87",
  "config": {
   "M": 2,
   "N": 4,
   "T_coh": 400.0,
   "delays": true,
   "f0": 0.95,
   "fT": 0.87,
   "k": 1,
   "pg": 0.5,
   "ps": 1.0,
   "f_cut": 0.5
  },
  "ppo": {
   "seed": 2,
   "t": 6.9625,
   "se": 0.0571
  },
  "exact": null,
  "baselines": {
   "SN swap-ASAP": {
    "t": null,
    "ok": 0.0
   },
   "FN swap-ASAP": {
    "t": null,
    "ok": 0.0
   },
   "DISTILL-SWAP": {
    "t": 351.0868,
    "ok": 0.7715
   },
   "DISTILL-SYNC": {
    "t": 653.3673,
    "ok": 0.904
   }
  }
 },
 {
  "id": "fT0p88",
  "name": "Hardest target, f_T = 0.88",
  "short": "f_T = 0.88",
  "config": {
   "M": 2,
   "N": 4,
   "T_coh": 400.0,
   "delays": true,
   "f0": 0.95,
   "fT": 0.88,
   "k": 1,
   "pg": 0.5,
   "ps": 1.0,
   "f_cut": 0.5
  },
  "ppo": {
   "seed": 2,
   "t": 8.773,
   "se": 0.0809
  },
  "exact": null,
  "baselines": {
   "SN swap-ASAP": {
    "t": null,
    "ok": 0.0
   },
   "FN swap-ASAP": {
    "t": null,
    "ok": 0.0
   },
   "DISTILL-SWAP": {
    "t": 524.6921,
    "ok": 0.4515
   },
   "DISTILL-SYNC": {
    "t": null,
    "ok": 0.0
   }
  }
 },
 {
  "id": "ps0p9",
  "name": "Swaps succeed 90% of the time",
  "short": "p_s = 0.9",
  "config": {
   "M": 2,
   "N": 4,
   "T_coh": 400.0,
   "delays": true,
   "f0": 0.95,
   "fT": 0.86,
   "k": 1,
   "pg": 0.5,
   "ps": 0.9,
   "f_cut": 0.5
  },
  "ppo": {
   "seed": 1,
   "t": 9.2255,
   "se": 0.0962
  },
  "exact": null,
  "baselines": {
   "SN swap-ASAP": {
    "t": null,
    "ok": 0.0
   },
   "FN swap-ASAP": {
    "t": null,
    "ok": 0.0
   },
   "DISTILL-SWAP": {
    "t": 271.0542,
    "ok": 0.922
   },
   "DISTILL-SYNC": {
    "t": 66.008,
    "ok": 1.0
   }
  }
 },
 {
  "id": "ps0p75",
  "name": "Swaps succeed 75% of the time",
  "short": "p_s = 0.75",
  "config": {
   "M": 2,
   "N": 4,
   "T_coh": 400.0,
   "delays": true,
   "f0": 0.95,
   "fT": 0.86,
   "k": 1,
   "pg": 0.5,
   "ps": 0.75,
   "f_cut": 0.5
  },
  "ppo": {
   "seed": 2,
   "t": 12.4725,
   "se": 0.1755
  },
  "exact": null,
  "baselines": {
   "SN swap-ASAP": {
    "t": null,
    "ok": 0.0
   },
   "FN swap-ASAP": {
    "t": null,
    "ok": 0.0
   },
   "DISTILL-SWAP": {
    "t": 318.677,
    "ok": 0.915
   },
   "DISTILL-SYNC": {
    "t": 95.272,
    "ok": 1.0
   }
  }
 },
 {
  "id": "ps0p5",
  "name": "Swaps succeed half of the time",
  "short": "p_s = 0.5",
  "config": {
   "M": 2,
   "N": 4,
   "T_coh": 400.0,
   "delays": true,
   "f0": 0.95,
   "fT": 0.86,
   "k": 1,
   "pg": 0.5,
   "ps": 0.5,
   "f_cut": 0.5
  },
  "ppo": {
   "seed": 0,
   "t": 25.3235,
   "se": 0.4542
  },
  "exact": null,
  "baselines": {
   "SN swap-ASAP": {
    "t": null,
    "ok": 0.0
   },
   "FN swap-ASAP": {
    "t": null,
    "ok": 0.0
   },
   "DISTILL-SWAP": {
    "t": 429.9356,
    "ok": 0.877
   },
   "DISTILL-SYNC": {
    "t": 220.582,
    "ok": 1.0
   }
  }
 },
 {
  "id": "T_coh100p0",
  "name": "Short memory, T_coh = 100",
  "short": "T_coh = 100",
  "config": {
   "M": 2,
   "N": 4,
   "T_coh": 100.0,
   "delays": true,
   "f0": 0.95,
   "fT": 0.86,
   "k": 1,
   "pg": 0.5,
   "ps": 1.0,
   "f_cut": 0.5
  },
  "ppo": {
   "seed": 0,
   "t": 31.448,
   "se": 0.6564
  },
  "exact": null,
  "baselines": {
   "SN swap-ASAP": {
    "t": null,
    "ok": 0.0
   },
   "FN swap-ASAP": {
    "t": null,
    "ok": 0.0
   },
   "DISTILL-SWAP": {
    "t": null,
    "ok": 0.0
   },
   "DISTILL-SYNC": {
    "t": null,
    "ok": 0.0
   }
  }
 },
 {
  "id": "T_coh200p0",
  "name": "Memory T_coh = 200",
  "short": "T_coh = 200",
  "config": {
   "M": 2,
   "N": 4,
   "T_coh": 200.0,
   "delays": true,
   "f0": 0.95,
   "fT": 0.86,
   "k": 1,
   "pg": 0.5,
   "ps": 1.0,
   "f_cut": 0.5
  },
  "ppo": {
   "seed": 1,
   "t": 7.945,
   "se": 0.1082
  },
  "exact": null,
  "baselines": {
   "SN swap-ASAP": {
    "t": null,
    "ok": 0.0
   },
   "FN swap-ASAP": {
    "t": null,
    "ok": 0.0
   },
   "DISTILL-SWAP": {
    "t": 690.1086,
    "ok": 0.336
   },
   "DISTILL-SYNC": {
    "t": null,
    "ok": 0.0
   }
  }
 },
 {
  "id": "T_coh1000p0",
  "name": "Long memory, T_coh = 1000",
  "short": "T_coh = 1000",
  "config": {
   "M": 2,
   "N": 4,
   "T_coh": 1000.0,
   "delays": true,
   "f0": 0.95,
   "fT": 0.86,
   "k": 1,
   "pg": 0.5,
   "ps": 1.0,
   "f_cut": 0.5
  },
  "ppo": {
   "seed": 0,
   "t": 5.839,
   "se": 0.0438
  },
  "exact": null,
  "baselines": {
   "SN swap-ASAP": {
    "t": null,
    "ok": 0.0
   },
   "FN swap-ASAP": {
    "t": null,
    "ok": 0.0
   },
   "DISTILL-SWAP": {
    "t": 109.0338,
    "ok": 0.9315
   },
   "DISTILL-SYNC": {
    "t": 19.0065,
    "ok": 1.0
   }
  }
 },
 {
  "id": "M3",
  "name": "Three memories per side",
  "short": "M = 3",
  "config": {
   "M": 3,
   "N": 4,
   "T_coh": 400.0,
   "delays": true,
   "f0": 0.95,
   "fT": 0.86,
   "k": 1,
   "pg": 0.5,
   "ps": 1.0,
   "f_cut": 0.5
  },
  "ppo": {
   "seed": 1,
   "t": 5.256,
   "se": 0.035
  },
  "exact": null,
  "baselines": {
   "SN swap-ASAP": {
    "t": null,
    "ok": 0.0
   },
   "FN swap-ASAP": {
    "t": null,
    "ok": 0.0
   },
   "DISTILL-SWAP": {
    "t": 21.2115,
    "ok": 1.0
   },
   "DISTILL-SYNC": {
    "t": 20.0095,
    "ok": 1.0
   }
  }
 },
 {
  "id": "N3",
  "name": "Three nodes",
  "short": "N = 3",
  "config": {
   "M": 2,
   "N": 3,
   "T_coh": 400.0,
   "delays": true,
   "f0": 0.95,
   "fT": 0.86,
   "k": 1,
   "pg": 0.5,
   "ps": 1.0,
   "f_cut": 0.5
  },
  "ppo": {
   "seed": 1,
   "t": 3.588,
   "se": 0.0181
  },
  "exact": null,
  "baselines": {
   "SN swap-ASAP": {
    "t": 4.173,
    "ok": 1.0
   },
   "FN swap-ASAP": {
    "t": 4.173,
    "ok": 1.0
   },
   "DISTILL-SWAP": {
    "t": 6.478,
    "ok": 1.0
   },
   "DISTILL-SYNC": {
    "t": 4.1755,
    "ok": 1.0
   }
  }
 },
 {
  "id": "k0",
  "name": "Agent at the end node",
  "short": "agent at node 0",
  "config": {
   "M": 2,
   "N": 4,
   "T_coh": 400.0,
   "delays": true,
   "f0": 0.95,
   "fT": 0.86,
   "k": 0,
   "pg": 0.5,
   "ps": 1.0,
   "f_cut": 0.5
  },
  "ppo": {
   "seed": 1,
   "t": 7.4535,
   "se": 0.0611
  },
  "exact": null,
  "baselines": {
   "SN swap-ASAP": {
    "t": null,
    "ok": 0.0
   },
   "FN swap-ASAP": {
    "t": null,
    "ok": 0.0
   },
   "DISTILL-SWAP": {
    "t": 406.5743,
    "ok": 0.7635
   },
   "DISTILL-SYNC": {
    "t": null,
    "ok": 0.0
   }
  }
 },
 {
  "id": "delaysFalse",
  "name": "No communication delays",
  "short": "no delays",
  "config": {
   "M": 2,
   "N": 4,
   "T_coh": 400.0,
   "delays": false,
   "f0": 0.95,
   "fT": 0.86,
   "k": 1,
   "pg": 0.5,
   "ps": 1.0,
   "f_cut": 0.5
  },
  "ppo": {
   "seed": 1,
   "t": 3.885,
   "se": 0.0257
  },
  "exact": null,
  "baselines": {
   "SN swap-ASAP": {
    "t": null,
    "ok": 0.0
   },
   "FN swap-ASAP": {
    "t": null,
    "ok": 0.0
   },
   "DISTILL-SWAP": {
    "t": 69.9302,
    "ok": 0.995
   },
   "DISTILL-SYNC": {
    "t": 4.242,
    "ok": 1.0
   }
  }
 },
 {
  "id": "validA",
  "name": "Two-hop check A (exact optimum known)",
  "short": "two-hop check A",
  "config": {
   "M": 2,
   "N": 3,
   "T_coh": 100.0,
   "delays": false,
   "f0": 0.93,
   "fT": 0.86,
   "f_cut": 0.65,
   "k": 1,
   "pg": 0.5,
   "ps": 1.0
  },
  "ppo": {
   "seed": 1,
   "t": 4.5035,
   "se": 0.0419
  },
  "exact": 4.26,
  "baselines": {
   "SN swap-ASAP": {
    "t": null,
    "ok": 0.0
   },
   "FN swap-ASAP": {
    "t": null,
    "ok": 0.0
   },
   "DISTILL-SWAP": {
    "t": 6.065,
    "ok": 1.0
   },
   "DISTILL-SYNC": {
    "t": 6.365,
    "ok": 1.0
   }
  }
 },
 {
  "id": "validB",
  "name": "Two-hop check B (exact optimum known)",
  "short": "two-hop check B",
  "config": {
   "M": 2,
   "N": 3,
   "T_coh": 50.0,
   "delays": false,
   "f0": 0.94,
   "fT": 0.86,
   "f_cut": 0.65,
   "k": 1,
   "pg": 0.5,
   "ps": 0.5
  },
  "ppo": {
   "seed": 1,
   "t": 5.511,
   "se": 0.0981
  },
  "exact": 4.87,
  "baselines": {
   "SN swap-ASAP": {
    "t": 17.9755,
    "ok": 1.0
   },
   "FN swap-ASAP": {
    "t": 17.9755,
    "ok": 1.0
   },
   "DISTILL-SWAP": {
    "t": 15.2095,
    "ok": 1.0
   },
   "DISTILL-SYNC": {
    "t": 17.8895,
    "ok": 1.0
   }
  }
 }
];
