let currentFile = null;

// DOM Elements
const fileInput = document.getElementById('fileInput');
const uploadArea = document.getElementById('uploadArea');
const fileInfo = document.getElementById('fileInfo');
const contentSection = document.getElementById('contentSection');
const processingSection = document.getElementById('processingSection'); // Renamed for generic use
const loading = document.getElementById('loading');
const preprocessBtn = document.getElementById('preprocessBtn');
const augmentBtn = document.getElementById('augmentBtn');
const resultsContent = document.getElementById('resultsContent');
const processingResults = document.getElementById('processingResults');

// Event Listeners
fileInput.addEventListener('change', handleFileSelect);
uploadArea.addEventListener('dragover', handleDragOver);
uploadArea.addEventListener('dragleave', handleDragLeave);
uploadArea.addEventListener('drop', handleDrop);

// Debug: Check if functions are loaded
console.log('Script loaded.');
 
// Global debugging function
window.debugCurrentFile = function() {
    console.log('=== DEBUG CURRENT FILE ===');
    console.log('currentFile:', currentFile);
    console.log('currentFile type:', typeof currentFile);
    if (currentFile) {
        console.log('currentFile.fileType:', currentFile.fileType);
        console.log('currentFile.type:', currentFile.type);
        console.log('currentFile.id:', currentFile.id);
        console.log('currentFile.name:', currentFile.name);
    }
    console.log('=========================');
};

// Tooltip functionality
function showTooltip(event, content) {
    // Remove any existing tooltips
    const existingTooltip = document.getElementById('info-tooltip');
    if (existingTooltip) {
        existingTooltip.remove();
    }
    
    // Create tooltip element
    const tooltip = document.createElement('div');
    tooltip.id = 'info-tooltip';
    tooltip.className = 'info-tooltip';
    tooltip.innerHTML = content;
    
    // Position tooltip
    document.body.appendChild(tooltip);
    
    const rect = event.target.getBoundingClientRect();
    const tooltipRect = tooltip.getBoundingClientRect();
    
    // Position to the right of the icon with some offset
    tooltip.style.left = (rect.right + 10) + 'px';
    tooltip.style.top = (rect.top - tooltipRect.height / 2 + rect.height / 2) + 'px';
    
    // Show tooltip with animation
    setTimeout(() => tooltip.classList.add('visible'), 10);
}

function hideTooltip() {
    const tooltip = document.getElementById('info-tooltip');
    if (tooltip) {
        tooltip.remove();
    }
}

// File handling functions
function handleFileSelect(event) {
    console.log('File selected via input');
    const file = event.target.files[0];
    console.log('Selected file:', file);
    if (file) {
        processFile(file);
    }
}

function handleDragOver(event) {
    event.preventDefault();
    uploadArea.classList.add('dragover');
}

function handleDragLeave(event) {
    event.preventDefault();
    uploadArea.classList.remove('dragover');
}

function handleDrop(event) {
    event.preventDefault();
    uploadArea.classList.remove('dragover');
    
    const files = event.dataTransfer.files;
    console.log('File dropped:', files);
    if (files.length > 0) {
        console.log('Processing dropped file:', files[0]);
        processFile(files[0]);
    }
}

async function processFile(file) {
    console.log('=== PROCESS FILE START ===');
    console.log('File to process:', file);
    console.log('File name:', file.name);
    console.log('File type (MIME):', file.type);
    console.log('File size:', file.size);
    
    // Show file info
    showFileInfo(file);
    
    // Upload file to server
    showLoading();
    try {
        const formData = new FormData();
        formData.append('file', file);
        
        console.log('Uploading file to server...');
        const response = await fetch('/upload', {
            method: 'POST',
            body: formData
        });
        
        console.log('Upload response status:', response.status);
        const result = await response.json();
        console.log('Upload response result:', result);
        
        if (result.success) {
            // Create a proper currentFile object with all necessary properties
            currentFile = {
                name: file.name,
                size: file.size,
                type: file.type,
                id: result.file_id,
                fileType: result.file_type  // This is the detected file type from server
            };
            
            console.log('File uploaded successfully:', result);
            console.log('File type detected:', result.file_type);
            console.log('currentFile object created:', currentFile);
            console.log('=== PROCESS FILE END ===');
            
            displayFileContent(file, result.file_type);
        } else {
            console.error('Upload failed:', result.error);
            showError('Failed to upload file: ' + result.error);
        }
    } catch (error) {
        console.error('Upload error:', error);
        showError('Upload failed: ' + error.message);
    } finally {
        hideLoading();
    }
}

function showFileInfo(file) {
    document.getElementById('fileName').textContent = file.name;
    document.getElementById('fileType').textContent = getFileTypeDescription(file.name);
    document.getElementById('fileSize').textContent = formatFileSize(file.size);
    fileInfo.style.display = 'block';
}

