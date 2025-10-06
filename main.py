from fastapi import FastAPI, Request, UploadFile, File, Form
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
import os
import uuid
import json
from typing import Optional
import aiofiles

from text_processor import TextProcessor
from audio_processor import AudioProcessor
from model_processor import ModelProcessor
from image_processor import ImageProcessor

app = FastAPI(title="File Transformation Web App")

# Create necessary directories
os.makedirs("static", exist_ok=True)
os.makedirs("templates", exist_ok=True)
os.makedirs("uploads", exist_ok=True)

# Mount static files
app.mount("/static", StaticFiles(directory="static"), name="static")

# Templates
templates = Jinja2Templates(directory="templates")

# Initialize text processor
text_processor = TextProcessor()
# Initialize image processor
image_processor = ImageProcessor() 
# Initialize audio processor
audio_processor = AudioProcessor()
# Initialize model processor
model_processor = ModelProcessor()
 

@app.get("/", response_class=HTMLResponse)
async def home(request: Request):
    return templates.TemplateResponse("index.html", {"request": request})

@app.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    try:
        # Generate unique filename
        file_id = str(uuid.uuid4())
        file_extension = os.path.splitext(file.filename)[1].lower()
        filename = f"{file_id}{file_extension}"
        file_path = os.path.join("uploads", filename)
        
        # Save file
        async with aiofiles.open(file_path, 'wb') as f:
            content = await file.read()
            await f.write(content)
        
        # Determine file type
        file_type = determine_file_type(file_extension)
        
        return JSONResponse({
            "success": True,
            "file_id": file_id,
            "filename": file.filename,
            "file_type": file_type,
            "file_path": file_path
        })
    
    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.post("/process-text")
async def process_text(file_id: str = Form(...)):
    try:
        # Find the uploaded file
        file_path = None
        for filename in os.listdir("uploads"):
            if filename.startswith(file_id):
                file_path = os.path.join("uploads", filename)
                break
        
        if not file_path or not os.path.exists(file_path):
            return JSONResponse({"success": False, "error": "File not found"}, status_code=404)
        
        # Read and process text
        async with aiofiles.open(file_path, 'r', encoding='utf-8') as f:
            text_content = await f.read()
        
        # Preprocess text
        processed_data = text_processor.preprocess_text(text_content)
        
        return JSONResponse({
            "success": True,
            "original_text": text_content,
            "processed_data": processed_data
        })
    
    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.post("/process-image")
async def process_image(file_id: str = Form(...)):
    """Endpoint to preprocess image files."""
    try:
        file_path = None
        for filename in os.listdir("uploads"):
            if filename.startswith(file_id):
                file_path = os.path.join("uploads", filename)
                break
        
        if not file_path or not os.path.exists(file_path):
            return JSONResponse({"success": False, "error": "File not found"}, status_code=404)
        
        # Process image
        processed_data = image_processor.preprocess_image(file_path)
       
        if processed_data.get("success", True) is False:
             return JSONResponse(processed_data, status_code=500)

        return JSONResponse(processed_data)
    
    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.post("/process-audio")
async def process_audio(file_id: str = Form(...)):
     """Endpoint to preprocess audio files."""
     try:
         file_path = None
         for filename in os.listdir("uploads"):
             if filename.startswith(file_id):
                 file_path = os.path.join("uploads", filename)
                 break
         
         if not file_path or not os.path.exists(file_path):
             return JSONResponse({"success": False, "error": "File not found"}, status_code=404)
         
         # Process audio
         processed_data = audio_processor.preprocess_audio(file_path)
         
         if processed_data.get("success", True) is False:
              return JSONResponse(processed_data, status_code=500)
 
         return JSONResponse(processed_data)
     
     except Exception as e:
         return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.post("/process-model")
async def process_model(file_id: str = Form(...)):
     """Endpoint to preprocess 3D model files."""
     try:
         file_path = None
         for filename in os.listdir("uploads"):
             if filename.startswith(file_id):
                 file_path = os.path.join("uploads", filename)
                 break
         
         if not file_path or not os.path.exists(file_path):
             return JSONResponse({"success": False, "error": "File not found"}, status_code=404)
         
         # Process model
         processed_data = model_processor.preprocess_model(file_path)
         
         if processed_data.get("success", True) is False:
              return JSONResponse(processed_data, status_code=500)
 
         return JSONResponse(processed_data)
     
     except Exception as e:
         return JSONResponse({"success": False, "error": str(e)}, status_code=500)
 
