# AI Engine

Runs the Python computer-vision pipeline with a unified source protocol:
- `upload` video path from backend
- `url` stream/video URL
- `webcam` local camera index

The engine polls backend for active source and posts telemetry for each processed frame.
It now supports:
- vehicle/emergency detection with YOLO
- license plate localization with a second YOLO model
- license plate OCR with Tesseract

## Quick Start

```bash
uv sync
uv run python src/main.py
```

## License Plate Model + OCR Setup

1. Install Tesseract OCR and note the executable path.
2. Copy `.env.example` to `.env`.
3. Configure private Hugging Face model access:
- `PLATE_MODEL_REPO`: repo id like `username/my-plate-model`
- `PLATE_MODEL_FILENAME`: weight filename in repo (default `best.pt`)
- `HF_TOKEN`: Hugging Face token with read access to the private repo
4. Configure Tesseract path (Windows example):
- `TESSERACT_CMD=C:\Program Files\Tesseract-OCR\tesseract.exe`

You can also skip Hugging Face download by setting:
- `PLATE_MODEL_PATH=/absolute/path/to/best.pt`

Telemetry payload includes a `licensePlates` list with OCR results:
- `text`
- `confidence`
- `bbox`