function displayFileContent(file, fileType) {
    console.log('displayFileContent called with fileType:', fileType);
    const contentDisplay = document.getElementById('contentDisplay');
    contentSection.style.display = 'block';
    processingSection.style.display = 'none'; // Hide by default
    processingResults.style.display = 'none'; // Clear results
    
    if (fileType === 'text') {
        console.log('Displaying text content');
        displayTextContent(file);
        setupProcessingButtons('text');
        console.log('Text processing section should be visible now');
    } else if (fileType === 'image') {
        displayImageContent(file);
        setupProcessingButtons('image'); 
    } else if (fileType === 'audio') {
        displayAudioContent(file);
        setupProcessingButtons('audio');
    } else if (fileType === '3d') {
        display3DContent(file);
        setupProcessingButtons('3d');
    } else {
        contentDisplay.innerHTML = '<p>Unsupported file type</p>';
    }
}

function setupProcessingButtons(fileType) {
    processingSection.style.display = 'block';
    augmentBtn.style.display = 'none';
    
    if (fileType === 'text') {
        preprocessBtn.innerHTML = '<i class="fas fa-magic"></i> Preprocess Text';
        augmentBtn.innerHTML = '<i class="fas fa-plus-circle"></i> Data Augment & Preprocess';
    } else if (fileType === 'image') {
        preprocessBtn.innerHTML = '<i class="fas fa-ruler-combined"></i> Preprocess Image (Resize & Norm)';
        augmentBtn.innerHTML = '<i class="fas fa-images"></i> Image Augmentation';
    } else if (fileType === 'audio') {
        preprocessBtn.innerHTML = '<i class="fas fa-wave-square"></i> Preprocess Audio (Resample & MFCC)';
        augmentBtn.innerHTML = '<i class="fas fa-volume-up"></i> Audio Augmentation';        
    } else if (fileType === '3d') {
        preprocessBtn.innerHTML = '<i class="fas fa-arrows-alt"></i> Preprocess 3D (Normalize)';
        augmentBtn.innerHTML = '<i class="fas fa-cubes"></i> 3D Model Augmentation';                
    } else {
        processingSection.style.display = 'none';
    }
}

// Generic Button Handlers
function handlePreprocessClick() {
    if (currentFile.fileType === 'text') {
        preprocessText();
    } else if (currentFile.fileType === 'image') {
        preprocessImage();
    } else if (currentFile.fileType === 'audio') {
        preprocessAudio();
    } else if (currentFile.fileType === '3d') {
        preprocessModel();
    }
}
function handleAugmentClick() {
    if (currentFile.fileType === 'text') {
        augmentText();
    } else if (currentFile.fileType === 'image') {
        augmentImage();
    } else if (currentFile.fileType === 'audio') {
        augmentAudio();
    } else if (currentFile.fileType === '3d') {
        augmentModel();
    }
}

function displayTextContent(file) {
    const reader = new FileReader();
    reader.onload = function(e) {
        const content = e.target.result;
        document.getElementById('contentDisplay').innerHTML = `
            <div class="text-content">${escapeHtml(content)}</div>
        `;
    };
    reader.readAsText(file);
}

function displayImageContent(file) {
    const reader = new FileReader();
    reader.onload = function(e) {
        document.getElementById('contentDisplay').innerHTML = `
            <div style="text-align: center;">
                <img src="${e.target.result}" alt="Uploaded image" style="max-width: 100%; max-height: 400px; border-radius: 8px; box-shadow: 0 4px 8px rgba(0,0,0,0.1);">
            </div>
        `;
    };
    reader.readAsDataURL(file);
}

function displayAudioContent(file) {
    const reader = new FileReader();
    reader.onload = function(e) {
        document.getElementById('contentDisplay').innerHTML = `
            <div style="text-align: center;">
                <audio controls style="width: 100%; max-width: 500px;">
                    <source src="${e.target.result}" type="${file.type}">
                    Your browser does not support the audio element.
                </audio>
                <p style="margin-top: 10px; color: #666;">${file.name}</p>
            </div>
        `;
    };
    reader.readAsDataURL(file);
}

function display3DContent(file) {
    // NOTE: True 3D visualization requires complex WebGL libraries (Three.js/Babylon.js), 
    // which is why we only show a placeholder.
    document.getElementById('contentDisplay').innerHTML = `
        <div style="text-align: center; padding: 40px;">
            <i class="fas fa-cube" id="originalModelViewer" style="font-size: 4rem; color: #667eea; margin-bottom: 20px;"></i>
            <h4>3D Model File</h4>
            <p style="color: #666; margin-top: 10px;">${file.name}</p>
            <p style="color: #888; font-size: 0.9rem; margin-top: 5px;">
                <strong>Preview not available.</strong> Please click 'Preprocess 3D' to view the model's raw vertex data.
            </p>
        </div>
    `;
}

