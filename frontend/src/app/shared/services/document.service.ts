/**
 * DocuMind — Document Service
 *
 * Angular HTTP service wrapping all document-related API endpoints:
 * CRUD, upload, search, and chat.
 */

import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Document {
    id: string;
    title: string;
    file: string;
    status: 'PENDING' | 'PROCESSING' | 'ANALYZED' | 'ERROR';
    description: string;
    page_count: number;
    ai_result: AIResult | null;
    raw_text: string;
    error_message: string;
    uploaded_by: { id: number; username: string; email: string };
    created_at: string;
    updated_at: string;
}

export interface AIResult {
    empresa: string | null;
    fecha_vencimiento: string | null;
    monto_total: number | null;
    tipo_documento: string | null;
    moneda: string | null;
    resumen: string | null;
    entidades_adicionales: Record<string, string>;
}

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

export interface SearchResult {
    document_id: string;
    document_title: string;
    text: string;
    score: number;
    paragraph_index: number;
}

export interface SearchResponse {
    query: string;
    count: number;
    results: SearchResult[];
}

export interface ChatResponse {
    query: string;
    answer: string;
    sources: SearchResult[];
}

@Injectable({ providedIn: 'root' })
export class DocumentService {
    private readonly apiUrl = `${environment.apiUrl}`;

    constructor(private http: HttpClient) { }

    // ── CRUD ──────────────────────────────────────────────────

    /** Fetch paginated list of documents. */
    getDocuments(params?: {
        page?: number;
        status?: string;
        search?: string;
        ordering?: string;
    }): Observable<PaginatedResponse<Document>> {
        let httpParams = new HttpParams();
        if (params?.page) httpParams = httpParams.set('page', params.page.toString());
        if (params?.status) httpParams = httpParams.set('status', params.status);
        if (params?.search) httpParams = httpParams.set('search', params.search);
        if (params?.ordering) httpParams = httpParams.set('ordering', params.ordering);

        return this.http.get<PaginatedResponse<Document>>(
            `${this.apiUrl}/documents/`,
            { params: httpParams }
        );
    }

    /** Get a single document by ID. */
    getDocument(id: string): Observable<Document> {
        return this.http.get<Document>(`${this.apiUrl}/documents/${id}/`);
    }

    /** Upload a new PDF document. */
    uploadDocument(file: File, title?: string, description?: string): Observable<Document> {
        const formData = new FormData();
        formData.append('file', file);
        if (title) formData.append('title', title);
        if (description) formData.append('description', description);

        return this.http.post<Document>(`${this.apiUrl}/documents/`, formData);
    }

    /** Update document metadata. */
    updateDocument(id: string, data: Partial<Document>): Observable<Document> {
        return this.http.patch<Document>(`${this.apiUrl}/documents/${id}/`, data);
    }

    /** Delete a document. */
    deleteDocument(id: string): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/documents/${id}/`);
    }

    // ── AI Operations ─────────────────────────────────────────

    /** Update AI extraction results (human-in-the-loop). */
    updateAIResult(id: string, corrections: Partial<AIResult>): Observable<Document> {
        return this.http.patch<Document>(
            `${this.apiUrl}/documents/${id}/update-ai-result/`,
            corrections
        );
    }

    /** Re-trigger AI processing for a document. */
    reprocessDocument(id: string): Observable<{ message: string }> {
        return this.http.post<{ message: string }>(
            `${this.apiUrl}/documents/${id}/reprocess/`,
            {}
        );
    }

    // ── Search & Chat ─────────────────────────────────────────

    /** Semantic search across all documents. */
    semanticSearch(query: string, k: number = 10): Observable<SearchResponse> {
        return this.http.post<SearchResponse>(`${this.apiUrl}/search/`, { query, k });
    }

    /** Chat with documents — RAG-powered Q&A. */
    chatWithDocuments(query: string, documentId?: string): Observable<ChatResponse> {
        const payload: any = { query };
        if (documentId) payload.document_id = documentId;

        return this.http.post<ChatResponse>(`${this.apiUrl}/chat/`, payload);
    }
}