@app.post("/augment-model")
async def augment_model(file_id: str = Form(...)):
     """Endpoint to augment 3D model files."""
     try:
         file_path = None
         for filename in os.listdir("uploads"):
             if filename.startswith(file_id):
                 file_path = os.path.join("uploads", filename)
                 break
         
         if not file_path or not os.path.exists(file_path):
             return JSONResponse({"success": False, "error": "File not found"}, status_code=404)
         
         # Perform data augmentation
         augmented_data = model_processor.augment_model(file_path)
         
         if augmented_data.get("success", True) is False:
              return JSONResponse(augmented_data, status_code=500)
 
         return JSONResponse(augmented_data)
     
     except Exception as e:
         return JSONResponse({"success": False, "error": str(e)}, status_code=500)
 
@app.post("/augment-audio")
async def augment_audio(file_id: str = Form(...)):
     """Endpoint to augment audio files."""
     try:
         file_path = None
         for filename in os.listdir("uploads"):
             if filename.startswith(file_id):
                 file_path = os.path.join("uploads", filename)
                 break
         
         if not file_path or not os.path.exists(file_path):
             return JSONResponse({"success": False, "error": "File not found"}, status_code=404)
         
         # Perform data augmentation
         augmented_data = audio_processor.augment_audio(file_path)
         
         if augmented_data.get("success", True) is False:
              return JSONResponse(augmented_data, status_code=500)
 
         return JSONResponse(augmented_data)
     
     except Exception as e:
         return JSONResponse({"success": False, "error": str(e)}, status_code=500)
 

@app.post("/augment-text")
async def augment_text(file_id: str = Form(...)):
    try:
        # Find the uploaded file
        file_path = None
        for filename in os.listdir("uploads"):
            if filename.startswith(file_id):
                file_path = os.path.join("uploads", filename)
                break
        
        if not file_path or not os.path.exists(file_path):
            return JSONResponse({"success": False, "error": "File not found"}, status_code=404)
        
        # Read text
        async with aiofiles.open(file_path, 'r', encoding='utf-8') as f:
            text_content = await f.read()
        
        # Perform data augmentation
        augmented_data = text_processor.augment_text(text_content)
        
        return JSONResponse({
            "success": True,
            "original_text": text_content,
            "augmented_data": augmented_data
        })
    
    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.post("/augment-image")
async def augment_image(file_id: str = Form(...)):
    """Endpoint to augment image files."""
    try:
        file_path = None
        for filename in os.listdir("uploads"):
            if filename.startswith(file_id):
                file_path = os.path.join("uploads", filename)
                break
        
        if not file_path or not os.path.exists(file_path):
            return JSONResponse({"success": False, "error": "File not found"}, status_code=404)
        
        # Perform data augmentation
        augmented_data = image_processor.augment_image(file_path)
        
        if augmented_data.get("success", True) is False:
             return JSONResponse(augmented_data, status_code=500)

        return JSONResponse(augmented_data)
    
    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)


def determine_file_type(extension: str) -> str:
    """Determine file type based on extension"""
    text_extensions = {'.txt', '.md', '.csv', '.json', '.xml', '.html', '.py', '.js', '.css'}
    image_extensions = {'.jpg', '.jpeg', '.png', '.gif', '.bmp', '.svg', '.webp'}
    audio_extensions = {'.mp3', '.wav', '.ogg', '.flac', '.m4a', '.aac'}
    model_3d_extensions = {'.obj', '.stl', '.ply', '.gltf', '.glb', '.fbx','.off'}
    
    if extension in text_extensions:
        return "text"
    elif extension in image_extensions:
        return "image"
    elif extension in audio_extensions:
        return "audio"
    elif extension in model_3d_extensions:
        return "3d"
    else:
        return "unknown"

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