// --- PROCESSING FUNCTIONS ---

async function preprocessText() {
    console.log('=== PREPROCESS TEXT CALLED ===');
    console.log('preprocessText called - button clicked!');
    
    if (!currentFile || currentFile.fileType !== 'text') {
        console.error('ERROR: currentFile is null or undefined or not text');
        showError('Please upload a text file first');
        return;
    }
    
    console.log('File validation passed, proceeding with preprocessing...');
    
    showLoading();
    try {
        const formData = new FormData();
        formData.append('file_id', currentFile.id);
        
        console.log('Sending request with file_id:', currentFile.id);
        
        const response = await fetch('/process-text', {
            method: 'POST',
            body: formData
        });
        
        console.log('Response status:', response.status);
        const result = await response.json();
        console.log('Response result:', result);
        
        if (result.success) {
            displayPreprocessingResults(result.processed_data);
            augmentBtn.style.display = 'inline-flex';
        } else {
            showError('Preprocessing failed: ' + result.error);
        }
    } catch (error) {
        console.error('Error in preprocessText:', error);
        showError('Preprocessing failed: ' + error.message);
    } finally {
        hideLoading();
    }
}

async function preprocessModel() {
    if (!currentFile || currentFile.fileType !== '3d') {
        showError('Please upload a 3D file first');
        return;
    }
    
    showLoading();
    try {
        const formData = new FormData();
        formData.append('file_id', currentFile.id);
        
        console.log('Sending 3D model preprocessing request with file_id:', currentFile.id);
        
        const response = await fetch('/process-model', {
            method: 'POST',
            body: formData
        });
        
        const result = await response.json();
        
        if (result.success) {
            console.log('3D preprocessing succeeded', result);
            displayModelPreprocessingResults(result);
            augmentBtn.style.display = 'inline-flex';
        } else {
            console.error('3D preprocessing failed', result);
            showError('Preprocessing failed: ' + result.error);
        }
    } catch (error) {
        console.error('Error in preprocessModel:', error);
        showError('Preprocessing failed: ' + error.message);
    } finally {
        hideLoading();
    }
}

async function preprocessAudio() {
    if (!currentFile || currentFile.fileType !== 'audio') {
        showError('Please upload an audio file first');
        return;
    }
    
    showLoading();
    try {
        const formData = new FormData();
        formData.append('file_id', currentFile.id);
        
        console.log('Sending audio preprocessing request with file_id:', currentFile.id);
        
        const response = await fetch('/process-audio', {
            method: 'POST',
            body: formData
        });
        
        const result = await response.json();
        
        if (result.success) {
            console.log('Audio preprocessing succeeded', result);
            displayAudioPreprocessingResults(result);
            augmentBtn.style.display = 'inline-flex';
        } else {
            showError('Preprocessing failed: ' + result.error);
        }
    } catch (error) {
        console.error('Error in preprocessAudio:', error);
        showError('Preprocessing failed: ' + error.message);
    } finally {
        hideLoading();
    }
}

async function preprocessImage() {
    if (!currentFile || currentFile.fileType !== 'image') {
        showError('Please upload an image file first');
        return;
    }
    
    showLoading();
    try {
        const formData = new FormData();
        formData.append('file_id', currentFile.id);
        
        console.log('Sending image preprocessing request with file_id:', currentFile.id);
        
        const response = await fetch('/process-image', {
            method: 'POST',
            body: formData
        });
        
        const result = await response.json();
        
        if (result.success) {
            console.log('Image preprocessing succeeded', result);
            displayImagePreprocessingResults(result);
            augmentBtn.style.display = 'inline-flex';
        } else {
            showError('Preprocessing failed: ' + result.error);
        }
    } catch (error) {
        console.error('Error in preprocessImage:', error);
        showError('Preprocessing failed: ' + error.message);
    } finally {
        hideLoading();
    }
}

// --- AUGMENTATION FUNCTIONS ---

async function augmentText() {
    if (!currentFile || currentFile.fileType !== 'text') {
        showError('Please upload a text file first');
        return;
    }
    
    showLoading();
    try {
        const formData = new FormData();
        formData.append('file_id', currentFile.id);
        
        const response = await fetch('/augment-text', {
            method: 'POST',
            body: formData
        });
        
        const result = await response.json();
        
        if (result.success) {
            displayAugmentationResults(result.augmented_data);
        } else {
            showError('Data augmentation failed: ' + result.error);
        }
    } catch (error) {
        showError('Data augmentation failed: ' + error.message);
    } finally {
        hideLoading();
    }
}

