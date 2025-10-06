import os
from io import BytesIO
from typing import Dict, Any, List
from PIL import Image
import base64

import torch
import torchvision.transforms as T

class ImageProcessor:
    """
    Handles preprocessing and augmentation for image files.
    """
    def __init__(self, target_size: int = 256):
        self.target_size = target_size
        
        # Define Preprocessing Transforms (Resize and Normalize)
        self.preprocess_transform = T.Compose([
            T.Resize((self.target_size, self.target_size)), # Resizing
            T.ToTensor(),                                    # Converts to tensor and scales to [0.0, 1.0] (Normalization)
        ])
        
        # Define Augmentation Transforms
        self.augmentation_transforms = {
            "random_flip": T.RandomHorizontalFlip(p=1.0),
            "random_rotation": T.RandomRotation(degrees=(45, 45)), # Rotate by 45 degrees
            "color_jitter": T.ColorJitter(brightness=0.5, contrast=0.5, saturation=0.5, hue=0.1)
        }

    def _img_to_base64(self, img: Image.Image) -> str:
        """Converts a PIL Image object to a Base64 string."""
        buffered = BytesIO()
        # Save as JPEG for compression and wide browser support
        img.save(buffered, format="JPEG")
        return base64.b64encode(buffered.getvalue()).decode("utf-8")

    def _tensor_to_base64(self, tensor: torch.Tensor) -> str:
        """Converts a normalized tensor to a PIL Image and then to Base64."""
        # Convert tensor [C, H, W] to PIL Image (undo normalization [0.0, 1.0] -> [0, 255])
        to_pil = T.ToPILImage()
        img = to_pil(tensor)
        return self._img_to_base64(img)

    def preprocess_image(self, file_path: str) -> Dict[str, Any]:
        """Performs resizing and normalization."""
        try:
            original_img = Image.open(file_path).convert("RGB")
            
            # Apply preprocessing transform (converts to tensor)
            preprocessed_tensor = self.preprocess_transform(original_img)
            
            return {
                "success": True,
                "original_img_base64": self._img_to_base64(original_img),
                "processed_img_base64": self._tensor_to_base64(preprocessed_tensor),
                "info": {
                    "original_size": original_img.size,
                    "target_size": (self.target_size, self.target_size),
                    "normalization_range": "[0.0, 1.0]"
                }
            }
        except Exception as e:
            return {"success": False, "error": f"Image preprocessing failed: {str(e)}"}

    def augment_image(self, file_path: str) -> Dict[str, Any]:
        """Performs image data augmentation."""
        try:
            original_img = Image.open(file_path).convert("RGB")
            
            # 1. Resize the original image first for consistent augmentation input
            resized_img = T.Resize((self.target_size, self.target_size))(original_img)
            
            augmented_images = []
            
            # Original Image (Resized for comparison)
            augmented_images.append({
                "type": "original",
                "description": "Original Image (Resized for Comparison)",
                "img_base64": self._img_to_base64(resized_img)
            })

            # Apply all augmentations
            for type, transform in self.augmentation_transforms.items():
                augmented_img = transform(resized_img)
                augmented_images.append({
                    "type": type,
                    "description": type.replace('_', ' ').title(),
                    "img_base64": self._img_to_base64(augmented_img)
                })

            return {
                "success": True,
                "augmented_images": augmented_images,
                "total_variations": len(augmented_images)
            }
        
        except Exception as e:
            return {"success": False, "error": f"Image augmentation failed: {str(e)}"}