import re
import random
import numpy as np
from typing import Dict, List, Any
import nltk
from nltk.corpus import wordnet
from nltk.tokenize import word_tokenize
from sklearn.feature_extraction.text import TfidfVectorizer
import torch
from transformers import AutoTokenizer
from googletrans import Translator

# Download required NLTK data
try:
    nltk.data.find('tokenizers/punkt')
except LookupError:
    nltk.download('punkt')

try:
    nltk.data.find('corpora/wordnet')
except LookupError:
    nltk.download('wordnet')

try:
    nltk.data.find('corpora/stopwords')
except LookupError:
    nltk.download('stopwords')

class TextProcessor:
    def __init__(self):
        self.tokenizer = AutoTokenizer.from_pretrained('bert-base-uncased')
        self.vectorizer = TfidfVectorizer(max_features=1000, stop_words='english')
        self.translator = Translator()
        self.max_length = 512
        
    def preprocess_text(self, text: str) -> Dict[str, Any]:
        """
        Preprocess text by tokenization, padding/truncating, and vector mapping
        """
        try:
            # Clean text
            cleaned_text = self._clean_text(text)
            
            # Tokenization
            tokens = word_tokenize(cleaned_text)
            
            # Convert to BERT tokens
            bert_tokens = self.tokenizer.encode(
                cleaned_text, 
                add_special_tokens=True, 
                max_length=self.max_length, 
                truncation=True, 
                padding='max_length'
            )
            
            # Create TF-IDF vectors
            tfidf_vectors = self.vectorizer.fit_transform([cleaned_text])
            
            # Get attention mask
            attention_mask = [1 if token != 0 else 0 for token in bert_tokens]
            
            return {
                "original_text": text,
                "cleaned_text": cleaned_text,
                "tokens": tokens,
                "bert_tokens": bert_tokens,
                "token_length": len(tokens),
                "bert_token_length": len([t for t in bert_tokens if t != 0]),
                "attention_mask": attention_mask,
                "tfidf_vector": tfidf_vectors.toarray()[0].tolist(),
                "vocabulary_size": len(self.vectorizer.vocabulary_),
                "max_length": self.max_length
            }
            
        except Exception as e:
            return {"error": f"Preprocessing failed: {str(e)}"}
    
    def augment_text(self, text: str) -> Dict[str, Any]:
        """
        Perform data augmentation using synonym replacement, random insertion, and back translation
        """
        try:
            augmented_texts = []
            
            # Original text
            augmented_texts.append({
                "type": "original",
                "text": text,
                "description": "Original text"
            })
            
            # Synonym replacement
            synonym_text = self._synonym_replacement(text)
            if synonym_text != text:
                augmented_texts.append({
                    "type": "synonym_replacement",
                    "text": synonym_text,
                    "description": "Synonym replacement applied"
                })
            
            # Random insertion
            insertion_text = self._random_insertion(text)
            if insertion_text != text:
                augmented_texts.append({
                    "type": "random_insertion",
                    "text": insertion_text,
                    "description": "Random word insertion applied"
                })
            
            # Back translation
            back_translation_text = self._back_translation(text)
            if back_translation_text != text:
                augmented_texts.append({
                    "type": "back_translation",
                    "text": back_translation_text,
                    "description": "Back translation applied (EN->FR->EN)"
                })
            
            return {
                "original_text": text,
                "augmented_texts": augmented_texts,
                "total_variations": len(augmented_texts)
            }
            
        except Exception as e:
            return {"error": f"Data augmentation failed: {str(e)}"}
    
    def _clean_text(self, text: str) -> str:
        """Clean and normalize text"""
        # Remove extra whitespace
        text = re.sub(r'\s+', ' ', text)
        # Remove special characters but keep basic punctuation
        text = re.sub(r'[^\w\s.,!?;:\-\'"]', '', text)
        return text.strip()
    
    def _synonym_replacement(self, text: str, replace_ratio: float = 0.3) -> str:
        """Replace words with synonyms"""
        words = word_tokenize(text)
        new_words = words.copy()
        
        # Get words that can be replaced
        replaceable_words = [word for word in words if word.lower() in wordnet.words()]
        
        if not replaceable_words:
            return text
        
        # Calculate number of words to replace
        num_replacement = max(1, int(len(replaceable_words) * replace_ratio))
        words_to_replace = random.sample(replaceable_words, min(num_replacement, len(replaceable_words)))
        
        for word in words_to_replace:
            synonyms = self._get_synonyms(word)
            if synonyms:
                synonym = random.choice(synonyms)
                new_words = [synonym if w == word else w for w in new_words]
        
        return ' '.join(new_words)
    
    def _get_synonyms(self, word: str) -> List[str]:
        """Get synonyms for a word"""
        synonyms = set()
        for syn in wordnet.synsets(word.lower()):
            for lemma in syn.lemmas():
                synonym = lemma.name().replace('_', ' ').lower()
                if synonym != word.lower():
                    synonyms.add(synonym)
        return list(synonyms)
    
    def _random_insertion(self, text: str, insert_ratio: float = 0.1) -> str:
        """Insert random words into the text"""
        words = word_tokenize(text)
        if len(words) < 2:
            return text
        
        # Calculate number of insertions
        num_insertions = max(1, int(len(words) * insert_ratio))
        
        # Get common words for insertion
        common_words = ['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by']
        
        new_words = words.copy()
        for _ in range(num_insertions):
            if new_words:
                # Choose random position
                position = random.randint(0, len(new_words))
                # Choose random word
                word_to_insert = random.choice(common_words)
                new_words.insert(position, word_to_insert)
        
        return ' '.join(new_words)
    
    def _back_translation(self, text: str) -> str:
        """Perform back translation (English -> French -> English)"""
        try:
            # Translate to French
            french_text = self.translator.translate(text, src='en', dest='fr').text
            
            # Translate back to English
            back_translated = self.translator.translate(french_text, src='fr', dest='en').text
            
            return back_translated
        except Exception as e:
            # If translation fails, return original text
            return text
