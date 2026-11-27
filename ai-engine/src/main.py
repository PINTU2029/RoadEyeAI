from __future__ import annotations

import base64
import os
import re
import time
from collections import deque

import cv2
import numpy as np
import requests

from config import (
    CONFIDENCE_THRESHOLD,
    ACCIDENT_MODEL_PATH,
    ACCIDENT_CONFIDENCE_THRESHOLD,
    ACCIDENT_MIN_STREAK,
    ACCIDENT_DEBUG,
    ACCIDENT_FILTER_LABELS,
    ACCIDENT_MOTION_THRESHOLD,
    ACCIDENT_COLLISION_DISTANCE,
    DENSITY_HIGH_THRESHOLD,
    DENSITY_LOW_THRESHOLD,
    EMERGENCY_CLASSES,
    FRAME_SKIP,
    HELMET_MODEL_PATH,
    HELMET_CONFIDENCE_THRESHOLD,
    HF_TOKEN,
    OCR_ENABLED,
    PLATE_CONFIDENCE_THRESHOLD,
    PLATE_MODEL_IMGSZ,
    PLATE_MODEL_FILENAME,
    PLATE_MODEL_PATH,
    PLATE_MODEL_REPO,
    PLATE_MODEL_REVISION,
    OCR_MIN_TEXT_LEN,
    RL_GREEN_TIMES,
    RL_LANE_WIDTH,
    RL_MODEL_PATH,
    RL_SIGNAL_INTERVAL_SEC,
    SERVER_BASE_URL,
    SIGNAL_CONFIDENCE_THRESHOLD,
    SIGNAL_DEFAULT_LINE_RATIO,
    SIGNAL_LINE_OFFSET,
    SIGNAL_MODEL_PATH,
    TESSERACT_CMD,
    VEHICLE_CLASSES,
    YOLO_MODEL,
)
from logic import (
    AccidentDetection,
    Detection,
    PlateReading,
    HelmetViolation,
    SignalDetection,
    check_violations,
    classify_density,
    estimate_accident_risk,
    to_payload,
)
from prediction import TrafficPredictor
from accident import AccidentMotionEvaluator
from emergency import detect_ambulance
from helmet import HelmetDetector
from traffic_signal import SignalDetector, draw_signal_detections
from rl_signal import RlSignalController


class YoloWrapper:
    def __init__(self, model_name: str):
        self.model = None
        self.names = {}
        try:
            from ultralytics import YOLO

            self.model = YOLO(model_name)
            self.names = self.model.names
            print(f"[ai-engine] YOLO loaded: {model_name}")
        except Exception as error:
            print(f"[ai-engine] YOLO unavailable, using fallback mode: {error}")

    def detect(self, frame) -> list[Detection]:
        return self.track(frame, persist=False)

    def track(self, frame, persist: bool = True) -> list[Detection]:
        if self.model is None:
            return []

        if persist:
            results = self.model.track(frame, persist=True, verbose=False)
        else:
            results = self.model(frame, verbose=False)

        detections = []
        for result in results:
            if result.boxes is None:
                continue
            
            boxes = result.boxes.xyxy.tolist()
            confidences = result.boxes.conf.tolist()
            classes = result.boxes.cls.tolist()
            ids = result.boxes.id.tolist() if result.boxes.id is not None else [None] * len(boxes)

            for box, conf, cls_idx, track_id in zip(boxes, confidences, classes, ids):
                if conf < CONFIDENCE_THRESHOLD:
                    continue
                label = str(self.names.get(int(cls_idx), "unknown")).lower()
                if label not in VEHICLE_CLASSES and label not in EMERGENCY_CLASSES:
                    continue
                x1, y1, x2, y2 = box
                cx = int((x1 + x2) / 2)
                cy = int((y1 + y2) / 2)
                detections.append(
                    Detection(
                        label=label,
                        confidence=conf,
                        cx=cx,
                        cy=cy,
                        bbox=[x1, y1, x2, y2],
                        track_id=int(track_id) if track_id is not None else None,
                    )
                )

        return detections


