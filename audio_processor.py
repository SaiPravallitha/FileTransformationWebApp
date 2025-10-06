import librosa
import librosa.display
import numpy as np
import io
import base64
import matplotlib.pyplot as plt
from typing import Dict, Any, List

class AudioProcessor:
    def __init__(self, target_sr: int = 22050):
        self.target_sr = target_sr # Target sample rate for standardization
        
    def _audio_to_base64_url(self, y: np.ndarray, sr: int) -> str:
        """Converts raw audio data (numpy array) to a Base64 encoded WAV data URL."""
        from scipy.io.wavfile import write
        
        buffer = io.BytesIO()
        # Scale audio data to 16-bit PCM for standard WAV output
        y_int = (y * 32767).astype(np.int16)
        write(buffer, sr, y_int)
        
        audio_data = buffer.getvalue()
        return f"data:audio/wav;base64,{base64.b64encode(audio_data).decode('utf-8')}"

    def _plot_to_base64(self, y: np.ndarray, sr: int, title: str) -> str:
        """Generates a 2D visualization (waveform) and returns it as a Base64 JPEG string."""
        plt.figure(figsize=(10, 3), frameon=False)
        librosa.display.waveshow(y, sr=sr, color="#667eea")
        plt.title(title, color='#333')
        plt.axis('off') # Remove axis ticks and labels
        
        # Save plot to buffer
        buffer = io.BytesIO()
        plt.savefig(buffer, format='jpeg', bbox_inches='tight', pad_inches=0.1)
        plt.close() # Close figure to free memory
        
        return base64.b64encode(buffer.getvalue()).decode('utf-8')

    def preprocess_audio(self, file_path: str) -> Dict[str, Any]:
        """Performs resampling and MFCC feature extraction."""
        try:
            # 1. Load original audio
            y_orig, sr_orig = librosa.load(file_path, sr=None)
            
            # 2. Resampling (Standardization)
            y_resampled = librosa.resample(y_orig, orig_sr=sr_orig, target_sr=self.target_sr)
            
            # 3. MFCC Feature Extraction
            mfccs = librosa.feature.mfcc(y=y_resampled, sr=self.target_sr, n_mfcc=13)
            
            return {
                "success": True,
                "original_sr": sr_orig,
                "target_sr": self.target_sr,
                "original_audio_url": self._audio_to_base64_url(y_orig, sr_orig),
                "resampled_audio_url": self._audio_to_base64_url(y_resampled, self.target_sr),
                "original_waveform_base64": self._plot_to_base64(y_orig, sr_orig, "Original Waveform"),
                "resampled_waveform_base64": self._plot_to_base64(y_resampled, self.target_sr, "Resampled Waveform"),
                "mfcc_summary": {
                    "shape": list(mfccs.shape),
                    "mean_mfcc": np.mean(mfccs, axis=1).tolist()[:5] # First 5 mean coefficients
                }
            }
        except Exception as e:
            return {"success": False, "error": f"Audio preprocessing failed: {str(e)}"}

    def augment_audio(self, file_path: str) -> Dict[str, Any]:
        """Performs time stretching, pitch shifting, and noise addition."""
        try:
            y, sr = librosa.load(file_path, sr=self.target_sr)
            
            augmented_audios = []

            # 1. Original (for comparison)
            augmented_audios.append({
                "type": "original",
                "description": "Original Audio",
                "audio_url": self._audio_to_base64_url(y, sr)
            })

            # 2. Time Stretching (0.8x slower)
            y_stretch = librosa.effects.time_stretch(y, rate=0.8)
            augmented_audios.append({
                "type": "time_stretch",
                "description": "Time Stretch (0.8x)",
                "audio_url": self._audio_to_base64_url(y_stretch, sr)
            })
            
            # 3. Pitch Shifting (+2 semitones)
            y_pitch = librosa.effects.pitch_shift(y=y, sr=sr, n_steps=2)
            augmented_audios.append({
                "type": "pitch_shift",
                "description": "Pitch Shift (+2 Semitones)",
                "audio_url": self._audio_to_base64_url(y_pitch, sr)
            })
            
            # 4. Adding White Noise
            noise = np.random.uniform(-0.005, 0.005, y.shape) # Small noise
            y_noise = y + noise
            augmented_audios.append({
                "type": "add_noise",
                "description": "Add White Noise",
                "audio_url": self._audio_to_base64_url(y_noise, sr)
            })
            
            return {
                "success": True,
                "augmented_audios": augmented_audios,
                "total_variations": len(augmented_audios)
            }
        
        except Exception as e:
            return {"success": False, "error": f"Audio augmentation failed: {str(e)}"}