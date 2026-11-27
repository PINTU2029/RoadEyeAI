import cv2
import numpy as np


def detect_ambulance(frame, bbox, white_ratio_threshold=0.35):
    x1, y1, x2, y2 = map(int, bbox)
    roi = frame[y1:y2, x1:x2]
    if roi.size == 0:
        return False

    hsv = cv2.cvtColor(roi, cv2.COLOR_BGR2HSV)
    lower = np.array([0, 0, 200])
    upper = np.array([180, 50, 255])
    mask = cv2.inRange(hsv, lower, upper)
    white_ratio = float(np.sum(mask > 0)) / float(roi.size + 1)
    return white_ratio > white_ratio_threshold
