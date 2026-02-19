"""
DocuMind — Documents App URL Configuration

Maps all document-related API endpoints using DRF's DefaultRouter
for the ViewSet and manual paths for search/chat/registration.
"""

from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    DocumentViewSet,
    SemanticSearchView,
    ChatWithDocumentsView,
    RegisterView,
)

router = DefaultRouter()
router.register(r'documents', DocumentViewSet, basename='document')

urlpatterns = [
    # CRUD — /api/documents/
    path('', include(router.urls)),

    # Semantic Search — /api/search/
    path('search/', SemanticSearchView.as_view(), name='semantic-search'),

    # Chat with Documents — /api/chat/
    path('chat/', ChatWithDocumentsView.as_view(), name='chat-with-documents'),

    # User Registration — /api/auth/register/
    path('auth/register/', RegisterView.as_view(), name='register'),
]
