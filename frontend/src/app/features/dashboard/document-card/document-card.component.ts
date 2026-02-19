/**
 * DocuMind — Document Card Component
 *
 * Displays a single document as a card with status badge,
 * metadata preview, and action buttons.
 */

import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Document } from '../../../shared/services/document.service';

@Component({
    selector: 'app-document-card',
    standalone: true,
    imports: [CommonModule, RouterLink],
    template: `
    <div class="doc-card card" [routerLink]="['/document', doc.id]">
      <!-- Card Header -->
      <div class="card-header">
        <div class="file-icon">
          <span class="material-icons-round">description</span>
        </div>
        <div class="card-meta">
          <h3 class="card-title">{{ doc.title }}</h3>
          <p class="card-date">{{ doc.created_at | date:'dd MMM yyyy, HH:mm' }}</p>
        </div>
        <span class="badge" [ngClass]="getStatusClass()">
          <span class="status-dot"></span>
          {{ getStatusLabel() }}
        </span>
      </div>

      <!-- AI Result Preview -->
      @if (doc.ai_result) {
        <div class="card-body">
          <div class="entity-grid">
            @if (doc.ai_result.empresa) {
              <div class="entity">
                <span class="entity-label">Empresa</span>
                <span class="entity-value">{{ doc.ai_result.empresa }}</span>
              </div>
            }
            @if (doc.ai_result.tipo_documento) {
              <div class="entity">
                <span class="entity-label">Tipo</span>
                <span class="entity-value">{{ doc.ai_result.tipo_documento }}</span>
              </div>
            }
            @if (doc.ai_result.monto_total != null) {
              <div class="entity">
                <span class="entity-label">Monto</span>
                <span class="entity-value highlight">
                  {{ doc.ai_result.moneda || '$' }} {{ doc.ai_result.monto_total | number:'1.2-2' }}
                </span>
              </div>
            }
            @if (doc.ai_result.fecha_vencimiento) {
              <div class="entity">
                <span class="entity-label">Vencimiento</span>
                <span class="entity-value">{{ doc.ai_result.fecha_vencimiento }}</span>
              </div>
            }
          </div>
        </div>
      }

      <!-- Card Footer -->
      <div class="card-footer">
        <span class="page-count">
          <span class="material-icons-round">layers</span>
          {{ doc.page_count }} páginas
        </span>
        <button class="btn-icon" (click)="onDelete($event)" title="Eliminar">
          <span class="material-icons-round">delete_outline</span>
        </button>
      </div>
    </div>
  `,
    styles: [`
    .doc-card {
      padding: 20px;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .card-header {
      display: flex;
      align-items: flex-start;
      gap: 12px;
    }
    .file-icon {
      width: 44px;
      height: 44px;
      border-radius: var(--radius-sm);
      background: rgba(99, 102, 241, 0.12);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .file-icon .material-icons-round {
      font-size: 24px;
      color: var(--color-accent-primary);
    }
    .card-meta { flex: 1; min-width: 0; }
    .card-title {
      font-size: 0.95rem;
      font-weight: 600;
      color: var(--color-text-primary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .card-date {
      font-size: 0.75rem;
      color: var(--color-text-muted);
      margin-top: 2px;
    }

    .status-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: currentColor;
    }

    .card-body { padding-top: 4px; }
    .entity-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
    .entity {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .entity-label {
      font-size: 0.7rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--color-text-muted);
      font-weight: 600;
    }
    .entity-value {
      font-size: 0.85rem;
      color: var(--color-text-secondary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .entity-value.highlight {
      color: var(--color-success);
      font-weight: 600;
    }

    .card-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-top: 8px;
      border-top: 1px solid var(--color-border);
    }
    .page-count {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 0.75rem;
      color: var(--color-text-muted);
    }
    .page-count .material-icons-round { font-size: 16px; }

    .btn-icon {
      background: none;
      border: none;
      color: var(--color-text-muted);
      cursor: pointer;
      padding: 4px;
      border-radius: 4px;
      transition: all var(--transition-fast);
      display: flex;
    }
    .btn-icon:hover {
      color: var(--color-error);
      background: rgba(239, 68, 68, 0.1);
    }
    .btn-icon .material-icons-round { font-size: 18px; }
  `],
})
export class DocumentCardComponent {
    @Input({ required: true }) doc!: Document;
    @Output() delete = new EventEmitter<string>();

    getStatusClass(): string {
        const map: Record<string, string> = {
            PENDING: 'badge-pending',
            PROCESSING: 'badge-processing',
            ANALYZED: 'badge-analyzed',
            ERROR: 'badge-error',
        };
        return map[this.doc.status] || 'badge-pending';
    }

    getStatusLabel(): string {
        const map: Record<string, string> = {
            PENDING: 'Pendiente',
            PROCESSING: 'Procesando',
            ANALYZED: 'Analizado',
            ERROR: 'Error',
        };
        return map[this.doc.status] || this.doc.status;
    }

    onDelete(event: Event): void {
        event.stopPropagation();
        event.preventDefault();
        if (confirm(`¿Eliminar "${this.doc.title}"?`)) {
            this.delete.emit(this.doc.id);
        }
    }
}