async function augmentModel() {
    if (!currentFile || currentFile.fileType !== '3d') {
        showError('Please upload a 3D file first');
        return;
    }
    
    showLoading();
    try {
        const formData = new FormData();
        formData.append('file_id', currentFile.id);
        
        const response = await fetch('/augment-model', {
            method: 'POST',
            body: formData
        });
        
        const result = await response.json();
        
        if (result.success) {
            displayModelAugmentationResults(result);
        } else {
            showError('3D Model augmentation failed: ' + result.error);
        }
    } catch (error) {
        showError('3D Model augmentation failed: ' + error.message);
    } finally {
        hideLoading();
    }
}

async function augmentAudio() {
    if (!currentFile || currentFile.fileType !== 'audio') {
        showError('Please upload an audio file first');
        return;
    }
    
    showLoading();
    try {
        const formData = new FormData();
        formData.append('file_id', currentFile.id);
        
        const response = await fetch('/augment-audio', {
            method: 'POST',
            body: formData
        });
        
        const result = await response.json();
        
        if (result.success) {
            displayAudioAugmentationResults(result);
        } else {
            showError('Audio augmentation failed: ' + result.error);
        }
    } catch (error) {
        showError('Audio augmentation failed: ' + error.message);
    } finally {
        hideLoading();
    }
}

async function augmentImage() {
    if (!currentFile || currentFile.fileType !== 'image') {
        showError('Please upload an image file first');
        return;
    }
    
    showLoading();
    try {
        const formData = new FormData();
        formData.append('file_id', currentFile.id);
        
        const response = await fetch('/augment-image', {
            method: 'POST',
            body: formData
        });
        
        const result = await response.json();
        
        if (result.success) {
            displayImageAugmentationResults(result);
        } else {
            showError('Image augmentation failed: ' + result.error);
        }
    } catch (error) {
        showError('Image augmentation failed: ' + error.message);
    } finally {
        hideLoading();
    }
}

// --- DISPLAY RESULT FUNCTIONS ---

function displayPreprocessingResults(data) {
    // Text Preprocessing Results
    processingResults.style.display = 'block';
    
    resultsContent.innerHTML = `
        <div class="preprocessing-results">
            <h5><i class="fas fa-info-circle"></i> Text Preprocessing Results</h5>
            
            <div class="result-section">
                <h6>Original Text<i class="fas fa-info-circle info-icon" 
                    onmouseover="showTooltip(event, 'The raw text file as uploaded by the user, before any processing or cleaning.')" 
                    onmouseout="hideTooltip()"></i>:</h6>
                <div class="text-content" style="max-height: 150px; overflow-y: auto;">${escapeHtml(data.original_text)}</div>
            </div>
            
            <div class="result-section">
                <h6>Cleaned Text<i class="fas fa-info-circle info-icon" 
                    onmouseover="showTooltip(event, 'Text after cleaning and normalization:<br>• Removes extra whitespace<br>• Removes special characters<br>• Standardizes formatting')" 
                    onmouseout="hideTooltip()"></i>:</h6>
                <div class="text-content" style="max-height: 150px; overflow-y: auto;">${escapeHtml(data.cleaned_text)}</div>
            </div>
            
            <div class="result-section">
                <h6>Tokenization<i class="fas fa-info-circle info-icon" 
                    onmouseover="showTooltip(event, 'Breaking text into individual words and subwords:<br>• <strong>Word Tokens:</strong> Traditional word-level tokenization<br>• <strong>BERT Tokens:</strong> Subword tokenization for better handling of unknown words<br>• <strong>Max Length:</strong> Ensures all sequences have the same length')" 
                    onmouseout="hideTooltip()"></i>:</h6>
                <div class="token-display">
                    <strong>Total Tokens:</strong> ${data.token_length}<br>
                    <strong>BERT Tokens:</strong> ${data.bert_token_length}<br>
                    <strong>Max Length:</strong> ${data.max_length}<br>
                    <div style="margin-top: 10px;">
                        <strong>Sample Tokens:</strong>
                        <div style="margin-top: 5px;">
                            ${data.tokens.slice(0, 20).map(token => `<span class="token-item">${escapeHtml(token)}</span>`).join('')}
                            ${data.tokens.length > 20 ? '<span class="token-item">...</span>' : ''}
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="result-section">
                <h6>Vector Information<i class="fas fa-info-circle info-icon" 
                    onmouseover="showTooltip(event, 'Converting text to numerical representations:<br>• <strong>TF-IDF:</strong> Term Frequency-Inverse Document Frequency vectors<br>• <strong>Vocabulary Size:</strong> Number of unique words in the document<br>• <strong>Vector Values:</strong> Numerical weights representing word importance')" 
                    onmouseout="hideTooltip()"></i>:</h6>
                <div class="token-display">
                    <strong>Vocabulary Size:</strong> ${data.vocabulary_size}<br>
                    <strong>TF-IDF Vector Length:</strong> ${data.tfidf_vector.length}<br>
                    <strong>Sample Vector Values:</strong> [${data.tfidf_vector.slice(0, 10).map(v => v.toFixed(4)).join(', ')}...]
                </div>
            </div>
        </div>
    `;
    
}

