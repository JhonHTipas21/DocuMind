"""
DocuMind — PDF Text Extraction Service

Uses PyMuPDF (fitz) to extract clean text content from PDF files,
splitting the document into paragraphs for downstream processing.
"""

import logging
from typing import TypedDict

import fitz  # PyMuPDF

logger = logging.getLogger(__name__)


class ExtractionResult(TypedDict):
    """Type definition for the extraction result."""
    text: str
    page_count: int
    paragraphs: list[str]


def extract_text_from_pdf(file_path: str) -> ExtractionResult:
    """
    Extract text content from a PDF file.

    Args:
        file_path: Absolute path to the PDF file on disk.

    Returns:
        ExtractionResult with full text, page count, and paragraph list.

    Raises:
        RuntimeError: If the PDF cannot be opened or parsed.
    """
    try:
        doc = fitz.open(file_path)
        pages_text: list[str] = []

        for page_num in range(len(doc)):
            page = doc.load_page(page_num)
            text = page.get_text("text")
            if text.strip():
                pages_text.append(text.strip())

        full_text = "\n\n".join(pages_text)

        # Split into paragraphs (double newline separated blocks)
        paragraphs = [
            p.strip()
            for p in full_text.split("\n\n")
            if p.strip() and len(p.strip()) > 5  # Filter out very short fragments
        ]

        result: ExtractionResult = {
            "text": full_text,
            "page_count": len(doc),
            "paragraphs": paragraphs,
        }

        doc.close()
        logger.info(
            "Extracted %d pages, %d paragraphs from %s",
            result["page_count"], len(result["paragraphs"]), file_path
        )
        return result

    except Exception as e:
        logger.error("Failed to extract text from PDF %s: %s", file_path, str(e))
        raise RuntimeError(f"Error al procesar el PDF: {str(e)}") from e
