/**
 * DocuMind — NgRx Document Selectors
 *
 * Memoized selectors for accessing the documents state slice.
 */

import { createFeatureSelector, createSelector } from '@ngrx/store';
import { DocumentsState } from './documents.reducer';

export const selectDocumentsState = createFeatureSelector<DocumentsState>('documents');

export const selectDocuments = createSelector(
    selectDocumentsState,
    (state) => state.documents
);

export const selectDocumentsLoading = createSelector(
    selectDocumentsState,
    (state) => state.loading
);

export const selectDocumentsError = createSelector(
    selectDocumentsState,
    (state) => state.error
);

export const selectTotalCount = createSelector(
    selectDocumentsState,
    (state) => state.totalCount
);

export const selectUploading = createSelector(
    selectDocumentsState,
    (state) => state.uploading
);

export const selectSearchResults = createSelector(
    selectDocumentsState,
    (state) => state.searchResults
);

export const selectSearching = createSelector(
    selectDocumentsState,
    (state) => state.searching
);

export const selectSearchQuery = createSelector(
    selectDocumentsState,
    (state) => state.searchQuery
);

/** Documents grouped by status for dashboard stats. */
export const selectDocumentStats = createSelector(
    selectDocuments,
    (docs) => ({
        total: docs.length,
        analyzed: docs.filter((d) => d.status === 'ANALYZED').length,
        processing: docs.filter((d) => d.status === 'PROCESSING' || d.status === 'PENDING').length,
        errors: docs.filter((d) => d.status === 'ERROR').length,
    })
);
