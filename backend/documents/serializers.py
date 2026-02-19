"""
DocuMind — DRF Serializers

Serializers for document CRUD operations, user registration,
and semantic search queries.
"""

from django.contrib.auth.models import User
from rest_framework import serializers
from .models import Document


# ──────────────────────────────────────────────────────────────
# USER SERIALIZERS
# ──────────────────────────────────────────────────────────────
class UserSerializer(serializers.ModelSerializer):
    """Read-only user representation."""

    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'first_name', 'last_name')
        read_only_fields = fields


class RegisterSerializer(serializers.ModelSerializer):
    """Handles user registration with password validation."""

    password = serializers.CharField(write_only=True, min_length=8)
    password_confirm = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ('username', 'email', 'password', 'password_confirm', 'first_name', 'last_name')

    def validate(self, data):
        if data['password'] != data['password_confirm']:
            raise serializers.ValidationError({
                'password_confirm': 'Las contraseñas no coinciden.'
            })
        return data

    def create(self, validated_data):
        validated_data.pop('password_confirm')
        user = User.objects.create_user(**validated_data)
        return user


# ──────────────────────────────────────────────────────────────
# DOCUMENT SERIALIZERS
# ──────────────────────────────────────────────────────────────
class DocumentListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for document listings."""

    uploaded_by = UserSerializer(read_only=True)

    class Meta:
        model = Document
        fields = (
            'id', 'title', 'status', 'description',
            'page_count', 'ai_result', 'uploaded_by',
            'created_at', 'updated_at'
        )
        read_only_fields = (
            'id', 'status', 'page_count', 'ai_result',
            'uploaded_by', 'created_at', 'updated_at'
        )


class DocumentDetailSerializer(serializers.ModelSerializer):
    """Full serializer for document detail view (includes raw_text)."""

    uploaded_by = UserSerializer(read_only=True)

    class Meta:
        model = Document
        fields = (
            'id', 'title', 'file', 'status', 'description',
            'page_count', 'ai_result', 'raw_text',
            'error_message', 'uploaded_by',
            'created_at', 'updated_at'
        )
        read_only_fields = (
            'id', 'status', 'page_count', 'ai_result',
            'raw_text', 'error_message', 'uploaded_by',
            'created_at', 'updated_at'
        )


class DocumentUploadSerializer(serializers.ModelSerializer):
    """Handles document upload — only requires file and optional title."""

    class Meta:
        model = Document
        fields = ('id', 'title', 'file', 'description')
        read_only_fields = ('id',)

    def validate_file(self, value):
        """Ensure only PDF files are uploaded."""
        if not value.name.lower().endswith('.pdf'):
            raise serializers.ValidationError(
                'Solo se permiten archivos PDF.'
            )
        if value.size > 50 * 1024 * 1024:  # 50 MB
            raise serializers.ValidationError(
                'El archivo no debe superar los 50 MB.'
            )
        return value

    def create(self, validated_data):
        """Set default title from filename if not provided."""
        if not validated_data.get('title'):
            validated_data['title'] = validated_data['file'].name.rsplit('.', 1)[0]
        return super().create(validated_data)


class AIResultUpdateSerializer(serializers.Serializer):
    """Allows human-in-the-loop correction of AI extraction results."""

    empresa = serializers.CharField(required=False, allow_null=True)
    fecha_vencimiento = serializers.CharField(required=False, allow_null=True)
    monto_total = serializers.FloatField(required=False, allow_null=True)
    tipo_documento = serializers.CharField(required=False, allow_null=True)
    moneda = serializers.CharField(required=False, allow_null=True)
    resumen = serializers.CharField(required=False, allow_null=True)


# ──────────────────────────────────────────────────────────────
# SEARCH SERIALIZER
# ──────────────────────────────────────────────────────────────
class SearchQuerySerializer(serializers.Serializer):
    """Validates semantic search queries."""

    query = serializers.CharField(
        min_length=3,
        max_length=500,
        help_text='Consulta en lenguaje natural para búsqueda semántica'
    )
    k = serializers.IntegerField(
        default=10,
        min_value=1,
        max_value=50,
        help_text='Número de resultados a retornar'
    )
    document_id = serializers.UUIDField(
        required=False,
        help_text='Filtrar búsqueda a un documento específico'
    )


class SearchResultSerializer(serializers.Serializer):
    """Serializes semantic search results."""

    document_id = serializers.UUIDField()
    document_title = serializers.CharField()
    text = serializers.CharField()
    score = serializers.FloatField()
    paragraph_index = serializers.IntegerField()
