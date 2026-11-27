from __future__ import annotations

from typing import List, Tuple

import cv2
import numpy as np

from logic import SignalDetection


def detect_signal_color(signal_crop) -> str:
    hsv = cv2.cvtColor(signal_crop, cv2.COLOR_BGR2HSV)

    lower_red = np.array([0, 100, 100])
    upper_red = np.array([10, 255, 255])
    red_mask = cv2.inRange(hsv, lower_red, upper_red)

    lower_green = np.array([40, 50, 50])
    upper_green = np.array([90, 255, 255])
    green_mask = cv2.inRange(hsv, lower_green, upper_green)

    red_pixels = int(np.sum(red_mask > 0))
    green_pixels = int(np.sum(green_mask > 0))

    if red_pixels > green_pixels:
        return "RED"
    if green_pixels > red_pixels:
        return "GREEN"
    return "UNKNOWN"


class SignalDetector:
    def __init__(self, model_path: str, confidence_threshold: float, line_offset: int):
        self.model = None
        self.confidence_threshold = float(confidence_threshold)
        self.line_offset = int(line_offset)
        self.last_state = "UNKNOWN"
        try:
            from ultralytics import YOLO

            self.model = YOLO(model_path)
            print(f"[ai-engine] signal detector loaded: {model_path}")
        except Exception as error:
            print(f"[ai-engine] signal detector unavailable: {error}")

    def detect(self, frame) -> Tuple[List[SignalDetection], str, int | None]:
        if self.model is None:
            return [], "UNKNOWN", None

        height, width = frame.shape[:2]
        results = self.model(frame, verbose=False)
        detections: list[SignalDetection] = []

        for res in results:
            if res.boxes is None:
                continue
            boxes = res.boxes.xyxy.tolist()
            confidences = res.boxes.conf.tolist()
            for box, conf in zip(boxes, confidences):
                if float(conf) < self.confidence_threshold:
                    continue

                x1, y1, x2, y2 = map(int, box)
                x1 = max(0, min(x1, width - 1))
                y1 = max(0, min(y1, height - 1))
                x2 = max(0, min(x2, width))
                y2 = max(0, min(y2, height))
                if x2 <= x1 or y2 <= y1:
                    continue

                crop = frame[y1:y2, x1:x2]
                if crop.size == 0:
                    continue

                state = detect_signal_color(crop)
                detections.append(
                    SignalDetection(
                        bbox=[float(x1), float(y1), float(x2), float(y2)],
                        confidence=float(conf),
                        state=state,
                    )
                )

        if not detections:
            return [], self.last_state if self.last_state != "UNKNOWN" else "UNKNOWN", None

        best = max(detections, key=lambda d: d.confidence)
        self.last_state = best.state or self.last_state
        return detections, best.state, int(best.bbox[3])


def draw_signal_detections(frame, detections: List[SignalDetection]):
    if not detections:
        return

    height, width = frame.shape[:2]
    base_scale = width / 640.0
    thickness = max(1, int(2 * base_scale))

    for det in detections:
        x1, y1, x2, y2 = map(int, det.bbox)
        color = (255, 0, 0)
        cv2.rectangle(frame, (x1, y1), (x2, y2), color, thickness)
        label = det.state or "UNKNOWN"
        cv2.putText(
            frame,
            label,
            (x1, max(0, y1 - int(10 * base_scale))),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.5 * base_scale,
            color,
            thickness,
        )
