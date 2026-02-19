"""
DocuMind — Admin Configuration

Registers the Document model in Django Admin with a rich
list display and filtering capabilities.
"""

from django.contrib import admin
from .models import Document


@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    """Admin interface for Document model."""

    list_display = (
        'title', 'status', 'uploaded_by',
        'page_count', 'created_at', 'updated_at'
    )
    list_filter = ('status', 'created_at')
    search_fields = ('title', 'description', 'raw_text')
    readonly_fields = ('id', 'ai_result', 'raw_text', 'page_count', 'created_at', 'updated_at')
    ordering = ('-created_at',)

    fieldsets = (
        ('Información General', {
            'fields': ('id', 'title', 'file', 'description', 'uploaded_by')
        }),
        ('Estado de Procesamiento', {
            'fields': ('status', 'error_message')
        }),
        ('Resultados de IA', {
            'fields': ('ai_result', 'raw_text', 'page_count'),
            'classes': ('collapse',)
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
