"""
DocuMind — Entity Extraction Service (LangChain + Pydantic)

Uses LangChain with GPT-4o (or HuggingFace Llama-3) to extract
structured entities from document text. The output is validated
through a Pydantic model to ensure schema compliance.
"""

import json
import logging
from typing import Optional

from django.conf import settings
from pydantic import BaseModel, Field, field_validator

logger = logging.getLogger(__name__)


# ──────────────────────────────────────────────────────────────
# PYDANTIC SCHEMA — Validates AI output
# ──────────────────────────────────────────────────────────────
class DocumentEntities(BaseModel):
    """
    Structured entity schema extracted from a document by the AI.
    All fields are optional to handle partial extraction gracefully.
    """
    empresa: Optional[str] = Field(
        None,
        description="Nombre de la empresa o entidad mencionada en el documento"
    )
    fecha_vencimiento: Optional[str] = Field(
        None,
        description="Fecha de vencimiento del documento (formato: YYYY-MM-DD)"
    )
    monto_total: Optional[float] = Field(
        None,
        description="Monto total o valor monetario del documento"
    )
    tipo_documento: Optional[str] = Field(
        None,
        description="Tipo de documento: Contrato, Factura, Informe, Legal, Otro"
    )
    moneda: Optional[str] = Field(
        None,
        description="Moneda del monto (e.g., USD, COP, EUR)"
    )
    resumen: Optional[str] = Field(
        None,
        description="Resumen breve del contenido del documento"
    )
    entidades_adicionales: Optional[dict] = Field(
        default_factory=dict,
        description="Entidades adicionales extraídas del documento"
    )

    @field_validator('tipo_documento', mode='before')
    @classmethod
    def normalize_document_type(cls, v):
        """Normalize document type to known categories."""
        if v is None:
            return None
        type_mapping = {
            'contrato': 'Contrato',
            'factura': 'Factura',
            'informe': 'Informe',
            'legal': 'Legal',
            'reporte': 'Informe',
            'invoice': 'Factura',
            'contract': 'Contrato',
            'report': 'Informe',
        }
        return type_mapping.get(v.lower(), 'Otro') if v else None


# ──────────────────────────────────────────────────────────────
# EXTRACTION PROMPT
# ──────────────────────────────────────────────────────────────
EXTRACTION_PROMPT = """Eres un asistente especializado en extracción de entidades de documentos.
Analiza el siguiente texto de un documento y extrae las entidades en formato JSON.

TEXTO DEL DOCUMENTO:
{text}

Extrae las siguientes entidades (devuelve null si no se encuentra):
- empresa: Nombre de la empresa o entidad principal
- fecha_vencimiento: Fecha de vencimiento (formato YYYY-MM-DD)
- monto_total: Monto total numérico (solo el número, sin símbolo de moneda)
- tipo_documento: Uno de: Contrato, Factura, Informe, Legal, Otro
- moneda: Código de moneda (USD, COP, EUR, etc.)
- resumen: Resumen de máximo 3 oraciones del documento
- entidades_adicionales: Cualquier otra entidad relevante como diccionario

IMPORTANTE: Responde ÚNICAMENTE con un JSON válido, sin texto adicional.
Ejemplo de formato:
{{
    "empresa": "Acme Corp",
    "fecha_vencimiento": "2024-12-31",
    "monto_total": 15000.00,
    "tipo_documento": "Contrato",
    "moneda": "USD",
    "resumen": "Contrato de servicios tecnológicos...",
    "entidades_adicionales": {{"nit": "900123456-7", "representante_legal": "Juan Pérez"}}
}}
"""


def _get_llm():
    """
    Factory function to initialize the LLM based on the AI_PROVIDER setting.

    Returns:
        A LangChain chat model (ChatOpenAI or HuggingFaceHub).
    """
    provider = getattr(settings, 'AI_PROVIDER', 'openai')

    if provider == 'openai':
        from langchain_openai import ChatOpenAI
        return ChatOpenAI(
            model="gpt-4o",
            temperature=0,
            api_key=settings.OPENAI_API_KEY,
            max_tokens=2000,
        )
    elif provider == 'huggingface':
        from langchain_community.llms import HuggingFaceHub
        return HuggingFaceHub(
            repo_id="meta-llama/Meta-Llama-3-8B-Instruct",
            huggingfacehub_api_token=settings.HUGGINGFACE_API_TOKEN,
            model_kwargs={"temperature": 0.1, "max_length": 2000},
        )
    else:
        raise ValueError(f"AI provider no soportado: {provider}")


def extract_entities(text: str) -> dict:
    """
    Extract structured entities from document text using LangChain.

    Args:
        text: Raw text content extracted from a PDF document.

    Returns:
        Dictionary with validated entity data conforming to DocumentEntities schema.
    """
    # Truncate very long documents to avoid token limits
    max_chars = 12000
    truncated_text = text[:max_chars] + "..." if len(text) > max_chars else text

    try:
        llm = _get_llm()
        prompt = EXTRACTION_PROMPT.format(text=truncated_text)

        # Invoke the LLM
        response = llm.invoke(prompt)

        # Extract content from AIMessage or string response
        content = response.content if hasattr(response, 'content') else str(response)

        # Clean up the response — strip markdown code fences if present
        content = content.strip()
        if content.startswith("```"):
            content = content.split("\n", 1)[1] if "\n" in content else content[3:]
        if content.endswith("```"):
            content = content[:-3]
        content = content.strip()

        # Parse JSON response
        raw_data = json.loads(content)

        # Validate through Pydantic
        entities = DocumentEntities(**raw_data)
        result = entities.model_dump()

        logger.info("Entity extraction successful: %s", result.get('tipo_documento'))
        return result

    except json.JSONDecodeError as e:
        logger.warning("AI returned invalid JSON: %s", str(e))
        return DocumentEntities().model_dump()

    except Exception as e:
        logger.error("Entity extraction failed: %s", str(e))
        return DocumentEntities().model_dump()