class PlatePipeline:
    def __init__(
        self,
        plate_model_path: str,
        plate_model_repo: str,
        plate_model_filename: str,
        plate_model_revision: str,
        hf_token: str,
        confidence_threshold: float,
        model_imgsz: int,
        ocr_enabled: bool,
        ocr_min_text_len: int,
        tesseract_cmd: str,
    ):
        self.model = None
        self.confidence_threshold = confidence_threshold
        self.model_imgsz = max(640, int(model_imgsz))
        self.ocr_enabled = ocr_enabled
        self.ocr_min_text_len = max(2, int(ocr_min_text_len))
        self.tesseract_ready = False

        if self.ocr_enabled:
            self.tesseract_ready = self._setup_tesseract(tesseract_cmd)
            if not self.tesseract_ready:
                print("[ai-engine] OCR disabled (Tesseract unavailable)")
                self.ocr_enabled = False

        model_path = plate_model_path.strip()
        if not model_path and plate_model_repo.strip():
            model_path = self._download_hf_model(
                plate_model_repo=plate_model_repo.strip(),
                plate_model_filename=plate_model_filename.strip(),
                plate_model_revision=plate_model_revision.strip(),
                hf_token=hf_token.strip(),
            )

        if not model_path:
            print("[ai-engine] plate model not configured, plate OCR pipeline disabled")
            return

        try:
            from ultralytics import YOLO

            self.model = YOLO(model_path)
            print(f"[ai-engine] plate detector loaded: {model_path}")
        except Exception as error:
            print(f"[ai-engine] failed to load plate detector: {error}")
            self.model = None

    def _download_hf_model(
        self,
        plate_model_repo: str,
        plate_model_filename: str,
        plate_model_revision: str,
        hf_token: str,
    ) -> str:
        try:
            from huggingface_hub import hf_hub_download

            kwargs = {
                "repo_id": plate_model_repo,
                "filename": plate_model_filename or "best.pt",
                "token": hf_token or None,
            }
            if plate_model_revision:
                kwargs["revision"] = plate_model_revision
            model_path = hf_hub_download(**kwargs)
            print(f"[ai-engine] downloaded plate model from Hugging Face: {plate_model_repo}")
            return model_path
        except Exception as error:
            print(f"[ai-engine] failed to download plate model from Hugging Face: {error}")
            return ""

    def _setup_tesseract(self, tesseract_cmd: str) -> bool:
        try:
            import pytesseract

            if tesseract_cmd:
                pytesseract.pytesseract.tesseract_cmd = tesseract_cmd
            _ = pytesseract.get_tesseract_version()
            return True
        except Exception as error:
            print(f"[ai-engine] failed to initialize Tesseract: {error}")
            return False

    def _ocr_plate(self, crop) -> tuple[str, float]:
        if not self.ocr_enabled:
            return "", 0.0

        try:
            import pytesseract

            gray = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY)
            h, w = gray.shape[:2]
            if min(h, w) < 60:
                scale = max(2.0, 60.0 / max(1, min(h, w)))
                gray = cv2.resize(gray, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)

            gray = cv2.bilateralFilter(gray, 9, 90, 90)
            bin_otsu = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)[1]
            bin_inv = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)[1]
            bin_adapt = cv2.adaptiveThreshold(
                gray,
                255,
                cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
                cv2.THRESH_BINARY,
                31,
                15,
            )

            candidates = [bin_otsu, bin_inv, bin_adapt, gray]
            config = "--oem 3 --psm 7 -c tessedit_char_whitelist=ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"

            best_text = ""
            best_conf = 0.0
            for img in candidates:
                data = pytesseract.image_to_data(
                    img,
                    output_type=pytesseract.Output.DICT,
                    config=config,
                )
                tokens = []
                conf_values = []
                for i, token in enumerate(data.get("text", [])):
                    text = token.strip().upper()
                    if not text:
                        continue
                    try:
                        conf = float(data["conf"][i])
                    except (ValueError, TypeError, KeyError):
                        conf = -1.0
                    if conf >= 0:
                        tokens.append(text)
                        conf_values.append(conf)

                joined = "".join(tokens)
                cleaned = re.sub(r"[^A-Z0-9]", "", joined)
                if len(cleaned) < self.ocr_min_text_len:
                    continue

                avg_conf = (sum(conf_values) / len(conf_values) / 100.0) if conf_values else 0.0
                if (len(cleaned), avg_conf) > (len(best_text), best_conf):
                    best_text = cleaned
                    best_conf = max(0.0, min(1.0, avg_conf))

            if best_text:
                return best_text, best_conf

            # Fallback for cases where tesseract does not return per-token confidence.
            fallback = pytesseract.image_to_string(bin_otsu, config=config).strip().upper()
            fallback = re.sub(r"[^A-Z0-9]", "", fallback)
            if len(fallback) >= self.ocr_min_text_len:
                return fallback, 0.5
            return "", 0.0
        except Exception:
            return "", 0.0

    def detect_and_read(self, frame) -> list[PlateReading]:
        if self.model is None:
            return []

        results = self.model(frame, verbose=False, imgsz=self.model_imgsz)
        height, width = frame.shape[:2]
        readings: list[PlateReading] = []

        for result in results:
            if result.boxes is None:
                continue

            boxes = result.boxes.xyxy.tolist()
            confidences = result.boxes.conf.tolist()
            for box, conf in zip(boxes, confidences):
                if conf < self.confidence_threshold:
                    continue

                x1, y1, x2, y2 = map(int, box)
                x1 = max(0, min(x1, width - 1))
                y1 = max(0, min(y1, height - 1))
                x2 = max(0, min(x2, width))
                y2 = max(0, min(y2, height))
                if x2 <= x1 or y2 <= y1:
                    continue

                crop = frame[y1:y2, x1:x2]
                text, ocr_conf = self._ocr_plate(crop)
                combined_conf = (float(conf) + ocr_conf) / 2 if ocr_conf > 0 else float(conf)
                readings.append(
                    PlateReading(
                        text=text if text else "UNREADABLE",
                        confidence=combined_conf,
                        bbox=[float(x1), float(y1), float(x2), float(y2)],
                    )
                )

        return readings


