import os
from pathlib import Path


def _strip_wrapping_quotes(value: str) -> str:
    if len(value) >= 2 and value[0] == value[-1] and value[0] in {"'", '"'}:
        return value[1:-1]
    return value


def _load_env_file(env_path: Path) -> None:
    if not env_path.exists():
        return

    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = _strip_wrapping_quotes(value.strip())
        # Keep already-exported environment variables as source of truth.
        os.environ.setdefault(key, value)


def _bootstrap_env() -> None:
    current = Path(__file__).resolve()
    ai_engine_root = current.parent.parent
    project_root = ai_engine_root.parent
    _load_env_file(ai_engine_root / ".env")
    _load_env_file(project_root / ".env")


_bootstrap_env()


def env_int(name: str, default: int) -> int:
    try:
        return int(os.getenv(name, str(default)))
    except ValueError:
        return default


def env_float(name: str, default: float) -> float:
    try:
        return float(os.getenv(name, str(default)))
    except ValueError:
        return default


def _default_model_path(filename: str) -> str:
    base = Path(__file__).resolve().parent.parent / "models" / filename
    return str(base.as_posix())


SERVER_BASE_URL = os.getenv("SERVER_BASE_URL", "http://localhost:4000")
FRAME_SKIP = env_int("FRAME_SKIP", 2)
DENSITY_LOW_THRESHOLD = env_int("DENSITY_LOW_THRESHOLD", 8)
DENSITY_HIGH_THRESHOLD = env_int("DENSITY_HIGH_THRESHOLD", 20)
YOLO_MODEL = os.getenv("YOLO_MODEL", "yolov8n.pt")
CONFIDENCE_THRESHOLD = env_float("CONFIDENCE_THRESHOLD", 0.3)
ACCIDENT_MODEL_PATH = os.getenv(
    "ACCIDENT_MODEL_PATH",
    str((Path(__file__).resolve().parent.parent / "models" / "accident_best.pt").as_posix()),
)
ACCIDENT_CONFIDENCE_THRESHOLD = env_float("ACCIDENT_CONFIDENCE_THRESHOLD", 0.8)
ACCIDENT_MIN_STREAK = env_int("ACCIDENT_MIN_STREAK", 1)
ACCIDENT_DEBUG = os.getenv("ACCIDENT_DEBUG", "true").strip().lower() in {"1", "true", "yes", "on"}
ACCIDENT_FILTER_LABELS = os.getenv("ACCIDENT_FILTER_LABELS", "false").strip().lower() in {"1", "true", "yes", "on"}
_plate_default = _default_model_path("license_box.pt")
PLATE_MODEL_PATH = os.getenv("PLATE_MODEL_PATH", _plate_default)
PLATE_MODEL_REPO = os.getenv("PLATE_MODEL_REPO", "")
PLATE_MODEL_FILENAME = os.getenv("PLATE_MODEL_FILENAME", "best.pt")
PLATE_MODEL_REVISION = os.getenv("PLATE_MODEL_REVISION", "")
PLATE_CONFIDENCE_THRESHOLD = env_float("PLATE_CONFIDENCE_THRESHOLD", 0.35)
PLATE_MODEL_IMGSZ = env_int("PLATE_MODEL_IMGSZ", 1280)
HF_TOKEN = os.getenv("HF_TOKEN", "")
OCR_ENABLED = os.getenv("OCR_ENABLED", "true").strip().lower() in {"1", "true", "yes", "on"}
TESSERACT_CMD = os.getenv("TESSERACT_CMD", "")
OCR_MIN_TEXT_LEN = env_int("OCR_MIN_TEXT_LEN", 3)

HELMET_MODEL_PATH = os.getenv("HELMET_MODEL_PATH", _default_model_path("helmet_best.pt"))
HELMET_CONFIDENCE_THRESHOLD = env_float("HELMET_CONFIDENCE_THRESHOLD", 0.4)

SIGNAL_MODEL_PATH = os.getenv("SIGNAL_MODEL_PATH", _default_model_path("light_best.pt"))
SIGNAL_CONFIDENCE_THRESHOLD = env_float("SIGNAL_CONFIDENCE_THRESHOLD", 0.3)
SIGNAL_LINE_OFFSET = env_int("SIGNAL_LINE_OFFSET", 100)
SIGNAL_DEFAULT_LINE_RATIO = env_float("SIGNAL_DEFAULT_LINE_RATIO", 0.7)

RL_MODEL_PATH = os.getenv("RL_MODEL_PATH", _default_model_path("DQN_RL Dynamic traffic.zip"))
RL_SIGNAL_INTERVAL_SEC = env_int("RL_SIGNAL_INTERVAL_SEC", 5)
RL_GREEN_TIMES = os.getenv("RL_GREEN_TIMES", "15,25,30,35")
RL_LANE_WIDTH = env_int("RL_LANE_WIDTH", 2)

ACCIDENT_MOTION_THRESHOLD = env_int("ACCIDENT_MOTION_THRESHOLD", 500000)
ACCIDENT_COLLISION_DISTANCE = env_int("ACCIDENT_COLLISION_DISTANCE", 50)

VEHICLE_CLASSES = {"car", "truck", "bus", "motorcycle", "bicycle"}
EMERGENCY_CLASSES = {"ambulance", "fire truck", "fire_truck"}
