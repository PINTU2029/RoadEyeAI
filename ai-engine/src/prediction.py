import joblib
import numpy as np
import pandas as pd
from datetime import datetime
import os

class TrafficPredictor:
    def __init__(self, model_path):
        self.model = None
        if os.path.exists(model_path):
            try:
                self.model = joblib.load(model_path)
                # Log in consistent style
                display_path = os.path.join("models", os.path.basename(model_path)).replace("\\", "/")
                print(f"[ai-engine] traffic predictor loaded: {display_path}")
            except Exception as e:
                print(f"[ai-engine] failed to load traffic predictor: {e}")
        else:
            print(f"[ai-engine] traffic predictor file not found: {model_path}")

        self.history = []
        self.feature_names = [
            'vehicle_count', 'lag_1', 'lag_2', 'rolling_avg', 'is_holiday', 'hour',
            'temperature', 'is_peak_hour', 'hour_sin', 'hour_cos', 'area_Kolkata_Central',
            'area_New_Town', 'area_Salt_Lake', 'weather_Rainy', 'weather_Sunny',
            'day_of_week_Monday', 'day_of_week_Thursday', 'day_of_week_Tuesday',
            'day_of_week_Wednesday'
        ]

    def update_history(self, current_count):
        self.history.append(current_count)
        if len(self.history) > 10:
            self.history.pop(0)

    def predict(self, current_count):
        if self.model is None:
            return current_count * 1.1 # Fallback

        self.update_history(current_count)
        
        now = datetime.now()
        hour = now.hour
        is_holiday = 0 # Default
        temperature = 28 # Default
        is_peak_hour = 1 if (8 <= hour <= 10 or 17 <= hour <= 20) else 0
        
        # Calculate derived features
        lag_1 = self.history[-2] if len(self.history) >= 2 else current_count
        lag_2 = self.history[-3] if len(self.history) >= 3 else lag_1
        rolling_avg = np.mean(self.history) if self.history else current_count
        
        hour_sin = np.sin(2 * np.pi * hour / 24)
        hour_cos = np.cos(2 * np.pi * hour / 24)
        
        # Day of week
        day_name = now.strftime('%A')
        
        # Create input data frame with all features
        data = {
            'vehicle_count': [current_count],
            'lag_1': [lag_1],
            'lag_2': [lag_2],
            'rolling_avg': [rolling_avg],
            'is_holiday': [is_holiday],
            'hour': [hour],
            'temperature': [temperature],
            'is_peak_hour': [is_peak_hour],
            'hour_sin': [hour_sin],
            'hour_cos': [hour_cos],
            'area_Kolkata_Central': [0],
            'area_New_Town': [1], # Default to New Town
            'area_Salt_Lake': [0],
            'weather_Rainy': [0],
            'weather_Sunny': [1],
            'day_of_week_Monday': [1 if day_name == 'Monday' else 0],
            'day_of_week_Thursday': [1 if day_name == 'Thursday' else 0],
            'day_of_week_Tuesday': [1 if day_name == 'Tuesday' else 0],
            'day_of_week_Wednesday': [1 if day_name == 'Wednesday' else 0],
        }
        
        df = pd.DataFrame(data)
        # Ensure column order matches feature_names
        df = df[self.feature_names]
        
        try:
            prediction = self.model.predict(df)[0]
            return float(prediction)
        except Exception as e:
            print(f"[ai-engine] Prediction error: {e}")
            return current_count * 1.05