function displayImagePreprocessingResults(data) {
    // Image Preprocessing Results
    processingResults.style.display = 'block';
    
    resultsContent.innerHTML = `
        <div class="preprocessing-results">
            <h5><i class="fas fa-ruler-combined"></i> Image Preprocessing Results</h5>
            
            <div class="result-section">
                <h6>Original Image<i class="fas fa-info-circle info-icon" 
                    onmouseover="showTooltip(event, 'The raw image file as uploaded by the user.')" 
                    onmouseout="hideTooltip()"></i>:</h6>
                <div class="text-content" style="max-height: 250px; text-align: center;">
                    <img src="data:image/jpeg;base64,${data.original_img_base64}" alt="Original Image" style="max-height: 200px; max-width: 100%; border-radius: 6px;">
                </div>
            </div>
            
            <div class="result-section">
                <h6>Preprocessed Image<i class="fas fa-info-circle info-icon" 
                    onmouseover="showTooltip(event, 'Image after preprocessing:<br>• <strong>Resized:</strong> To a uniform size (${data.info.target_size.join('x')})<br>• <strong>Normalized:</strong> Pixel values scaled to [0.0, 1.0] range')" 
                    onmouseout="hideTooltip()"></i>:</h6>
                <div class="text-content" style="max-height: 250px; text-align: center;">
                    <img src="data:image/jpeg;base64,${data.processed_img_base64}" alt="Preprocessed Image" style="max-height: 200px; max-width: 100%; border-radius: 6px;">
                </div>
            </div>

            <div class="result-section">
                <h6>Preprocessing Info:</h6>
                <div class="token-display">
                    <strong>Original Size:</strong> ${data.info.original_size.join('x')}<br>
                    <strong>Target Size:</strong> ${data.info.target_size.join('x')}<br>
                    <strong>Normalization:</strong> ${data.info.normalization_range}
                </div>
            </div>
        </div>
    `;
}


function displayModelPreprocessingResults(data) {
    // 3D Model Preprocessing Results
    processingResults.style.display = 'block';

    const modelContent = atob(data.processed_model_base64);
    
    resultsContent.innerHTML = `
        <div class="preprocessing-results">
            <h5><i class="fas fa-arrows-alt"></i> 3D Model Preprocessing Results</h5>
            
            <div class="result-section">
                <h6>Model Preview<i class="fas fa-info-circle info-icon" 
                    onmouseover="showTooltip(event, '2D Wireframe Projection: A visual representation of the model before and after normalization.')" 
                    onmouseout="hideTooltip()"></i>:</h6>
                <div style="display: flex; justify-content: space-around; gap: 20px;">
                    <div style="text-align: center;">
                        <img src="data:image/jpeg;base64,${data.original_image_base64}" alt="Original Preview" style="max-width: 100%; height: auto; border-radius: 4px; border: 1px solid #ccc;">
                        <p style="font-size: 0.8em; margin-top: 5px;">Original Model</p>
                    </div>
                    <div style="text-align: center;">
                        <img src="data:image/jpeg;base64,${data.processed_image_base64}" alt="Processed Preview" style="max-width: 100%; height: auto; border-radius: 4px; border: 1px solid #667eea;">
                        <p style="font-size: 0.8em; margin-top: 5px;">Normalized Model</p>
                    </div>
                </div>
            </div>
            
            <div class="result-section">
                <h6>Normalization Info<i class="fas fa-info-circle info-icon" 
                    onmouseover="showTooltip(event, 'Preprocessing normalizes the model for consistent training:<br>• <strong>Centering:</strong> Moves the model center to the origin (0, 0, 0)<br>• <strong>Scaling:</strong> Resizes the model to fit within a unit sphere (max extent is 1)')" 
                    onmouseout="hideTooltip()"></i>:</h6>
                <div class="token-display">
                    <strong>Vertices:</strong> ${data.original_info.vertices}<br>
                    <strong>Faces:</strong> ${data.original_info.faces}<br>
                    <strong>Original Centroid:</strong> [${data.original_info.centroid.map(v => v.toFixed(4)).join(', ')}]<br>
                    <strong>Original Extents (Max):</strong> ${data.original_info.extents.map(v => v.toFixed(4)).join(', ')}<br>
                    <strong>New Centroid (Centered):</strong> [${data.processed_info.new_centroid.map(v => v.toFixed(4)).join(', ')}]<br>
                    <strong>Scale Factor Used (Unit Sphere):</strong> ${data.processed_info.scale_factor_used.toFixed(6)}
                </div>
            </div>

            <div class="result-section">
                <h6>Normalized Model Data (OFF Format)<i class="fas fa-info-circle info-icon" 
                    onmouseover="showTooltip(event, 'The file contents after centering to origin and scaling to fit a unit sphere (max extent is 1). Observe changes to vertex coordinates.')" 
                    onmouseout="hideTooltip()"></i>:</h6>
                <div class="text-content" style="max-height: 300px; overflow-y: auto;">
                    ${escapeHtml(modelContent)}
                </div>
            </div>
        </div>
    `;
}

