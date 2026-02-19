/**
 * DocuMind — NgRx Document Effects
 *
 * Side effects for document operations: API calls triggered by actions.
 */

import { Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { of } from 'rxjs';
import { catchError, map, mergeMap, switchMap } from 'rxjs/operators';
import { DocumentService, PaginatedResponse, Document, SearchResponse } from '../../shared/services/document.service';
import * as DocActions from './documents.actions';

@Injectable()
export class DocumentsEffects {
    constructor(
        private actions$: Actions,
        private documentService: DocumentService,
    ) { }

    /** Load documents from API. */
    loadDocuments$ = createEffect(() =>
        this.actions$.pipe(
            ofType(DocActions.loadDocuments),
            switchMap((params: { page?: number; status?: string; search?: string }) =>
                this.documentService.getDocuments(params).pipe(
                    map((response: PaginatedResponse<Document>) =>
                        DocActions.loadDocumentsSuccess({
                            documents: response.results,
                            count: response.count,
                        })
                    ),
                    catchError((err: any) =>
                        of(DocActions.loadDocumentsFailure({
                            error: err?.error?.detail || 'Error al cargar documentos',
                        }))
                    )
                )
            )
        )
    );

    /** Upload a document. */
    uploadDocument$ = createEffect(() =>
        this.actions$.pipe(
            ofType(DocActions.uploadDocument),
            mergeMap(({ file, title, description }: { file: File; title?: string; description?: string }) =>
                this.documentService.uploadDocument(file, title, description).pipe(
                    mergeMap((document: Document) => [
                        DocActions.uploadDocumentSuccess({ document }),
                        DocActions.loadDocuments({ status: undefined }) // Reload to show processing state
                    ]),
                    catchError((err: any) =>
                        of(DocActions.uploadDocumentFailure({
                            error: err?.error?.detail || 'Error al subir documento',
                        }))
                    )
                )
            )
        )
    );

    /** Delete a document. */
    deleteDocument$ = createEffect(() =>
        this.actions$.pipe(
            ofType(DocActions.deleteDocument),
            mergeMap(({ id }: { id: string }) =>
                this.documentService.deleteDocument(id).pipe(
                    map(() => DocActions.deleteDocumentSuccess({ id })),
                    catchError(() => of())
                )
            )
        )
    );

    /** Semantic search. */
    semanticSearch$ = createEffect(() =>
        this.actions$.pipe(
            ofType(DocActions.semanticSearch),
            switchMap(({ query, k }: { query: string; k?: number }) =>
                this.documentService.semanticSearch(query, k).pipe(
                    map((response: SearchResponse) =>
                        DocActions.semanticSearchSuccess({
                            results: response.results,
                            query,
                        })
                    ),
                    catchError((err: any) =>
                        of(DocActions.semanticSearchFailure({
                            error: err?.error?.detail || 'Error en la búsqueda',
                        }))
                    )
                )
            )
        )
    );
}