class AccidentDetector:
    def __init__(self, model_path: str, confidence_threshold: float, filter_labels: bool = True):
        self.model = None
        self.names = {}
        self.confidence_threshold = confidence_threshold
        self.filter_labels: set[str] = set()
        self.filter_labels_enabled = filter_labels
        try:
            from ultralytics import YOLO

            self.model = YOLO(model_path)
            self.names = self.model.names
            if self.filter_labels_enabled:
                self.filter_labels = {
                    label
                    for label in self.names.values()
                    if any(token in label.lower() for token in ["accident", "crash", "collision"])
                }
            print(f"[ai-engine] accident detector loaded: {model_path}")
        except Exception as error:
            print(f"[ai-engine] accident detector unavailable: {error}")

    def detect(self, frame, min_confidence: float | None = None, ignore_filter: bool = False) -> list[AccidentDetection]:
        if self.model is None:
            return []

        threshold = self.confidence_threshold if min_confidence is None else float(min_confidence)
        results = self.model(frame, verbose=False)
        detections: list[AccidentDetection] = []
        for result in results:
            if result.boxes is None:
                continue
            boxes = result.boxes.xyxy.tolist()
            confidences = result.boxes.conf.tolist()
            classes = result.boxes.cls.tolist()

            for box, conf, cls_idx in zip(boxes, confidences, classes):
                if conf < threshold:
                    continue
                label = str(self.names.get(int(cls_idx), "accident")).lower()
                if self.filter_labels and label not in self.filter_labels and not ignore_filter:
                    continue
                x1, y1, x2, y2 = box
                detections.append(
                    AccidentDetection(
                        label=label,
                        confidence=float(conf),
                        bbox=[x1, y1, x2, y2],
                    )
                )

        return detections


def _parse_green_times(raw: str) -> list[int]:
    times: list[int] = []
    for token in raw.split(","):
        token = token.strip()
        if not token:
            continue
        try:
            times.append(int(token))
        except ValueError:
            continue
    return times or [15, 25, 30, 35]


def _count_vehicle_types(detections: list[Detection]) -> dict:
    counts = {"bike": 0, "car": 0, "bus": 0, "truck": 0}
    for det in detections:
        if det.label in {"motorcycle", "bike", "bicycle"}:
            counts["bike"] += 1
        elif det.label == "car":
            counts["car"] += 1
        elif det.label == "bus":
            counts["bus"] += 1
        elif det.label == "truck":
            counts["truck"] += 1
    return counts


