/**
 * DocuMind — NgRx Document Reducer
 *
 * Manages the documents state slice: list, loading, errors, and search results.
 */

import { createReducer, on } from '@ngrx/store';
import { Document, SearchResult } from '../../shared/services/document.service';
import * as DocActions from './documents.actions';

export interface DocumentsState {
    documents: Document[];
    totalCount: number;
    loading: boolean;
    uploading: boolean;
    error: string | null;
    searchResults: SearchResult[];
    searchQuery: string;
    searching: boolean;
}

export const initialState: DocumentsState = {
    documents: [],
    totalCount: 0,
    loading: false,
    uploading: false,
    error: null,
    searchResults: [],
    searchQuery: '',
    searching: false,
};

export const documentsReducer = createReducer(
    initialState,

    // ── Load Documents ──────────────────────────────────────
    on(DocActions.loadDocuments, (state) => ({
        ...state,
        loading: true,
        error: null,
    })),
    on(DocActions.loadDocumentsSuccess, (state, { documents, count }) => ({
        ...state,
        documents,
        totalCount: count,
        loading: false,
    })),
    on(DocActions.loadDocumentsFailure, (state, { error }) => ({
        ...state,
        loading: false,
        error,
    })),

    // ── Upload Document ─────────────────────────────────────
    on(DocActions.uploadDocument, (state) => ({
        ...state,
        uploading: true,
        error: null,
    })),
    on(DocActions.uploadDocumentSuccess, (state, { document }) => ({
        ...state,
        documents: [document, ...state.documents],
        totalCount: state.totalCount + 1,
        uploading: false,
    })),
    on(DocActions.uploadDocumentFailure, (state, { error }) => ({
        ...state,
        uploading: false,
        error,
    })),

    // ── Delete Document ─────────────────────────────────────
    on(DocActions.deleteDocumentSuccess, (state, { id }) => ({
        ...state,
        documents: state.documents.filter((d) => d.id !== id),
        totalCount: state.totalCount - 1,
    })),

    // ── Search ──────────────────────────────────────────────
    on(DocActions.semanticSearch, (state, { query }) => ({
        ...state,
        searching: true,
        searchQuery: query,
    })),
    on(DocActions.semanticSearchSuccess, (state, { results }) => ({
        ...state,
        searchResults: results,
        searching: false,
    })),
    on(DocActions.semanticSearchFailure, (state, { error }) => ({
        ...state,
        searching: false,
        error,
    })),
    on(DocActions.clearSearch, (state) => ({
        ...state,
        searchResults: [],
        searchQuery: '',
    })),
);