function displayAudioPreprocessingResults(data) {
    // Audio Preprocessing Results
    processingResults.style.display = 'block';
    
    resultsContent.innerHTML = `
        <div class="preprocessing-results">
            <h5><i class="fas fa-wave-square"></i> Audio Preprocessing Results</h5>
            
            <div class="result-section">
                <h6>Original Audio & Waveform<i class="fas fa-info-circle info-icon" 
                    onmouseover="showTooltip(event, 'The original audio file as uploaded.')" 
                    onmouseout="hideTooltip()"></i>:</h6>
                <div style="text-align: center; margin-bottom: 15px;">
                    <audio controls style="width: 80%; max-width: 400px;"></audio>
                </div>
                <div class="text-content" style="max-height: 250px; text-align: center; background: white; padding: 10px;">
                    <img src="data:image/jpeg;base64,${data.original_waveform_base64}" alt="Original Waveform" style="max-width: 100%; height: auto; border-radius: 4px;">
                </div>
            </div>
            
            <div class="result-section">
                <h6>Preprocessed Audio & Waveform<i class="fas fa-info-circle info-icon" 
                    onmouseover="showTooltip(event, 'Audio after preprocessing:<br>• <strong>Resampling:</strong> Standardized to ${data.target_sr} Hz for consistency.<br>• <strong>MFCC Extraction:</strong> Raw audio converted to Mel-Frequency Cepstral Coefficients.')" 
                    onmouseout="hideTooltip()"></i>:</h6>
                <div style="text-align: center; margin-bottom: 15px;">
                    <audio controls style="width: 80%; max-width: 400px;"></audio>
                </div>
                <div class="text-content" style="max-height: 250px; text-align: center; background: white; padding: 10px;">
                    <img src="data:image/jpeg;base64,${data.resampled_waveform_base64}" alt="Resampled Waveform" style="max-width: 100%; height: auto; border-radius: 4px;">
                </div>
            </div>

            <div class="result-section">
                <h6>Feature (MFCC) & Sampling Info:</h6>
                <div class="token-display">
                    <strong>Original Sample Rate (Hz):</strong> ${data.original_sr}<br>
                    <strong>Standard Sample Rate (Hz):</strong> ${data.target_sr}<br>
                    <strong>MFCC Features Shape:</strong> [${data.mfcc_summary.shape.join(', ')}]<br>
                    <strong>Mean MFCCs (first 5):</strong> [${data.mfcc_summary.mean_mfcc.map(v => v.toFixed(4)).join(', ')}...]
                </div>
            </div>
        </div>
    `;
    // Inject audio sources dynamically after setting innerHTML
    resultsContent.querySelectorAll('audio')[0].src = data.original_audio_url;
    resultsContent.querySelectorAll('audio')[1].src = data.resampled_audio_url;
}

function displayAugmentationResults(data) {
    // Text Augmentation Results
    processingResults.style.display = 'block'; 
    
    let augmentationHtml = `
        <div class="augmentation-results">
            <h5><i class="fas fa-magic"></i> Data Augmentation Results<i class="fas fa-info-circle info-icon" 
                onmouseover="showTooltip(event, 'Data augmentation creates variations of your text to increase dataset diversity:<br>• <strong>Synonym Replacement:</strong> Replaces words with their synonyms<br>• <strong>Random Insertion:</strong> Adds common words at random positions<br>• <strong>Back Translation:</strong> Translates text through another language and back')" 
                onmouseout="hideTooltip()"></i></h5>
            <p><strong>Total Variations Generated:</strong> ${data.total_variations}</p>
            
            <div class="augmentation-results">
    `;
    
    data.augmented_texts.forEach((item, index) => {
        const icon = getAugmentationIcon(item.type);
        let tooltipContent = '';
        
        switch(item.type) {
            case 'original':
                tooltipContent = 'The original text file without any modifications.';
                break;
            case 'synonym_replacement':
                tooltipContent = 'Replaces words with their synonyms using WordNet database to create semantically similar text variations.';
                break;
            case 'random_insertion':
                tooltipContent = 'Inserts common words at random positions in the text to create slightly longer variations.';
                break;
            case 'back_translation':
                tooltipContent = 'Translates text to French and then back to English, creating paraphrased versions with different wording.';
                break;
            default:
                tooltipContent = 'An augmented version of the original text.';
        }
        
        augmentationHtml += `
            <div class="augmentation-item">
                <div class="augmentation-header">
                    ${icon}
                    ${item.description}<i class="fas fa-info-circle info-icon" 
                    onmouseover="showTooltip(event, '${tooltipContent}')" 
                    onmouseout="hideTooltip()"></i>
                </div>
                <div class="augmentation-text">${escapeHtml(item.text)}</div>
            </div>
        `;
    });
    
    augmentationHtml += `
            </div>
        </div>
    `;
    
    resultsContent.innerHTML = augmentationHtml;
}