def get_active_source() -> dict | None:
    try:
        response = requests.get(f"{SERVER_BASE_URL}/api/sources/active", timeout=3)
        response.raise_for_status()
        data = response.json()
        return data.get("activeSource")
    except Exception as e:
        # Only log once every 10 seconds to avoid spamming
        if not hasattr(get_active_source, "last_error_time") or time.time() - get_active_source.last_error_time > 10:
            print(f"[ai-engine] connection error to {SERVER_BASE_URL}: {e}")
            get_active_source.last_error_time = time.time()
        return None


def get_next_source_job() -> dict | None:
    try:
        response = requests.get(f"{SERVER_BASE_URL}/api/sources/jobs/next", timeout=3)
        if response.status_code == 404:
            source = get_active_source()
            if source is None:
                return None
            return {
                "id": f"legacy-{int(time.time() * 1000)}",
                "source": source,
                "legacy": True,
            }

        response.raise_for_status()
        data = response.json()
        return data.get("job")
    except Exception as e:
        if not hasattr(get_next_source_job, "last_error_time") or time.time() - get_next_source_job.last_error_time > 10:
            print(f"[ai-engine] failed to fetch source job: {e}")
            get_next_source_job.last_error_time = time.time()
        return None


def get_source_control() -> dict:
    try:
        response = requests.get(f"{SERVER_BASE_URL}/api/sources/control", timeout=3)
        if response.status_code == 404:
            return {}
        response.raise_for_status()
        return response.json()
    except Exception as e:
        if not hasattr(get_source_control, "last_error_time") or time.time() - get_source_control.last_error_time > 10:
            print(f"[ai-engine] failed to fetch source control state: {e}")
            get_source_control.last_error_time = time.time()
        return {}


def mark_job_complete(job: dict, result: dict | None = None):
    try:
        if job.get("legacy"):
            requests.post(f"{SERVER_BASE_URL}/api/sources/clear", timeout=2)
            return
        requests.post(
            f"{SERVER_BASE_URL}/api/sources/jobs/{job['id']}/complete",
            json={"result": result or {}},
            timeout=2,
        )
    except Exception as error:
        print(f"[ai-engine] failed to mark job complete: {error}")


def mark_job_failed(job: dict, error_message: str):
    try:
        if job.get("legacy"):
            requests.post(f"{SERVER_BASE_URL}/api/sources/clear", timeout=2)
            return
        requests.post(
            f"{SERVER_BASE_URL}/api/sources/jobs/{job['id']}/fail",
            json={"error": error_message},
            timeout=2,
        )
    except Exception as error:
        print(f"[ai-engine] failed to mark job failed: {error}")


class RemoteFrameCapture:
    def __init__(self, frame_url: str, min_interval: float = 0.08):
        self.frame_url = frame_url
        self.min_interval = max(0.02, float(min_interval))
        self.last_fetch = 0.0
        self.last_ts = None
        self.session = requests.Session()

    def isOpened(self) -> bool:
        return True

    def read(self):
        now = time.time()
        sleep_for = self.min_interval - (now - self.last_fetch)
        if sleep_for > 0:
            time.sleep(sleep_for)
        self.last_fetch = time.time()

        try:
            resp = self.session.get(self.frame_url, timeout=2)
            if resp.status_code == 204:
                return False, None
            resp.raise_for_status()

            frame_ts = resp.headers.get("X-Frame-Ts") or resp.headers.get("x-frame-ts")
            if frame_ts and frame_ts == self.last_ts:
                return False, None
            self.last_ts = frame_ts

            arr = np.frombuffer(resp.content, np.uint8)
            frame = cv2.imdecode(arr, cv2.IMREAD_COLOR)
            if frame is None:
                return False, None
            return True, frame
        except Exception:
            return False, None

    def release(self):
        try:
            self.session.close()
        except Exception:
            pass


def is_stream_capture(cap) -> bool:
    return isinstance(cap, cv2.VideoCapture) or isinstance(cap, RemoteFrameCapture)


