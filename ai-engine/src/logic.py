from __future__ import annotations

from collections import Counter
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Dict, List


@dataclass
class Detection:
    label: str
    confidence: float
    cx: int
    cy: int
    bbox: list[float] | None = None
    track_id: int | None = None
    violation: bool = False


@dataclass
class PlateReading:
    text: str
    confidence: float
    bbox: list[float]


@dataclass
class AccidentDetection:
    label: str
    confidence: float
    bbox: list[float]


@dataclass
class HelmetViolation:
    bbox: list[float]
    confidence: float
    bike_bbox: list[float]


@dataclass
class SignalDetection:
    bbox: list[float]
    confidence: float
    state: str


def classify_density(total_vehicles: int, low_threshold: int, high_threshold: int) -> dict:
    if total_vehicles >= high_threshold:
        return {"level": "HIGH", "score": total_vehicles}
    if total_vehicles >= low_threshold:
        return {"level": "MEDIUM", "score": total_vehicles}
    return {"level": "LOW", "score": total_vehicles}


def check_violations(detections: List[Detection], line_y: int, counted_ids: set[int]) -> int:
    new_violations = 0
    for d in detections:
        if d.track_id is not None and d.bbox:
            _, _, _, y2 = d.bbox
            if y2 > line_y:
                if d.track_id not in counted_ids:
                    counted_ids.add(d.track_id)
                    d.violation = True
                    new_violations += 1
    return new_violations


def by_lane_counts(detections: List[Detection], frame_width: int) -> Dict[str, int]:
    if frame_width <= 0:
        return {"lane_1": 0, "lane_2": 0, "lane_3": 0}

    lane_size = max(frame_width // 3, 1)
    lanes = Counter()
    for d in detections:
        lane_idx = min(d.cx // lane_size, 2)
        lanes[f"lane_{lane_idx + 1}"] += 1

    return {
        "lane_1": lanes.get("lane_1", 0),
        "lane_2": lanes.get("lane_2", 0),
        "lane_3": lanes.get("lane_3", 0),
    }


def estimate_accident_risk(history_positions: List[List[Detection]]) -> bool:
    if len(history_positions) < 8:
        return False

    last = history_positions[-1]
    prev = history_positions[-4]
    if not last or not prev:
        return False

    sudden_stop_count = 0
    prev_map = {(d.label, idx): d for idx, d in enumerate(prev)}
    for idx, d in enumerate(last):
        prev_match = prev_map.get((d.label, idx))
        if not prev_match:
            continue
        movement = abs(d.cx - prev_match.cx) + abs(d.cy - prev_match.cy)
        if movement < 4:
            sudden_stop_count += 1

    return sudden_stop_count >= 3


def to_payload(
    source: dict,
    detections: List[Detection],
    plate_readings: List[PlateReading],
    helmet_violations: List[HelmetViolation],
    signal_detections: List[SignalDetection],
    signal_state: str | None,
    signal_line_y: int | None,
    signal_decision: dict | None,
    frame_width: int,
    density: dict,
    emergency_detected: bool,
    accident_risk: bool,
    accident_detections: List[AccidentDetection],
    total_violations: int,
    fps: float,
    base64_frame: str | None = None,
    prediction: float | None = None,
) -> dict:
    by_class_counter = Counter([d.label for d in detections])
    alerts = []

    if emergency_detected:
        alerts.append(
            {
                "type": "EMERGENCY",
                "severity": "high",
                "message": "Emergency vehicle detected, applying priority signal",
            }
        )

    if accident_risk:
        alerts.append(
            {
                "type": "ACCIDENT_RISK",
                "severity": "high",
                "message": "Potential sudden-stop cluster detected",
            }
        )

    if accident_detections:
        alerts.append(
            {
                "type": "ACCIDENT",
                "severity": "high",
                "message": f"Accident detected ({len(accident_detections)})",
            }
        )

    if helmet_violations:
        alerts.append(
            {
                "type": "HELMET_VIOLATION",
                "severity": "medium",
                "message": f"{len(helmet_violations)} helmet violation(s) detected",
            }
        )

    current_violations = [d for d in detections if d.violation]
    if current_violations:
        alerts.append(
            {
                "type": "VIOLATION",
                "severity": "medium",
                "message": f"{len(current_violations)} new traffic violation(s) detected",
            }
        )

    return {
        "source": source,
        "vehicleCounts": {
            "total": len(detections),
            "byClass": dict(by_class_counter),
            "byLane": by_lane_counts(detections, frame_width),
        },
        "prediction": prediction,
        "licensePlates": [
            {
                "text": p.text,
                "confidence": round(p.confidence, 3),
                "bbox": p.bbox,
            }
            for p in plate_readings
        ],
        "helmetViolations": [
            {
                "confidence": round(h.confidence, 3),
                "bbox": h.bbox,
                "bikeBBox": h.bike_bbox,
            }
            for h in helmet_violations
        ],
        "helmetViolationCount": len(helmet_violations),
        "signalState": signal_state,
        "signalLineY": signal_line_y,
        "signalDetections": [
            {
                "confidence": round(s.confidence, 3),
                "bbox": s.bbox,
                "state": s.state,
            }
            for s in signal_detections
        ],
        "accidents": [
            {
                "label": a.label,
                "confidence": round(a.confidence, 3),
                "bbox": a.bbox,
            }
            for a in accident_detections
        ],
        "accidentDetected": bool(accident_detections),
        "accidentCount": len(accident_detections),
        "density": density,
        "emergencyDetected": emergency_detected,
        "violations": total_violations,
        "signalDecision": signal_decision,
        "alerts": alerts,
        "fps": round(fps, 2),
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "frame": base64_frame,
    }
