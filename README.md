# File Transformation Web App

A modern web application built with FastAPI for transforming text, image, audio, and 3D files using AI-powered processing.

## Features

### Current Implementation
- **File Upload**: Support for text, image, audio, and 3D files
- **Text Processing**: 
  - Preprocessing (tokenization, padding/truncating, vector mapping)
  - Data augmentation (synonym replacement, random insertion, back translation)
- **Modern UI**: Responsive design with drag-and-drop file upload

### Supported File Types
- **Text**: .txt, .md, .csv, .json, .xml, .html, .py, .js, .css
- **Images**: .jpg, .jpeg, .png, .gif, .bmp, .svg, .webp
- **Audio**: .mp3, .wav, .ogg, .flac, .m4a, .aac
- **3D Models**: .obj, .stl, .ply, .gltf, .glb, .fbx

## Installation

1. **Clone or navigate to the project directory**
2. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

3. **Run the application**:
   ```bash
   python main.py
   ```

4. **Open your browser** and go to `http://localhost:8000`

## Usage

### Text File Processing

1. **Upload a text file** using the drag-and-drop area or file browser
2. **View the content** in the content display section
3. **Click "Preprocess Text"** to:
   - Tokenize the text
   - Apply padding/truncating for equal sequence lengths
   - Map tokens to vectors using BERT and TF-IDF
4. **Click "Data Augment & Preprocess"** to:
   - Apply synonym replacement
   - Perform random word insertion
   - Execute back translation (English → French → English)
   - Display all variations

### Technical Details

#### Text Preprocessing
- **Tokenization**: Uses NLTK for word tokenization and BERT tokenizer for subword tokenization
- **Padding/Truncating**: Ensures sequences are of equal length (max 512 tokens)
- **Vector Mapping**: Creates TF-IDF vectors and BERT token embeddings

#### Data Augmentation
- **Synonym Replacement**: Replaces words with WordNet synonyms
- **Random Insertion**: Inserts common words at random positions
- **Back Translation**: Translates text through French and back to English

## Project Structure

```
├── main.py                 # FastAPI application
├── text_processor.py       # Text processing logic
├── requirements.txt        # Python dependencies
├── templates/
│   └── index.html         # Main HTML template
├── static/
│   ├── style.css          # CSS styles
│   └── script.js          # Frontend JavaScript
└── uploads/               # Uploaded files directory (created automatically)
```

## Dependencies

- **FastAPI**: Web framework
- **NLTK**: Natural language processing
- **Transformers**: BERT tokenizer
- **scikit-learn**: TF-IDF vectorization
- **googletrans**: Translation services
- **torch**: PyTorch for tensor operations

## Future Enhancements

This is the first layer implementation. Future layers will include:
- Image processing and transformation
- Audio processing and transformation
- 3D file visualization and processing
- Advanced AI models integration