def open_capture(source: dict):
    source_type = source.get("type")
    source_value = source.get("value")

    if source_type == "webcam":
        indices = []
        if source_value is not None:
            try:
                indices.append(int(source_value))
            except (TypeError, ValueError):
                indices.append(0)
        indices.extend([0, 1])

        seen = set()
        for idx in indices:
            if idx in seen:
                continue
            seen.add(idx)
            cap = cv2.VideoCapture(idx)
            if cap.isOpened():
                return cap
            cap.release()

        return None

    if source_type == "mobile":
        frame_url = f"{SERVER_BASE_URL}/api/sources/mobile/frame"
        return RemoteFrameCapture(frame_url)

    # Resolve relative paths from server
    if source_value and not source_value.startswith(("http://", "https://", "/")):
        source_value = f"{SERVER_BASE_URL}/{source_value}"

    if source_type == "image":
        try:
            if source_value.startswith(("http://", "https://")):
                resp = requests.get(source_value, timeout=5)
                resp.raise_for_status()
                arr = np.frombuffer(resp.content, np.uint8)
            else:
                with open(source_value, "rb") as f:
                    arr = np.frombuffer(f.read(), np.uint8)

            img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
            if img is None:
                print(f"[ai-engine] failed to decode image: {source_value}")
            return img
        except Exception as e:
            print(f"[ai-engine] failed to read image: {e}")
            return None

    if source_type in {"upload", "url"}:
        return cv2.VideoCapture(source_value)

    return None


def draw_detections(frame, detections: list[Detection]):
    h, w = frame.shape[:2]
    # Base scale on 640px width
    base_scale = w / 640.0
    
    for d in detections:
        if d.bbox:
            x1, y1, x2, y2 = map(int, d.bbox)
            color = (0, 255, 0) if d.label in VEHICLE_CLASSES else (0, 0, 255)
            
            thickness = max(1, int(2 * base_scale))
            
            if d.violation:
                color = (0, 0, 255)
                cv2.putText(
                    frame,
                    "VIOLATION!",
                    (x1, y1 - int(30 * base_scale)),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.6 * base_scale,
                    (0, 0, 255),
                    thickness,
                )

            cv2.rectangle(frame, (x1, y1), (x2, y2), color, thickness)
            
            label_text = f"{d.label}"
            if d.track_id is not None:
                label_text += f" ID:{d.track_id}"
            
            cv2.putText(
                frame,
                label_text,
                (x1, y1 - int(10 * base_scale)),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.4 * base_scale,
                color,
                thickness,
            )
    return frame


def draw_info_overlay(frame, vehicle_count, level, violations, line_y, signal_state):
    h, w = frame.shape[:2]
    base_scale = w / 640.0
    thickness = max(1, int(2 * base_scale))
    signal_state = (signal_state or "UNKNOWN").upper()
    signal_color = {
        "RED": (0, 0, 255),
        "GREEN": (0, 255, 0),
    }.get(signal_state, (200, 200, 200))

    if signal_state == "RED" and line_y is not None:
        cv2.line(frame, (0, line_y), (w, line_y), (255, 0, 0), thickness)
        cv2.putText(
            frame,
            "Violation Line",
            (int(10 * base_scale), line_y - int(10 * base_scale)),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.4 * base_scale,
            (255, 0, 0),
            max(1, int(1 * base_scale)),
        )

    # Info box background (semi-transparent)
    box_w = int(240 * base_scale)
    box_h = int(120 * base_scale)
    overlay = frame.copy()
    cv2.rectangle(overlay, (5, 5), (box_w, box_h), (0, 0, 0), -1)
    cv2.addWeighted(overlay, 0.55, frame, 0.45, 0, frame)
    
    # Text info
    cv2.putText(frame, f"Vehicles: {vehicle_count}", (int(15 * base_scale), int(30 * base_scale)), 
                cv2.FONT_HERSHEY_SIMPLEX, 0.6 * base_scale, (0, 255, 255), thickness)
    
    level_colors = {"LOW": (0, 255, 0), "MEDIUM": (0, 255, 255), "HIGH": (0, 0, 255)}
    level_color = level_colors.get(level, (255, 255, 255))
    cv2.putText(frame, f"Traffic: {level}", (int(15 * base_scale), int(60 * base_scale)), 
                cv2.FONT_HERSHEY_SIMPLEX, 0.6 * base_scale, level_color, thickness)
    
    cv2.circle(frame, (int(182 * base_scale), int(88 * base_scale)), max(4, int(8 * base_scale)), signal_color, -1)
    cv2.putText(frame, f"SIGNAL : {signal_state}", (int(15 * base_scale), int(90 * base_scale)),
                cv2.FONT_HERSHEY_SIMPLEX, 0.6 * base_scale, signal_color, thickness)

    cv2.putText(frame, f"Violations: {violations}", (int(15 * base_scale), int(118 * base_scale)), 
                cv2.FONT_HERSHEY_SIMPLEX, 0.6 * base_scale, (0, 0, 255), thickness)

    if signal_state == "RED" and violations > 0:
        cv2.putText(
            frame,
            "VIOLATION",
            (int(15 * base_scale), int(146 * base_scale)),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.6 * base_scale,
            (0, 0, 255),
            thickness,
        )
    
    return frame


