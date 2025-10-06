import numpy as np
import trimesh
import io
import base64
import matplotlib.pyplot as plt
from typing import Dict, Any

class ModelProcessor:
    """
    Handles preprocessing and augmentation for 3D model files (using trimesh).
    """
    def __init__(self):
        pass

    def _mesh_to_base64_off(self, mesh: trimesh.Trimesh) -> str:
        """Converts a trimesh object to a Base64 encoded OFF file string for display (as content)."""
        buffer = io.BytesIO()
        # Ensure mesh is watertight for consistent export, though not always necessary for OFF
        mesh.export(file_obj=buffer, file_type='off')
        return base64.b64encode(buffer.getvalue()).decode('utf-8')

    def _mesh_to_base64_image(self, mesh: trimesh.Trimesh, title: str) -> str:
        """Generates a 2D projection (wireframe) of the mesh and returns it as a Base64 JPEG string."""
        
        # Normalize mesh before plotting for consistent viewing scale
        mesh_viz = mesh.copy()
        mesh_viz.apply_translation(-mesh_viz.centroid)
        if mesh_viz.extents.max() > 0:
            mesh_viz.apply_scale(1.0 / mesh_viz.extents.max())
        
        fig = plt.figure(figsize=(5, 5), frameon=False)
        ax = fig.add_subplot(111, projection='3d')
        
        # Display the wireframe (edges) of the mesh
        edges = mesh_viz.edges_unique
        vertices = mesh_viz.vertices
        
        # Select a consistent viewing angle (isometric view)
        ax.view_init(elev=20, azim=45) 

        # Plot vertices (optional)
        # ax.scatter(vertices[:, 0], vertices[:, 1], vertices[:, 2], marker='o', s=1, color='blue')
        
        # Plot edges (wireframe)
        for i in range(len(edges)):
            v0 = vertices[edges[i][0]]
            v1 = vertices[edges[i][1]]
            ax.plot([v0[0], v1[0]], [v0[1], v1[1]], [v0[2], v1[2]], color='#667eea', linewidth=0.5)

        # Set limits for consistent plotting area (unit sphere)
        max_range = 1.1 # slightly larger than 1.0 after normalization
        ax.set_xlim([-max_range, max_range])
        ax.set_ylim([-max_range, max_range])
        ax.set_zlim([-max_range, max_range])
        
        ax.set_title(title, color='#333')
        ax.axis('off') # Remove axis ticks and labels
        
        # Save plot to buffer
        buffer = io.BytesIO()
        plt.tight_layout()
        plt.savefig(buffer, format='jpeg', bbox_inches='tight', pad_inches=0.1)
        plt.close(fig) # Close figure to free memory
        
        return base64.b64encode(buffer.getvalue()).decode('utf-8')


    def preprocess_model(self, file_path: str) -> Dict[str, Any]:
        """Performs centering and scaling to a unit sphere."""
        try:
            # 1. Load the original mesh
            mesh_orig = trimesh.load_mesh(file_path, validate=True)
            if mesh_orig is None:
                raise ValueError("Could not load 3D mesh.")

            # 2. Centering and Scaling (Normalization)
            mesh_proc = mesh_orig.copy()
            # Centering: shift mesh so its center is at the origin
            mesh_proc.apply_translation(-mesh_proc.centroid)
            # Scaling to Unit Sphere: scale by the maximum extent (radius of circumscribed sphere)
            scale_factor = 1.0 / mesh_proc.extents.max()
            mesh_proc.apply_scale(scale_factor)

            return {
                "success": True,
                "original_info": {
                    "vertices": len(mesh_orig.vertices),
                    "faces": len(mesh_orig.faces),
                    "centroid": mesh_orig.centroid.tolist(),
                    "extents": mesh_orig.extents.tolist(),
                },
                "processed_info": {
                    "new_centroid": mesh_proc.centroid.tolist(),
                    "scale_factor_used": scale_factor,
                },
                "processed_model_base64": self._mesh_to_base64_off(mesh_proc),
                "original_image_base64": self._mesh_to_base64_image(mesh_orig, "Original Model Preview"), # NEW
                "processed_image_base64": self._mesh_to_base64_image(mesh_proc, "Normalized Model Preview") # NEW
            }
        except Exception as e:
            return {"success": False, "error": f"Model preprocessing failed: {str(e)}"}

    def augment_model(self, file_path: str) -> Dict[str, Any]:
        """Performs random rotation, scaling, and adding noise."""
        try:
            mesh = trimesh.load_mesh(file_path, validate=True)
            if mesh is None:
                raise ValueError("Could not load 3D mesh.")
                
            # Normalize the mesh first for consistent augmentation input
            mesh.apply_translation(-mesh.centroid)
            mesh.apply_scale(1.0 / mesh.extents.max())
            
            augmented_models = []

            # 1. Original (Normalized for comparison)
            augmented_models.append({
                "type": "original",
                "description": "Original Model (Normalized)",
                "model_base64": self._mesh_to_base64_off(mesh),
                "image_base64": self._mesh_to_base64_image(mesh, "Normalized")
            })

            # 2. Random Rotation (e.g., around Z-axis)
            mesh_rot = mesh.copy()
            angle = np.random.uniform(-np.pi/4, np.pi/4) # Rotate up to 45 degrees
            transform = trimesh.transformations.rotation_matrix(angle, [0, 0, 1])
            mesh_rot.apply_transform(transform)
            augmented_models.append({
                "type": "random_rotation_3d",
                "description": "Random Rotation (45° max)",
                "model_base64": self._mesh_to_base64_off(mesh_rot),
                "image_base64": self._mesh_to_base64_image(mesh_rot, "Rotation")
            })
            
            # 3. Random Scaling
            mesh_scale = mesh.copy()
            scale_factor = np.random.uniform(0.8, 1.2)
            mesh_scale.apply_scale(scale_factor)
            augmented_models.append({
                "type": "random_scaling_3d",
                "description": "Random Scaling (0.8x to 1.2x)",
                "model_base64": self._mesh_to_base64_off(mesh_scale),
                "image_base64": self._mesh_to_base64_image(mesh_scale, "Scaling")
            })

            # 4. Vertex Noise
            mesh_noise = mesh.copy()
            # Add small noise to vertices (0.01 is small relative to unit sphere radius 1)
            noise = np.random.normal(0, 0.01, mesh_noise.vertices.shape) 
            mesh_noise.vertices += noise
            augmented_models.append({
                "type": "add_noise_3d",
                "description": "Add Vertex Noise",
                "model_base64": self._mesh_to_base64_off(mesh_noise),
                "image_base64": self._mesh_to_base64_image(mesh_noise, "Noise")
            })
            
            return {
                "success": True,
                "augmented_models": augmented_models,
                "total_variations": len(augmented_models)
            }
        
        except Exception as e:
            return {"success": False, "error": f"Model augmentation failed: {str(e)}"}