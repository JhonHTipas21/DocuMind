"""
DocuMind — Package Init

Ensures Celery app is imported when Django starts,
so that shared_task decorators will use this app.
"""

from .celery import app as celery_app

__all__ = ('celery_app',)
