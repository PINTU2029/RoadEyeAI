from __future__ import annotations

from typing import List

import cv2

from logic import Detection, HelmetViolation


class HelmetDetector:
    def __init__(self, model_path: str, confidence_threshold: float):
        self.model = None
        self.confidence_threshold = float(confidence_threshold)
        try:
            from ultralytics import YOLO

            self.model = YOLO(model_path)
            print(f"[ai-engine] helmet detector loaded: {model_path}")
        except Exception as error:
            print(f"[ai-engine] helmet detector unavailable: {error}")

    def detect(self, frame, detections: List[Detection]) -> List[HelmetViolation]:
        if self.model is None:
            return []

        violations: list[HelmetViolation] = []
        height, width = frame.shape[:2]

        for det in detections:
            if det.label not in {"motorcycle", "bike", "bicycle"}:
                continue
            if not det.bbox:
                continue

            x1, y1, x2, y2 = map(int, det.bbox)
            x1 = max(0, min(x1, width - 1))
            y1 = max(0, min(y1, height - 1))
            x2 = max(0, min(x2, width))
            y2 = max(0, min(y2, height))
            if x2 <= x1 or y2 <= y1:
                continue

            bike_crop = frame[y1:y2, x1:x2]
            if bike_crop.size == 0:
                continue

            results = self.model(bike_crop, verbose=False)
            for res in results:
                if res.boxes is None:
                    continue
                boxes = res.boxes.xyxy.tolist()
                confidences = res.boxes.conf.tolist()
                classes = res.boxes.cls.tolist()
                for box, conf, cls_idx in zip(boxes, confidences, classes):
                    if float(conf) < self.confidence_threshold:
                        continue
                    # Assumption from training: class 1 = no helmet
                    if int(cls_idx) != 1:
                        continue

                    bx1, by1, bx2, by2 = map(float, box)
                    violations.append(
                        HelmetViolation(
                            bbox=[bx1, by1, bx2, by2],
                            confidence=float(conf),
                            bike_bbox=[float(x1), float(y1), float(x2), float(y2)],
                        )
                    )
        return violations
