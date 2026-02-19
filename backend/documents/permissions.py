"""
DocuMind — Custom Permissions

Role-based and ownership-based permissions for the Document API.
"""

from rest_framework.permissions import BasePermission


class IsDocumentOwner(BasePermission):
    """
    Allows access only to users who own the document.
    Admins bypass this check.
    """
    message = 'No tiene permisos para acceder a este documento.'

    def has_object_permission(self, request, view, obj):
        # Admin users can access anything
        if request.user.is_staff:
            return True
        # Check document ownership
        return obj.uploaded_by == request.user
