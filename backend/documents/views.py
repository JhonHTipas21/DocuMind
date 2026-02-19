"""
DocuMind — API Views

Implements all REST endpoints:
  - DocumentViewSet: Full CRUD with automatic Celery task dispatch
  - SemanticSearchView: Natural language document search
  - RegisterView: User registration
"""

import logging

from django.db import transaction
from django.contrib.auth.models import User
from rest_framework import viewsets, generics, status
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter

from .models import Document
from .permissions import IsDocumentOwner
from .serializers import (
    DocumentListSerializer,
    DocumentDetailSerializer,
    DocumentUploadSerializer,
    AIResultUpdateSerializer,
    SearchQuerySerializer,
    SearchResultSerializer,
    RegisterSerializer,
    UserSerializer,
)
from .tasks import process_document

logger = logging.getLogger(__name__)


# ──────────────────────────────────────────────────────────────
# DOCUMENT VIEWSET — CRUD + Processing
# ──────────────────────────────────────────────────────────────
class DocumentViewSet(viewsets.ModelViewSet):
    """
    Full CRUD for documents with automatic AI processing on upload.

    Actions:
        list    — GET /api/documents/
        create  — POST /api/documents/ (triggers Celery pipeline)
        retrieve — GET /api/documents/{id}/
        update  — PUT/PATCH /api/documents/{id}/
        destroy — DELETE /api/documents/{id}/
        update_ai_result — PATCH /api/documents/{id}/update-ai-result/
        reprocess — POST /api/documents/{id}/reprocess/
    """

    permission_classes = [IsAuthenticated, IsDocumentOwner]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['status']
    search_fields = ['title', 'description']
    ordering_fields = ['created_at', 'updated_at', 'title', 'status']
    ordering = ['-created_at']

    def get_queryset(self):
        """Users see only their own documents; admins see all."""
        if self.request.user.is_staff:
            return Document.objects.all()
        return Document.objects.filter(uploaded_by=self.request.user)

    def get_serializer_class(self):
        """Use different serializers for list vs detail views."""
        if self.action == 'list':
            return DocumentListSerializer
        if self.action == 'create':
            return DocumentUploadSerializer
        return DocumentDetailSerializer

    def perform_create(self, serializer):
        """
        Save the document with current user as owner,
        then dispatch the async processing task.
        """
        document = serializer.save(uploaded_by=self.request.user)
        logger.info(
            "Document uploaded: %s by %s — dispatching processing task",
            document.title, self.request.user.username
        )
        # Dispatch async processing pipeline
        transaction.on_commit(lambda: process_document.delay(str(document.id)))

    def perform_destroy(self, instance):
        """Remove document vectors from FAISS before deleting."""
        try:
            from documents.services.vector_store import remove_document
            remove_document(str(instance.id))
        except Exception as e:
            logger.warning("Failed to remove vectors for %s: %s", instance.id, str(e))
        instance.delete()

    @action(detail=True, methods=['patch'], url_path='update-ai-result')
    def update_ai_result(self, request, pk=None):
        """
        Human-in-the-loop endpoint: allows manual correction of AI results.
        Merges the provided corrections into the existing ai_result JSON.
        """
        document = self.get_object()

        if not document.ai_result:
            return Response(
                {'error': 'El documento aún no ha sido procesado por la IA.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer = AIResultUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        # Merge corrections into existing results
        current_ai_result = document.ai_result or {}
        updated_result = {**current_ai_result, **serializer.validated_data}
        document.ai_result = updated_result
        document.save(update_fields=['ai_result', 'updated_at'])

        return Response(
            DocumentDetailSerializer(document).data,
            status=status.HTTP_200_OK
        )

    @action(detail=True, methods=['post'], url_path='reprocess')
    def reprocess(self, request, pk=None):
        """Re-trigger the AI processing pipeline for a document."""
        document = self.get_object()
        document.status = Document.Status.PENDING
        document.error_message = ''
        document.save(update_fields=['status', 'error_message', 'updated_at'])

        process_document.delay(str(document.id))

        return Response(
            {'message': f'Reprocesamiento iniciado para "{document.title}"'},
            status=status.HTTP_202_ACCEPTED
        )


# ──────────────────────────────────────────────────────────────
# SEMANTIC SEARCH
# ──────────────────────────────────────────────────────────────
class SemanticSearchView(APIView):
    """
    Converts a natural language query into a vector and returns
    the most semantically similar document paragraphs.

    POST /api/search/
    Body: { "query": "Contratos firmados con proveedores...", "k": 10 }
    """

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = SearchQuerySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        query = serializer.validated_data['query']
        k = serializer.validated_data.get('k', 10)
        document_id = serializer.validated_data.get('document_id')

        from documents.services.vector_store import search

        results = search(
            query=query,
            k=k,
            document_id=str(document_id) if document_id else None
        )

        # Enrich results with document titles
        doc_ids = list({r['document_id'] for r in results})
        docs = Document.objects.filter(id__in=doc_ids).values('id', 'title')
        title_map = {str(d['id']): d['title'] for d in docs}

        enriched = []
        for r in results:
            enriched.append({
                **r,
                'document_title': title_map.get(r['document_id'], 'Unknown'),
            })

        result_serializer = SearchResultSerializer(enriched, many=True)
        return Response({
            'query': query,
            'count': len(enriched),
            'results': result_serializer.data,
        })


# ──────────────────────────────────────────────────────────────
# CHAT WITH DOCUMENTS
# ──────────────────────────────────────────────────────────────
class ChatWithDocumentsView(APIView):
    """
    Chat-style endpoint that combines semantic search with
    AI-generated answers grounded in document content.

    POST /api/chat/
    Body: { "query": "¿Cuál es el monto del contrato con Acme?" }
    """

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = SearchQuerySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        query = serializer.validated_data['query']
        document_id = serializer.validated_data.get('document_id')

        from documents.services.vector_store import search

        # Find relevant paragraphs
        results = search(
            query=query,
            k=5,
            document_id=str(document_id) if document_id else None
        )

        if not results:
            return Response({
                'query': query,
                'answer': 'No se encontraron documentos relevantes para tu consulta.',
                'sources': [],
            })

        # Build context from search results
        context = "\n\n".join([
            f"[Documento: {r['document_id']}, Párrafo {r['paragraph_index']}]\n{r['text']}"
            for r in results
        ])

        # Generate answer using LLM
        try:
            from documents.services.entity_extractor import _get_llm

            llm = _get_llm()
            prompt = f"""Eres un asistente de gestión documental. Responde la pregunta
del usuario basándote ÚNICAMENTE en los siguientes fragmentos de documentos.
Si la información no está en los fragmentos, indícalo claramente.

FRAGMENTOS DE DOCUMENTOS:
{context}

PREGUNTA DEL USUARIO:
{query}

RESPUESTA:"""

            response = llm.invoke(prompt)
            answer = response.content if hasattr(response, 'content') else str(response)
        except Exception as e:
            logger.error("Chat LLM failed: %s", str(e))
            answer = "No se pudo generar una respuesta. Los resultados de búsqueda están disponibles."

        # Enrich sources with document titles
        doc_ids = list({r['document_id'] for r in results})
        docs = Document.objects.filter(id__in=doc_ids).values('id', 'title')
        title_map = {str(d['id']): d['title'] for d in docs}

        sources = [{
            **r,
            'document_title': title_map.get(r['document_id'], 'Unknown'),
        } for r in results]

        return Response({
            'query': query,
            'answer': answer,
            'sources': SearchResultSerializer(sources, many=True).data,
        })


# ──────────────────────────────────────────────────────────────
# USER REGISTRATION
# ──────────────────────────────────────────────────────────────
class RegisterView(generics.CreateAPIView):
    """
    Public endpoint for user registration.

    POST /api/auth/register/
    Body: { "username": "...", "email": "...", "password": "...", "password_confirm": "..." }
    """

    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        return Response(
            {
                'message': 'Usuario registrado exitosamente.',
                'user': UserSerializer(user).data,
            },
            status=status.HTTP_201_CREATED
        )