function displayImageAugmentationResults(data) {
    // Image Augmentation Results
    processingResults.style.display = 'block';

    let augmentationHtml = `
        <div class="image-augmentation-results">
            <h5><i class="fas fa-images"></i> Image Augmentation Results<i class="fas fa-info-circle info-icon" 
                onmouseover="showTooltip(event, 'Data augmentation creates variations of your image to increase dataset diversity.')" 
                onmouseout="hideTooltip()"></i></h5>
            <p><strong>Total Variations Generated:</strong> ${data.total_variations}</p>
            
            <div class="augmentation-grid">
    `;
    
    data.augmented_images.forEach((item, index) => {
        const icon = getAugmentationIcon(item.type);
        let tooltipContent = '';
        
        switch(item.type) {
            case 'original':
                tooltipContent = 'The original image, resized to the target size for direct comparison.';
                break;
            case 'random_flip':
                tooltipContent = 'The image has been flipped horizontally to create a new perspective.';
                break;
            case 'random_rotation':
                tooltipContent = 'The image has been rotated by 45 degrees.';
                break;
            case 'color_jitter':
                tooltipContent = 'Randomly changes the brightness, contrast, and saturation of the image.';
                break;
            default:
                tooltipContent = 'An augmented version of the original image.';
        }
        
        augmentationHtml += `
            <div class="augmentation-item">
                <div class="augmentation-header">${icon} ${item.description}<i class="fas fa-info-circle info-icon" onmouseover="showTooltip(event, '${tooltipContent}')" onmouseout="hideTooltip()"></i></div>
                <div class="augmentation-image-container"><img src="data:image/jpeg;base64,${item.img_base64}" alt="${item.description}" class="augmented-image"></div>
            </div>
        `;
    });
    
    augmentationHtml += `</div></div>`;
    
    resultsContent.innerHTML = augmentationHtml;
}

function displayModelAugmentationResults(data) {
    // 3D Model Augmentation Results
    processingResults.style.display = 'block';

    let augmentationHtml = `
        <div class="image-augmentation-results">
            <h5><i class="fas fa-cubes"></i> 3D Model Augmentation Results<i class="fas fa-info-circle info-icon" 
                onmouseover="showTooltip(event, '3D augmentation creates variations through geometric transformations.')" 
                onmouseout="hideTooltip()"></i></h5>
            <p><strong>Total Variations Generated:</strong> ${data.total_variations}</p>
            
            <div class="augmentation-grid">
    `;
    
    data.augmented_models.forEach((item, index) => {
        const icon = getAugmentationIcon(item.type);
        const modelContent = escapeHtml(atob(item.model_base64));
        let tooltipContent = '';

        switch(item.type) {
            case 'original':
                tooltipContent = 'The normalized model (centered and scaled) for comparison.';
                break;
            case 'random_rotation_3d':
                tooltipContent = 'The model vertices have been randomly rotated (max 45°).';
                break;
            case 'random_scaling_3d':
                tooltipContent = 'The model size has been randomly scaled (0.8x to 1.2x).';
                break;
            case 'add_noise_3d':
                tooltipContent = 'Small, random Gaussian noise has been added to each vertex position.';
                break;
            default:
                tooltipContent = 'An augmented version of the 3D model.';
        }
        
        augmentationHtml += `
            <div class="augmentation-item">
                <div class="augmentation-header">${icon} ${item.description}<i class="fas fa-info-circle info-icon" onmouseover="showTooltip(event, '${tooltipContent}')" onmouseout="hideTooltip()"></i></div>
                
                <div class="augmentation-image-container" style="text-align: center;">
                    <img src="data:image/jpeg;base64,${item.image_base64}" alt="${item.description}" class="augmented-image" style="max-width: 150px;">
                    <p style="font-size: 0.8em; margin-top: 5px;">2D Wireframe Preview</p>
                </div>

                <div class="augmentation-text" style="max-height: 100px; overflow-y: auto; margin-top: 10px;">
                    ${modelContent.substring(0, 500)}... 
                    <p style="font-size: 0.8em; color: #667eea; margin-top: 5px;">(Showing start of raw OFF data)</p>
                </div>
            </div>
        `;
    });
    
    augmentationHtml += `</div></div>`;
    
    resultsContent.innerHTML = augmentationHtml;
}

