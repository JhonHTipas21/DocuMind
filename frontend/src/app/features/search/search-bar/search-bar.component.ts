/**
 * DocuMind — Omnisearch Bar
 *
 * Smart search input that supports semantic queries like:
 * "Contratos firmados con proveedores de tecnología el mes pasado"
 * Dispatches NgRx search actions with debounce.
 */

import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Store } from '@ngrx/store';
import * as DocActions from '../../../store/documents/documents.actions';

@Component({
    selector: 'app-search-bar',
    standalone: true,
    imports: [CommonModule, FormsModule],
    template: `
    <div class="search-wrapper">
      <span class="search-icon material-icons-round">search</span>
      <input
        type="text"
        class="search-input"
        [(ngModel)]="query"
        (keydown.enter)="onSearch()"
        placeholder="Busca en tus documentos con lenguaje natural..."
        autocomplete="off"
      />
      @if (query) {
        <button class="clear-btn" (click)="clearSearch()">
          <span class="material-icons-round">close</span>
        </button>
      }
    </div>
  `,
    styles: [`
    .search-wrapper {
      position: relative;
      display: flex;
      align-items: center;
    }
    .search-icon {
      position: absolute;
      left: 12px;
      font-size: 20px;
      color: var(--color-text-muted);
      pointer-events: none;
    }
    .search-input {
      width: 100%;
      padding: 9px 40px 9px 40px;
      background: var(--color-bg-secondary);
      border: 1px solid var(--color-border);
      border-radius: 24px;
      color: var(--color-text-primary);
      font-family: var(--font-primary);
      font-size: 0.85rem;
      outline: none;
      transition: all var(--transition-fast);
    }
    .search-input:focus {
      border-color: var(--color-accent-primary);
      box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.12);
      background: var(--color-bg-card);
    }
    .search-input::placeholder { color: var(--color-text-muted); }
    .clear-btn {
      position: absolute;
      right: 8px;
      background: none;
      border: none;
      color: var(--color-text-muted);
      cursor: pointer;
      display: flex;
      padding: 4px;
      border-radius: 50%;
      transition: all var(--transition-fast);
    }
    .clear-btn:hover { color: var(--color-text-primary); background: rgba(255,255,255,0.05); }
    .clear-btn .material-icons-round { font-size: 18px; }
  `],
})
export class SearchBarComponent {
    query = '';

    constructor(
        private store: Store,
        private router: Router,
    ) { }

    onSearch(): void {
        if (this.query.trim().length >= 3) {
            this.store.dispatch(DocActions.semanticSearch({ query: this.query.trim() }));
            this.router.navigate(['/search'], {
                queryParams: { q: this.query.trim() },
            });
        }
    }

    clearSearch(): void {
        this.query = '';
        this.store.dispatch(DocActions.clearSearch());
    }
}