def draw_plate_readings(frame, plate_readings: list[PlateReading]):
    h, w = frame.shape[:2]
    base_scale = w / 640.0
    thickness = max(1, int(2 * base_scale))

    for plate in plate_readings:
        x1, y1, x2, y2 = map(int, plate.bbox)
        cv2.rectangle(frame, (x1, y1), (x2, y2), (255, 165, 0), thickness)
        cv2.putText(
            frame,
            plate.text,
            (x1, max(0, y1 - int(10 * base_scale))),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.5 * base_scale,
            (255, 165, 0),
            thickness,
        )


def draw_accidents(frame, accident_detections: list[AccidentDetection]):
    if not accident_detections:
        return

    h, w = frame.shape[:2]
    base_scale = w / 640.0
    thickness = max(1, int(2 * base_scale))

    for accident in accident_detections:
        x1, y1, x2, y2 = map(int, accident.bbox)
        cv2.rectangle(frame, (x1, y1), (x2, y2), (180, 0, 255), thickness)
        label = f"ACCIDENT {accident.confidence:.2f}"
        cv2.putText(
            frame,
            label,
            (x1, max(0, y1 - int(12 * base_scale))),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.5 * base_scale,
            (180, 0, 255),
            thickness,
        )


def encode_frame(frame):
    # Resize for UI efficiency (e.g., max width 640)
    h, w = frame.shape[:2]
    if w > 640:
        scale = 640 / w
        frame = cv2.resize(frame, (640, int(h * scale)))

    _, buffer = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 80])
    return base64.b64encode(buffer).decode("utf-8")


def post_telemetry(payload: dict):
    try:
        requests.post(f"{SERVER_BASE_URL}/api/ingest/frame-analysis", json=payload, timeout=2)
    except Exception as error:
        print(f"[ai-engine] failed to post telemetry: {error}")


