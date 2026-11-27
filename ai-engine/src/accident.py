from __future__ import annotations

from typing import List

import cv2
import numpy as np

from logic import AccidentDetection, Detection


class AccidentMotionEvaluator:
    def __init__(self, detector, motion_threshold: int, collision_distance: int):
        self.detector = detector
        self.motion_threshold = int(motion_threshold)
        self.collision_distance = int(collision_distance)
        self.previous_gray = None

    def _motion_score(self, frame) -> int:
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        if self.previous_gray is None:
            self.previous_gray = gray
            return 0
        if self.previous_gray.shape != gray.shape:
            self.previous_gray = gray
            return 0
        diff = cv2.absdiff(self.previous_gray, gray)
        _, thresh = cv2.threshold(diff, 25, 255, cv2.THRESH_BINARY)
        score = int(np.sum(thresh))
        self.previous_gray = gray
        return score

    def _collision_detected(self, detections: List[Detection]) -> bool:
        centers = []
        for det in detections:
            if not det.bbox:
                continue
            x1, y1, x2, y2 = map(int, det.bbox)
            centers.append(((x1 + x2) // 2, (y1 + y2) // 2))

        for i in range(len(centers)):
            for j in range(i + 1, len(centers)):
                x1, y1 = centers[i]
                x2, y2 = centers[j]
                distance = np.sqrt((x1 - x2) ** 2 + (y1 - y2) ** 2)
                if distance < self.collision_distance:
                    return True
        return False

    def detect(self, frame, vehicle_detections: List[Detection], static_image: bool) -> List[AccidentDetection]:
        raw_detections = self.detector.detect(frame)
        if static_image:
            return raw_detections

        model_accident = len(raw_detections) > 0
        motion_score = self._motion_score(frame)
        collision_detected = self._collision_detected(vehicle_detections)

        if model_accident and collision_detected and motion_score > self.motion_threshold:
            return raw_detections
        return []
