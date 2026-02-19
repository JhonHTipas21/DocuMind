"""
DocuMind — Vector Store Service (FAISS + Sentence Transformers)

Manages document embeddings for semantic search. Each document's
paragraphs are embedded individually, enabling paragraph-level
search granularity.
"""

import json
import logging
import os
from pathlib import Path
from typing import Optional

import numpy as np
from django.conf import settings

logger = logging.getLogger(__name__)

# Lazy-loaded globals
_model = None
_index = None
_metadata: list[dict] = []

METADATA_FILE = "metadata.json"


def _get_embedding_model():
    """Lazy-load the sentence transformer model."""
    global _model
    if _model is None:
        from sentence_transformers import SentenceTransformer
        model_name = getattr(settings, 'EMBEDDING_MODEL', 'all-MiniLM-L6-v2')
        _model = SentenceTransformer(model_name)
        logger.info("Loaded embedding model: %s", model_name)
    return _model


def _get_index_path() -> Path:
    """Get the FAISS index directory path, creating it if needed."""
    index_path = Path(getattr(settings, 'FAISS_INDEX_PATH', 'faiss_index'))
    index_path.mkdir(parents=True, exist_ok=True)
    return index_path


def _load_index():
    """Load the FAISS index and metadata from disk."""
    global _index, _metadata
    import faiss

    index_path = _get_index_path()
    index_file = index_path / "index.faiss"
    metadata_file = index_path / METADATA_FILE

    if index_file.exists() and metadata_file.exists():
        _index = faiss.read_index(str(index_file))
        with open(metadata_file, 'r', encoding='utf-8') as f:
            _metadata = json.load(f)
        logger.info("Loaded FAISS index with %d vectors", _index.ntotal)
    else:
        # Create a new empty index
        model = _get_embedding_model()
        dim = model.get_sentence_embedding_dimension()
        _index = faiss.IndexFlatIP(dim)  # Inner product (cosine similarity with normalized vectors)
        _metadata = []
        logger.info("Created new FAISS index with dimension %d", dim)


def _save_index():
    """Persist the FAISS index and metadata to disk."""
    import faiss

    index_path = _get_index_path()

    if _index is not None:
        faiss.write_index(_index, str(index_path / "index.faiss"))
        with open(index_path / METADATA_FILE, 'w', encoding='utf-8') as f:
            json.dump(_metadata, f, ensure_ascii=False, indent=2)
        logger.info("Saved FAISS index with %d vectors", _index.ntotal)


def add_document(document_id: str, paragraphs: list[str]) -> int:
    """
    Generate embeddings for document paragraphs and add to the FAISS index.

    Args:
        document_id: UUID of the document (as string).
        paragraphs: List of text paragraphs extracted from the document.

    Returns:
        Number of vectors added to the index.
    """
    global _index, _metadata

    if not paragraphs:
        logger.warning("No paragraphs to embed for document %s", document_id)
        return 0

    if _index is None:
        _load_index()

    model = _get_embedding_model()

    # Generate embeddings for all paragraphs
    embeddings = model.encode(paragraphs, normalize_embeddings=True, show_progress_bar=False)
    embeddings_np = np.array(embeddings, dtype=np.float32)

    # Add to FAISS index
    _index.add(embeddings_np)

    # Store metadata for each paragraph
    for i, paragraph in enumerate(paragraphs):
        _metadata.append({
            "document_id": str(document_id),
            "paragraph_index": i,
            "text": paragraph[:500],  # Store first 500 chars for preview
        })

    _save_index()

    logger.info(
        "Added %d vectors for document %s (total: %d)",
        len(paragraphs), document_id, _index.ntotal
    )
    return len(paragraphs)


def remove_document(document_id: str) -> None:
    """
    Remove all vectors for a document from the index.
    Note: FAISS IndexFlatIP doesn't support direct removal,
    so we rebuild the index excluding the target document.
    """
    global _index, _metadata
    import faiss

    if _index is None:
        _load_index()

    if not _metadata:
        return

    # Filter out the target document's metadata
    keep_indices = [
        i for i, m in enumerate(_metadata)
        if m["document_id"] != str(document_id)
    ]

    if len(keep_indices) == len(_metadata):
        return  # Document not found in index

    # Reconstruct vectors for kept indices
    model = _get_embedding_model()
    dim = model.get_sentence_embedding_dimension()

    if keep_indices:
        kept_vectors = np.array([
            _index.reconstruct(i) for i in keep_indices
        ], dtype=np.float32)
        new_index = faiss.IndexFlatIP(dim)
        new_index.add(kept_vectors)
        _metadata = [_metadata[i] for i in keep_indices]
    else:
        new_index = faiss.IndexFlatIP(dim)
        _metadata = []

    _index = new_index
    _save_index()

    logger.info("Removed vectors for document %s", document_id)


def search(query: str, k: int = 5, document_id: Optional[str] = None) -> list[dict]:
    """
    Search for semantically similar paragraphs using cosine similarity.

    Args:
        query: Natural language search query.
        k: Number of top results to return.
        document_id: Optional filter — only search within a specific document.

    Returns:
        List of dicts with keys: document_id, text, score, paragraph_index.
    """
    if _index is None:
        _load_index()

    if _index is None or _index.ntotal == 0:
        logger.info("FAISS index is empty, returning no results")
        return []

    model = _get_embedding_model()

    # Encode the query
    query_embedding = model.encode(
        [query], normalize_embeddings=True, show_progress_bar=False
    )
    query_np = np.array(query_embedding, dtype=np.float32)

    # Search with extra results to allow filtering
    search_k = min(k * 3, _index.ntotal) if document_id else min(k, _index.ntotal)
    scores, indices = _index.search(query_np, search_k)

    results = []
    for score, idx in zip(scores[0], indices[0]):
        if idx == -1:
            continue

        meta = _metadata[idx]

        # Apply document filter if specified
        if document_id and meta["document_id"] != str(document_id):
            continue

        results.append({
            "document_id": meta["document_id"],
            "text": meta["text"],
            "score": float(score),
            "paragraph_index": meta["paragraph_index"],
        })

        if len(results) >= k:
            break

    logger.info("Search for '%s' returned %d results", query[:50], len(results))
    return results