def run_engine():
    model = YoloWrapper(YOLO_MODEL)
    accident_detector = AccidentDetector(
        ACCIDENT_MODEL_PATH,
        ACCIDENT_CONFIDENCE_THRESHOLD,
        filter_labels=ACCIDENT_FILTER_LABELS,
    )
    accident_evaluator = AccidentMotionEvaluator(
        detector=accident_detector,
        motion_threshold=ACCIDENT_MOTION_THRESHOLD,
        collision_distance=ACCIDENT_COLLISION_DISTANCE,
    )
    plate_pipeline = PlatePipeline(
        plate_model_path=PLATE_MODEL_PATH,
        plate_model_repo=PLATE_MODEL_REPO,
        plate_model_filename=PLATE_MODEL_FILENAME,
        plate_model_revision=PLATE_MODEL_REVISION,
        hf_token=HF_TOKEN,
        confidence_threshold=PLATE_CONFIDENCE_THRESHOLD,
        model_imgsz=PLATE_MODEL_IMGSZ,
        ocr_enabled=OCR_ENABLED,
        ocr_min_text_len=OCR_MIN_TEXT_LEN,
        tesseract_cmd=TESSERACT_CMD,
    )
    helmet_detector = HelmetDetector(
        model_path=HELMET_MODEL_PATH,
        confidence_threshold=HELMET_CONFIDENCE_THRESHOLD,
    )
    signal_detector = SignalDetector(
        model_path=SIGNAL_MODEL_PATH,
        confidence_threshold=SIGNAL_CONFIDENCE_THRESHOLD,
        line_offset=SIGNAL_LINE_OFFSET,
    )
    rl_controller = RlSignalController(
        model_path=RL_MODEL_PATH,
        green_times=_parse_green_times(RL_GREEN_TIMES),
        interval_seconds=RL_SIGNAL_INTERVAL_SEC,
        lane_width=RL_LANE_WIDTH,
    )
    predictor = TrafficPredictor(os.path.join(os.path.dirname(os.path.dirname(__file__)), "models", "traffic_model.pkl"))
    history_positions: deque = deque(maxlen=20)
    active_source = None
    active_job = None
    cap = None
    frame_idx = 0
    last_frame_time = time.time()
    accident_streak = 0
    last_model_flags = {
        "accidentModelEnabled": True,
        "rlModelEnabled": True,
    }
    
    # Violation tracking
    counted_ids: set[int] = set()
    total_violations = 0
    signal_state = "RED"

    print("[ai-engine] waiting for source job from backend...")

    try:
        while True:
            if active_job is None:
                next_job = get_next_source_job()
                if next_job is None:
                    time.sleep(1)
                    continue

                source = next_job.get("source")
                if not source:
                    print(f"[ai-engine] job missing source payload: {next_job}")
                    mark_job_failed(next_job, "missing source payload")
                    time.sleep(1)
                    continue

                candidate = open_capture(source)
                if candidate is None:
                    print(f"[ai-engine] failed to open source for job: {next_job.get('id')}")
                    mark_job_failed(next_job, "failed to open source")
                    time.sleep(1)
                    continue

                active_job = next_job
                active_source = source
                cap = candidate
                frame_idx = 0
                history_positions.clear()
                counted_ids.clear()
                total_violations = 0
                accident_streak = 0
                print(f"[ai-engine] claimed job {active_job.get('id')} for source: {active_source}")

            if cap is None:
                time.sleep(1)
                continue

            control_state = get_source_control()
            if isinstance(control_state.get("modelFlags"), dict):
                last_model_flags.update(control_state.get("modelFlags", {}))
            if isinstance(control_state.get("signalState"), str):
                next_signal_state = control_state.get("signalState", "RED").strip().upper()
                if next_signal_state in {"RED", "GREEN"}:
                    signal_state = next_signal_state
            if active_job is not None and control_state.get("stopRequested"):
                print(f"[ai-engine] stop requested, releasing source for job {active_job.get('id')}")
                if hasattr(cap, "release"):
                    cap.release()
                cap = None
                active_source = None
                active_job = None
                history_positions.clear()
                counted_ids.clear()
                total_violations = 0
                accident_streak = 0
                continue

            if is_stream_capture(cap):
                if not cap.isOpened():
                    time.sleep(1)
                    continue
                ok, frame = cap.read()
                if not ok:
                    if isinstance(cap, cv2.VideoCapture) and active_source and active_source.get("type") in ["upload", "url"]:
                        print(f"[ai-engine] completed job {active_job.get('id')} (end of video)")
                        mark_job_complete(active_job, {"reason": "end_of_video"})
                        cap.release()
                        cap = None
                        active_source = None
                        active_job = None
                        continue

                    if isinstance(cap, cv2.VideoCapture):
                        # Fallback: try to restart the stream/webcam
                        cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
                        time.sleep(0.1)
                    else:
                        time.sleep(0.05)
                    continue
            else:
                # It's a static image
                frame = cap.copy()
                time.sleep(0.5)  # Don't spin too fast for static images

            frame_idx += 1
            if FRAME_SKIP > 1 and (frame_idx % FRAME_SKIP != 0):
                continue

            model_flags = last_model_flags
            accident_enabled = model_flags.get("accidentModelEnabled", True)
            rl_enabled = model_flags.get("rlModelEnabled", True)

            signal_detections: list[SignalDetection] = []
            detected_signal_state = "UNKNOWN"
            signal_line_y = None
            signal_detections, detected_signal_state, signal_line_y = signal_detector.detect(frame)

            # Use track instead of detect
            detections = model.track(frame, persist=True)
            if accident_enabled:
                raw_accident_detections = accident_evaluator.detect(
                    frame,
                    detections,
                    static_image=not is_stream_capture(cap),
                )
                if ACCIDENT_DEBUG and frame_idx % 30 == 0:
                    debug_detections = accident_detector.detect(frame, min_confidence=0.0, ignore_filter=True)
                    max_conf = max((d.confidence for d in debug_detections), default=0.0)
                    # print(
                    #     "[ai-engine] accident debug",
                    #     {
                    #         "count": len(debug_detections),
                    #         "max_conf": round(max_conf, 3),
                    #     },
                    # )
            else:
                raw_accident_detections = []
                accident_streak = 0
            helmet_violations = helmet_detector.detect(frame, detections)
            history_positions.append(detections)

            # Violation check
            h, w = frame.shape[:2]
            line_y = int(h * SIGNAL_DEFAULT_LINE_RATIO) if signal_state == "RED" else None
            plate_readings: list[PlateReading] = []
            new_violations = 0
            if signal_state == "RED" and line_y is not None:
                new_violations = check_violations(detections, line_y, counted_ids)
                total_violations += new_violations
                if new_violations > 0:
                    plate_readings = plate_pipeline.detect_and_read(frame)

            is_static_image = not is_stream_capture(cap)
            if is_static_image:
                accident_detections = raw_accident_detections
            else:
                if raw_accident_detections:
                    accident_streak += 1
                else:
                    accident_streak = 0

                accident_detections = raw_accident_detections if accident_streak >= ACCIDENT_MIN_STREAK else []

            # Create a copy for drawing so we don't mess up future detections if we reuse frame
            ui_frame = frame.copy()
            draw_signal_detections(ui_frame, signal_detections)
            draw_detections(ui_frame, detections)
            draw_plate_readings(ui_frame, plate_readings)
            draw_accidents(ui_frame, accident_detections)

            emergency_detected = any(d.label in EMERGENCY_CLASSES for d in detections)
            if not emergency_detected:
                for det in detections:
                    if det.bbox and detect_ambulance(frame, det.bbox):
                        emergency_detected = True
                        break

            vehicle_counts = _count_vehicle_types(detections)
            if rl_enabled:
                signal_decision = rl_controller.step(vehicle_counts, emergency_detected)
            else:
                signal_decision = {
                    "greenSeconds": rl_controller.current_green_seconds,
                    "redSeconds": max(10, int(rl_controller.current_green_seconds * 0.5)),
                    "reason": "RL disabled",
                    "emergencyOverride": bool(emergency_detected),
                    "source": "manual",
                }
            if signal_state in {"RED", "GREEN", "YELLOW"}:
                signal_decision["activeSignal"] = signal_state.lower()
            else:
                signal_decision["activeSignal"] = "red"
            density_info = classify_density(len(detections), DENSITY_LOW_THRESHOLD, DENSITY_HIGH_THRESHOLD)

            draw_info_overlay(ui_frame, len(detections), density_info["level"], total_violations, line_y, signal_state)

            base64_frame = encode_frame(ui_frame)

            plate_text = ""
            plate_confidence = 0.0
            if plate_readings:
                readable = [p for p in plate_readings if p.text and p.text != "UNREADABLE"]
                best = max(readable, key=lambda p: p.confidence, default=None)
                if best is not None:
                    plate_text = best.text
                    plate_confidence = float(best.confidence)

            accident_risk = False if is_static_image else estimate_accident_risk(list(history_positions))
            
            # Predict traffic
            prediction = predictor.predict(len(detections))

            now = time.time()
            elapsed = max(now - last_frame_time, 1e-6)
            fps = 1.0 / elapsed
            last_frame_time = now

            payload = to_payload(
                source=active_source,
                detections=detections,
                plate_readings=plate_readings,
                helmet_violations=helmet_violations,
                signal_detections=signal_detections,
                signal_state=signal_state,
                signal_line_y=line_y,
                signal_decision=signal_decision,
                frame_width=frame.shape[1],
                density=density_info,
                emergency_detected=emergency_detected,
                accident_risk=accident_risk,
                accident_detections=accident_detections,
                total_violations=total_violations,
                fps=fps,
                base64_frame=base64_frame,
                prediction=prediction,
            )
            post_telemetry(payload)

            if not is_stream_capture(cap):
                print(f"[ai-engine] completed job {active_job.get('id')} (static image)")
                mark_job_complete(
                    active_job,
                    {
                        "reason": "single_image_processed",
                        "annotatedFrame": base64_frame,
                        "frameMime": "image/jpeg",
                        "plateText": plate_text,
                        "plateConfidence": plate_confidence,
                    },
                )
                cap = None
                active_source = None
                active_job = None
    except KeyboardInterrupt:
        print("[ai-engine] shutdown requested")
    finally:
        if cap is not None and hasattr(cap, "release"):
            cap.release()
        cv2.destroyAllWindows()


if __name__ == "__main__":
    run_engine()
