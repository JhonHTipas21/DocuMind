/**
 * DocuMind — NgRx Document Actions
 *
 * Defines all actions for the documents state slice.
 */

import { createAction, props } from '@ngrx/store';
import { Document, SearchResult } from '../../shared/services/document.service';

// ── Load Documents ──────────────────────────────────────────
export const loadDocuments = createAction(
    '[Documents] Load Documents',
    props<{ page?: number; status?: string; search?: string }>()
);
export const loadDocumentsSuccess = createAction(
    '[Documents] Load Documents Success',
    props<{ documents: Document[]; count: number }>()
);
export const loadDocumentsFailure = createAction(
    '[Documents] Load Documents Failure',
    props<{ error: string }>()
);

// ── Upload Document ─────────────────────────────────────────
export const uploadDocument = createAction(
    '[Documents] Upload Document',
    props<{ file: File; title?: string; description?: string }>()
);
export const uploadDocumentSuccess = createAction(
    '[Documents] Upload Document Success',
    props<{ document: Document }>()
);
export const uploadDocumentFailure = createAction(
    '[Documents] Upload Document Failure',
    props<{ error: string }>()
);

// ── Delete Document ─────────────────────────────────────────
export const deleteDocument = createAction(
    '[Documents] Delete Document',
    props<{ id: string }>()
);
export const deleteDocumentSuccess = createAction(
    '[Documents] Delete Document Success',
    props<{ id: string }>()
);

// ── Search ──────────────────────────────────────────────────
export const semanticSearch = createAction(
    '[Documents] Semantic Search',
    props<{ query: string; k?: number }>()
);
export const semanticSearchSuccess = createAction(
    '[Documents] Semantic Search Success',
    props<{ results: SearchResult[]; query: string }>()
);
export const semanticSearchFailure = createAction(
    '[Documents] Semantic Search Failure',
    props<{ error: string }>()
);
export const clearSearch = createAction('[Documents] Clear Search');
