/**
 * DocuMind — Search Results Component
 *
 * Displays semantic search results with relevance scores
 * and document paragraph previews.
 */

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { SearchResult } from '../../../shared/services/document.service';
import * as DocActions from '../../../store/documents/documents.actions';
import {
  selectSearchResults,
  selectSearching,
  selectSearchQuery,
} from '../../../store/documents/documents.selectors';

@Component({
  selector: 'app-search-results',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="page-container">
      <div class="page-header">
        <h1>Resultados de Búsqueda</h1>
        <p>Consulta: "{{ searchQuery$ | async }}"</p>
      </div>

      @if (searching$ | async) {
        <div class="loading-state">
          <span class="material-icons-round spinner">autorenew</span>
          <p>Buscando en todos tus documentos...</p>
        </div>
      } @else {
        <div class="results-list">
          @for (result of searchResults$ | async; track result.paragraph_index; let i = $index) {
            <div class="result-card card animate-in" [style.animation-delay]="i * 60 + 'ms'"
              [routerLink]="['/document', result.document_id]">
              <div class="result-header">
                <div class="result-doc">
                  <span class="material-icons-round">description</span>
                  <span class="doc-title">{{ result.document_title }}</span>
                </div>
                <div class="result-score">
                  <span class="score-bar" [style.width]="(result.score * 100) + '%'"></span>
                  <span class="score-label">{{ (result.score * 100).toFixed(0) }}% relevancia</span>
                </div>
              </div>
              <p class="result-text">{{ result.text }}</p>
              <div class="result-meta">
                <span class="material-icons-round">segment</span>
                Párrafo {{ result.paragraph_index + 1 }}
              </div>
            </div>
          } @empty {
            <div class="empty-state">
              <span class="material-icons-round">search_off</span>
              <h3>Sin resultados</h3>
              <p>Intenta con una consulta diferente o sube más documentos</p>
              <button class="btn-primary" routerLink="/dashboard">
                <span class="material-icons-round">arrow_back</span>
                Volver al Dashboard
              </button>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .loading-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 80px 24px;
      color: var(--color-text-muted);
    }
    .loading-state .material-icons-round { font-size: 48px; margin-bottom: 12px; }

    .results-list { display: flex; flex-direction: column; gap: 12px; }

    .result-card {
      padding: 20px;
      cursor: pointer;
      opacity: 0;
      animation: fadeInUp 0.4s ease-out forwards;
    }
    .result-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 12px;
    }
    .result-doc {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .result-doc .material-icons-round { font-size: 20px; color: var(--color-accent-primary); }
    .doc-title { font-weight: 600; font-size: 0.9rem; }

    .result-score {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .score-bar {
      height: 4px;
      min-width: 40px;
      max-width: 100px;
      background: var(--color-accent-gradient);
      border-radius: 2px;
    }
    .score-label {
      font-size: 0.72rem;
      color: var(--color-text-muted);
      font-weight: 600;
      white-space: nowrap;
    }

    .result-text {
      font-size: 0.88rem;
      color: var(--color-text-secondary);
      line-height: 1.7;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .result-meta {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-top: 12px;
      font-size: 0.75rem;
      color: var(--color-text-muted);
    }
    .result-meta .material-icons-round { font-size: 16px; }

    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 80px 24px;
      color: var(--color-text-muted);
      text-align: center;
    }
    .empty-state .material-icons-round { font-size: 56px; margin-bottom: 16px; opacity: 0.5; }
    .empty-state h3 { color: var(--color-text-secondary); margin-bottom: 8px; }
    .empty-state p { margin-bottom: 24px; }
  `],
})
export class SearchResultsComponent implements OnInit {
  searchResults$: Observable<SearchResult[]>;
  searching$: Observable<boolean>;
  searchQuery$: Observable<string>;

  constructor(
    private store: Store,
    private route: ActivatedRoute,
  ) {
    this.searchResults$ = this.store.select(selectSearchResults);
    this.searching$ = this.store.select(selectSearching);
    this.searchQuery$ = this.store.select(selectSearchQuery);
  }

  ngOnInit(): void {
    // Trigger search from URL query params
    this.route.queryParams.subscribe((params) => {
      const q = params['q'];
      if (q) {
        this.store.dispatch(DocActions.semanticSearch({ query: q }));
      }
    });
  }
}
