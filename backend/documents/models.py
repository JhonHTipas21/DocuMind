"""
DocuMind — Document Model

Core data model for the Document Management System, tracking
uploaded PDFs through their processing lifecycle.
"""

import uuid
from django.db import models
from django.conf import settings


class Document(models.Model):
    """
    Represents an uploaded document in the DMS.

    Lifecycle: PENDING → PROCESSING → ANALYZED | ERROR
    The AI pipeline populates `ai_result` with structured entity data
    and `raw_text` with the full extracted text content.
    """

    class Status(models.TextChoices):
        PENDING = 'PENDING', 'Pendiente'
        PROCESSING = 'PROCESSING', 'Procesando'
        ANALYZED = 'ANALYZED', 'Analizado'
        ERROR = 'ERROR', 'Error'

    class DocumentType(models.TextChoices):
        CONTRACT = 'CONTRACT', 'Contrato'
        INVOICE = 'INVOICE', 'Factura'
        REPORT = 'REPORT', 'Informe'
        LEGAL = 'LEGAL', 'Legal'
        OTHER = 'OTHER', 'Otro'

    # ── Primary Key ──────────────────────────────────────────
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False,
        help_text='Identificador único del documento'
    )

    # ── Basic Info ───────────────────────────────────────────
    title = models.CharField(
        max_length=500,
        help_text='Nombre o título del documento'
    )
    file = models.FileField(
        upload_to='documents/%Y/%m/',
        help_text='Archivo PDF subido'
    )
    description = models.TextField(
        blank=True,
        default='',
        help_text='Descripción opcional del documento'
    )

    # ── Processing State ─────────────────────────────────────
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True,
        help_text='Estado actual del procesamiento'
    )
    error_message = models.TextField(
        blank=True,
        default='',
        help_text='Mensaje de error si el procesamiento falló'
    )

    # ── AI Extraction Results ────────────────────────────────
    ai_result = models.JSONField(
        null=True,
        blank=True,
        help_text='Resultado estructurado de la extracción de IA '
                  '(Empresa, Fecha_Vencimiento, Monto_Total, etc.)'
    )
    raw_text = models.TextField(
        blank=True,
        default='',
        help_text='Texto completo extraído del PDF'
    )
    page_count = models.PositiveIntegerField(
        default=0,
        help_text='Número total de páginas del documento'
    )

    # ── Ownership & Timestamps ───────────────────────────────
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='documents',
        help_text='Usuario que subió el documento'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Documento'
        verbose_name_plural = 'Documentos'
        indexes = [
            models.Index(fields=['status', 'created_at']),
            models.Index(fields=['uploaded_by', 'created_at']),
        ]

    def __str__(self):
        return f'{self.title} ({self.get_status_display()})'

    @property
    def is_processed(self) -> bool:
        """Returns True if the document has been successfully analyzed."""
        return self.status == self.Status.ANALYZED

    @property
    def has_error(self) -> bool:
        """Returns True if the document processing failed."""
        return self.status == self.Status.ERROR
