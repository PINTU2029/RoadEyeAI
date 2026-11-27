from __future__ import annotations

import time
from typing import Dict, List

import numpy as np


class RlSignalController:
    def __init__(
        self,
        model_path: str,
        green_times: List[int],
        interval_seconds: int,
        lane_width: int,
    ):
        self.model = None
        self.green_times = [int(t) for t in green_times] if green_times else [15, 25, 30, 35]
        self.interval_seconds = max(1, int(interval_seconds))
        self.lane_width = max(1, int(lane_width))
        self.current_green_seconds = self.green_times[0]
        self.last_update = time.time()
        self.history = {"bike": [], "car": [], "bus": [], "truck": []}

        try:
            from stable_baselines3 import DQN

            self.model = DQN.load(model_path)
            print(f"[ai-engine] RL signal controller loaded: {model_path}")
        except Exception as error:
            print(f"[ai-engine] RL signal controller unavailable: {error}")

    def _append_history(self, counts: Dict[str, int]):
        for key in self.history.keys():
            self.history[key].append(int(counts.get(key, 0)))
            if len(self.history[key]) > 30:
                self.history[key].pop(0)

    def _get_state(self, emergency_present: bool) -> np.ndarray:
        avg_bikes = int(np.mean(self.history["bike"])) if self.history["bike"] else 0
        avg_cars = int(np.mean(self.history["car"])) if self.history["car"] else 0
        avg_buses = int(np.mean(self.history["bus"])) if self.history["bus"] else 0
        avg_trucks = int(np.mean(self.history["truck"])) if self.history["truck"] else 0

        queue_length = avg_bikes + avg_cars + avg_buses + avg_trucks
        ambulance_present = 1 if emergency_present else 0

        return np.array(
            [
                avg_bikes,
                avg_cars,
                avg_buses,
                avg_trucks,
                queue_length,
                ambulance_present,
                self.lane_width,
            ],
            dtype=np.float32,
        )

    def step(self, counts: Dict[str, int], emergency_present: bool) -> dict:
        self._append_history(counts)
        now = time.time()
        if now - self.last_update < self.interval_seconds:
            return {
                "greenSeconds": self.current_green_seconds,
                "redSeconds": max(10, int(self.current_green_seconds * 0.5)),
                "reason": "RL steady-state",
                "emergencyOverride": bool(emergency_present),
                "source": "rl",
            }

        self.last_update = now

        if self.model is None:
            return {
                "greenSeconds": self.current_green_seconds,
                "redSeconds": max(10, int(self.current_green_seconds * 0.5)),
                "reason": "RL model unavailable",
                "emergencyOverride": bool(emergency_present),
                "source": "fallback",
            }

        state = self._get_state(emergency_present)
        try:
            action, _ = self.model.predict(state)
            idx = int(action)
            if idx < 0 or idx >= len(self.green_times):
                idx = 0
            self.current_green_seconds = int(self.green_times[idx])
            return {
                "greenSeconds": self.current_green_seconds,
                "redSeconds": max(10, int(self.current_green_seconds * 0.5)),
                "reason": "RL adaptive decision",
                "emergencyOverride": bool(emergency_present),
                "source": "rl",
            }
        except Exception as error:
            return {
                "greenSeconds": self.current_green_seconds,
                "redSeconds": max(10, int(self.current_green_seconds * 0.5)),
                "reason": f"RL error: {error}",
                "emergencyOverride": bool(emergency_present),
                "source": "fallback",
            }
