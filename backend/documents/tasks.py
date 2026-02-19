"""
DocuMind — Celery Async Tasks

Defines the document processing pipeline as a Celery task:
1. Extract text from PDF (PyMuPDF)
2. Extract entities via AI (LangChain)
3. Generate embeddings and index in FAISS
"""

import logging

from celery import shared_task
from django.db import transaction

logger = logging.getLogger(__name__)


@shared_task(
    bind=True,
    max_retries=3,
    default_retry_delay=60,
    acks_late=True,
    name='documents.process_document'
)
def process_document(self, document_id: str) -> dict:
    """
    Full document processing pipeline.

    This task is triggered automatically after a document upload.
    It runs asynchronously via Celery to avoid blocking the API.

    Args:
        document_id: UUID string of the Document to process.

    Returns:
        Dictionary with processing status and summary.
    """
    from documents.models import Document
    from documents.services.pdf_extractor import extract_text_from_pdf
    from documents.services.entity_extractor import extract_entities
    from documents.services.vector_store import add_document

    try:
        # ── 1. Fetch document and update status ─────────────
        document = Document.objects.get(id=document_id)
        document.status = Document.Status.PROCESSING
        document.save(update_fields=['status', 'updated_at'])

        logger.info("Processing document: %s (%s)", document.title, document_id)

        # ── 2. Extract text from PDF ────────────────────────
        file_path = document.file.path
        extraction = extract_text_from_pdf(file_path)

        document.raw_text = extraction["text"]
        document.page_count = extraction["page_count"]
        document.save(update_fields=['raw_text', 'page_count', 'updated_at'])

        logger.info(
            "Text extraction complete: %d pages, %d paragraphs",
            extraction["page_count"], len(extraction["paragraphs"])
        )

        # ── 3. Extract entities via AI ──────────────────────
        entities = extract_entities(extraction["text"])
        document.ai_result = entities
        document.save(update_fields=['ai_result', 'updated_at'])

        logger.info("Entity extraction complete for %s", document.title)

        # ── 4. Generate embeddings and add to vector store ──
        num_vectors = add_document(
            document_id=str(document.id),
            paragraphs=extraction["paragraphs"]
        )

        logger.info("Indexed %d paragraph vectors for %s", num_vectors, document.title)

        # ── 5. Mark as analyzed ─────────────────────────────
        document.status = Document.Status.ANALYZED
        document.save(update_fields=['status', 'updated_at'])

        return {
            "status": "success",
            "document_id": str(document.id),
            "pages": extraction["page_count"],
            "paragraphs": len(extraction["paragraphs"]),
            "vectors_indexed": num_vectors,
            "entities": entities,
        }

    except Document.DoesNotExist:
        logger.error("Document not found: %s", document_id)
        return {"status": "error", "message": f"Document {document_id} not found"}

    except Exception as exc:
        logger.error("Processing failed for %s: %s", document_id, str(exc))

        # Update document status to ERROR
        try:
            document = Document.objects.get(id=document_id)
            document.status = Document.Status.ERROR
            document.error_message = str(exc)[:1000]
            document.save(update_fields=['status', 'error_message', 'updated_at'])
        except Document.DoesNotExist:
            pass

        # Retry the task if retries are available
        raise self.retry(exc=exc)