function displayAudioAugmentationResults(data) {
    // Audio Augmentation Results
    processingResults.style.display = 'block';

    let augmentationHtml = `
        <div class="image-augmentation-results">
            <h5><i class="fas fa-volume-up"></i> Audio Augmentation Results<i class="fas fa-info-circle info-icon" 
                onmouseover="showTooltip(event, 'Audio data augmentation creates variations by manipulating time, pitch, and noise.')" 
                onmouseout="hideTooltip()"></i></h5>
            <p><strong>Total Variations Generated:</strong> ${data.total_variations}</p>
            
            <div class="augmentation-grid">
    `;
    
    data.augmented_audios.forEach((item, index) => {
        const icon = getAugmentationIcon(item.type);
        let tooltipContent = '';
        
        switch(item.type) {
            case 'original':
                tooltipContent = 'The original audio file, resampled to the standard rate.';
                break;
            case 'time_stretch':
                tooltipContent = 'The audio has been stretched/slowed down (rate 0.8).';
                break;
            case 'pitch_shift':
                tooltipContent = 'The pitch has been shifted up by 2 semitones.';
                break;
            case 'add_noise':
                tooltipContent = 'A small amount of white noise was added to the audio.';
                break;
            default:
                tooltipContent = 'An augmented version of the original audio.';
        }
        
        augmentationHtml += `
            <div class="augmentation-item">
                <div class="augmentation-header">${icon} ${item.description}<i class="fas fa-info-circle info-icon" onmouseover="showTooltip(event, '${tooltipContent}')" onmouseout="hideTooltip()"></i></div>
                <div class="augmentation-image-container">
                    <audio controls src="${item.audio_url}" style="width: 100%;"></audio>
                </div>
            </div>
        `;
    });
    
    augmentationHtml += `</div></div>`;
    
    resultsContent.innerHTML = augmentationHtml;
}


function getAugmentationIcon(type) {
    switch(type) {
        case 'original': return '<i class="fas fa-file-alt"></i>';
        case 'synonym_replacement': return '<i class="fas fa-exchange-alt"></i>';
        case 'random_insertion': return '<i class="fas fa-plus"></i>';
        case 'back_translation': return '<i class="fas fa-language"></i>';
        case 'random_flip': return '<i class="fas fa-arrows-alt-h"></i>';
        case 'random_rotation': return '<i class="fas fa-redo-alt"></i>';
        case 'color_jitter': return '<i class="fas fa-palette"></i>';
        // Audio
        case 'time_stretch': return '<i class="fas fa-arrows-alt-h"></i>';
        case 'pitch_shift': return '<i class="fas fa-level-up-alt"></i>';
        case 'add_noise': return '<i class="fas fa-volume-down"></i>';
        // 3D Model
        case 'random_rotation_3d': return '<i class="fas fa-sync"></i>';
        case 'random_scaling_3d': return '<i class="fas fa-expand-alt"></i>';
        case 'add_noise_3d': return '<i class="fas fa-podcast"></i>';
        default: return '<i class="fas fa-cog"></i>';
    }
}

function removeFile() {
    currentFile = null;
    fileInfo.style.display = 'none';
    contentSection.style.display = 'none';
    processingSection.style.display = 'none';
    processingResults.style.display = 'none'; 
    fileInput.value = '';
}

function showLoading() {
    loading.style.display = 'flex';
}

function hideLoading() {
    loading.style.display = 'none';
}

function showError(message) {
    alert('Error: ' + message);
}

// Utility functions
function getFileTypeDescription(filename) {
    const extension = filename.split('.').pop().toLowerCase();
    
    const typeMap = {
        'txt': 'Text File',
        'md': 'Markdown File',
        'csv': 'CSV File',
        'json': 'JSON File',
        'xml': 'XML File',
        'html': 'HTML File',
        'py': 'Python Script',
        'js': 'JavaScript File',
        'css': 'CSS File',
        'jpg': 'JPEG Image',
        'jpeg': 'JPEG Image',
        'png': 'PNG Image',
        'gif': 'GIF Image',
        'bmp': 'Bitmap Image',
        'svg': 'SVG Image',
        'webp': 'WebP Image',
        'mp3': 'MP3 Audio',
        'wav': 'WAV Audio',
        'ogg': 'OGG Audio',
        'flac': 'FLAC Audio',
        'm4a': 'M4A Audio',
        'aac': 'AAC Audio',
        'obj': 'OBJ 3D Model',
        'stl': 'STL 3D Model',
        'ply': 'PLY 3D Model',
        'gltf': 'glTF 3D Model',
        'glb': 'GLB 3D Model',
        'fbx': 'FBX 3D Model',
        'off': 'OFF 3D Model' // Added .off file extension
    };
    
    return typeMap[extension] || 'Unknown File Type';
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}