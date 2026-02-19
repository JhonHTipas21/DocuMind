/**
 * DocuMind — Dashboard Component
 *
 * Main document management view with:
 * - Stats overview cards
 * - Upload dialog
 * - Document card grid with filtering
 */

import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Store } from '@ngrx/store';
import { interval, Observable, Subscription } from 'rxjs';
import { Document } from '../../shared/services/document.service';
import { DocumentCardComponent } from './document-card/document-card.component';
import * as DocActions from '../../store/documents/documents.actions';
import {
  selectDocuments,
  selectDocumentsLoading,
  selectUploading,
  selectDocumentStats,
} from '../../store/documents/documents.selectors';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, DocumentCardComponent],
  template: `
    <div class="page-container">
      <!-- Header -->
      <div class="dash-header">
        <div class="page-header">
          <h1>Dashboard</h1>
          <p>Gestiona tus documentos inteligentes</p>
        </div>
        <button class="btn-primary" (click)="showUpload.set(true)">
          <span class="material-icons-round">cloud_upload</span>
          Subir Documento
        </button>
      </div>

      <!-- Stats Cards -->
      <div class="stats-grid animate-in">
        <div class="stat-card">
          <div class="stat-icon total">
            <span class="material-icons-round">folder</span>
          </div>
          <div class="stat-info">
            <span class="stat-value">{{ (stats$ | async)?.total || 0 }}</span>
            <span class="stat-label">Total Documentos</span>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon analyzed">
            <span class="material-icons-round">check_circle</span>
          </div>
          <div class="stat-info">
            <span class="stat-value">{{ (stats$ | async)?.analyzed || 0 }}</span>
            <span class="stat-label">Analizados</span>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon processing">
            <span class="material-icons-round">sync</span>
          </div>
          <div class="stat-info">
            <span class="stat-value">{{ (stats$ | async)?.processing || 0 }}</span>
            <span class="stat-label">En Proceso</span>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon error">
            <span class="material-icons-round">error</span>
          </div>
          <div class="stat-info">
            <span class="stat-value">{{ (stats$ | async)?.errors || 0 }}</span>
            <span class="stat-label">Con Error</span>
          </div>
        </div>
      </div>

      <!-- Filter Bar -->
      <div class="filter-bar">
        <div class="filter-tabs">
          <button
            class="filter-tab"
            [class.active]="activeFilter() === ''"
            (click)="filterByStatus('')"
          >Todos</button>
          <button
            class="filter-tab"
            [class.active]="activeFilter() === 'ANALYZED'"
            (click)="filterByStatus('ANALYZED')"
          >Analizados</button>
          <button
            class="filter-tab"
            [class.active]="activeFilter() === 'PROCESSING'"
            (click)="filterByStatus('PROCESSING')"
          >Procesando</button>
          <button
            class="filter-tab"
            [class.active]="activeFilter() === 'ERROR'"
            (click)="filterByStatus('ERROR')"
          >Errores</button>
        </div>
      </div>

      <!-- Document Grid -->
      @if (loading$ | async) {
        <div class="loading-state">
          <span class="material-icons-round spinner">autorenew</span>
          <p>Cargando documentos...</p>
        </div>
      } @else {
        <div class="doc-grid">
          @for (doc of documents$ | async; track doc.id) {
            <app-document-card
              [doc]="doc"
              (delete)="onDelete($event)"
            />
          } @empty {
            <div class="empty-state">
              <span class="material-icons-round">inbox</span>
              <h3>No hay documentos</h3>
              <p>Sube tu primer PDF para comenzar el análisis inteligente</p>
              <button class="btn-primary" (click)="showUpload.set(true)">
                <span class="material-icons-round">cloud_upload</span>
                Subir Documento
              </button>
            </div>
          }
        </div>
      }

      <!-- Upload Modal -->
      @if (showUpload()) {
        <div class="modal-overlay" (click)="showUpload.set(false)">
          <div class="modal glass-panel animate-in" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h2>Subir Documento PDF</h2>
              <button class="btn-icon" (click)="showUpload.set(false)">
                <span class="material-icons-round">close</span>
              </button>
            </div>

            <div class="upload-zone"
              [class.dragover]="isDragover()"
              (dragover)="onDragOver($event)"
              (dragleave)="isDragover.set(false)"
              (drop)="onDrop($event)"
              (click)="fileInput.click()">
              <input
                #fileInput
                type="file"
                accept=".pdf"
                (change)="onFileSelect($event)"
                hidden
              />
              @if (!selectedFile()) {
                <span class="material-icons-round upload-icon">cloud_upload</span>
                <p class="upload-text">Arrastra tu PDF aquí o haz clic para seleccionar</p>
                <p class="upload-hint">Máximo 50 MB • Solo archivos PDF</p>
              } @else {
                <span class="material-icons-round upload-icon selected">description</span>
                <p class="upload-text">{{ selectedFile()!.name }}</p>
                <p class="upload-hint">{{ (selectedFile()!.size / 1024 / 1024).toFixed(2) }} MB</p>
              }
            </div>

            <div class="modal-form">
              <div class="form-group">
                <label for="upload_title">Título (opcional)</label>
                <input
                  id="upload_title"
                  type="text"
                  class="input-field"
                  [(ngModel)]="uploadTitle"
                  placeholder="Se usará el nombre del archivo si se deja vacío"
                />
              </div>
              <div class="form-group">
                <label for="upload_desc">Descripción (opcional)</label>
                <textarea
                  id="upload_desc"
                  class="input-field textarea"
                  [(ngModel)]="uploadDescription"
                  placeholder="Breve descripción del documento..."
                  rows="3"
                ></textarea>
              </div>
            </div>

            <div class="modal-actions">
              <button class="btn-secondary" (click)="showUpload.set(false)">Cancelar</button>
              <button
                class="btn-primary"
                [disabled]="!selectedFile() || (uploading$ | async)"
                (click)="onUpload()">
                @if (uploading$ | async) {
                  <span class="material-icons-round spinner">sync</span>
                  Subiendo...
                } @else {
                  <span class="material-icons-round">upload_file</span>
                  Subir y Analizar
                }
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .dash-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      margin-bottom: 32px;
    }

    /* ── Stats Grid ─────────────────────────────────────── */
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 16px;
      margin-bottom: 32px;
    }
    .stat-card {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 20px;
      background: var(--color-bg-card);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-md);
    }
    .stat-icon {
      width: 48px;
      height: 48px;
      border-radius: var(--radius-sm);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .stat-icon.total { background: rgba(99, 102, 241, 0.12); color: var(--color-accent-primary); }
    .stat-icon.analyzed { background: rgba(16, 185, 129, 0.12); color: var(--color-success); }
    .stat-icon.processing { background: rgba(59, 130, 246, 0.12); color: var(--color-info); }
    .stat-icon.error { background: rgba(239, 68, 68, 0.12); color: var(--color-error); }
    .stat-icon .material-icons-round { font-size: 24px; }
    .stat-info { display: flex; flex-direction: column; }
    .stat-value { font-size: 1.5rem; font-weight: 700; }
    .stat-label { font-size: 0.75rem; color: var(--color-text-muted); text-transform: uppercase; letter-spacing: 0.04em; }

    /* ── Filter Bar ─────────────────────────────────────── */
    .filter-bar { margin-bottom: 24px; }
    .filter-tabs { display: flex; gap: 4px; background: var(--color-bg-secondary); padding: 4px; border-radius: var(--radius-sm); width: fit-content; }
    .filter-tab {
      padding: 8px 16px;
      font-size: 0.8rem;
      font-weight: 500;
      color: var(--color-text-secondary);
      background: none;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      transition: all var(--transition-fast);
    }
    .filter-tab:hover { color: var(--color-text-primary); }
    .filter-tab.active { background: var(--color-accent-primary); color: white; }

    /* ── Document Grid ──────────────────────────────────── */
    .doc-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
      gap: 16px;
    }

    /* ── Loading & Empty States ─────────────────────────── */
    .loading-state, .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 80px 24px;
      color: var(--color-text-muted);
    }
    .loading-state .material-icons-round,
    .empty-state .material-icons-round {
      font-size: 56px;
      margin-bottom: 16px;
      opacity: 0.5;
    }
    .empty-state h3 { color: var(--color-text-secondary); margin-bottom: 8px; }
    .empty-state p { margin-bottom: 24px; }

    /* ── Modal ───────────────────────────────────────────── */
    .modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.6);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 2000;
      padding: 24px;
    }
    .modal {
      width: 100%;
      max-width: 520px;
      padding: 28px;
    }
    .modal-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 24px; }
    .modal-header h2 { font-size: 1.2rem; font-weight: 700; }
    .btn-icon {
      background: none; border: none; color: var(--color-text-muted);
      cursor: pointer; padding: 4px; border-radius: 4px; display: flex;
      transition: all var(--transition-fast);
    }
    .btn-icon:hover { color: var(--color-text-primary); background: rgba(255,255,255,0.05); }

    .upload-zone {
      border: 2px dashed var(--color-border);
      border-radius: var(--radius-md);
      padding: 40px 24px;
      text-align: center;
      cursor: pointer;
      transition: all var(--transition-base);
      margin-bottom: 20px;
    }
    .upload-zone:hover, .upload-zone.dragover {
      border-color: var(--color-accent-primary);
      background: rgba(99, 102, 241, 0.05);
    }
    .upload-icon { font-size: 48px; color: var(--color-text-muted); margin-bottom: 12px; }
    .upload-icon.selected { color: var(--color-accent-primary); }
    .upload-text { font-size: 0.9rem; color: var(--color-text-secondary); margin-bottom: 4px; }
    .upload-hint { font-size: 0.75rem; color: var(--color-text-muted); }

    .modal-form { display: flex; flex-direction: column; gap: 16px; margin-bottom: 24px; }
    .form-group { display: flex; flex-direction: column; gap: 6px; }
    .form-group label { font-size: 0.85rem; font-weight: 500; color: var(--color-text-secondary); }
    .textarea { resize: vertical; min-height: 80px; }

    .modal-actions { display: flex; justify-content: flex-end; gap: 12px; }
  `],
})
export class DashboardComponent implements OnInit, OnDestroy {
  documents$: Observable<Document[]>;
  loading$: Observable<boolean>;
  uploading$: Observable<boolean>;
  stats$: Observable<{ total: number; analyzed: number; processing: number; errors: number }>;

  showUpload = signal(false);
  selectedFile = signal<File | null>(null);
  isDragover = signal(false);
  activeFilter = signal('');
  uploadTitle = '';
  uploadDescription = '';

  private pollSubscription?: Subscription;

  constructor(private store: Store) {
    this.documents$ = this.store.select(selectDocuments);
    this.loading$ = this.store.select(selectDocumentsLoading);
    this.uploading$ = this.store.select(selectUploading);
    this.stats$ = this.store.select(selectDocumentStats);
  }

  ngOnInit(): void {
    this.store.dispatch(DocActions.loadDocuments({}));
    this.startPolling();
  }

  ngOnDestroy(): void {
    this.stopPolling();
  }

  private startPolling(): void {
    // Poll every 10 seconds if there are documents in processing/pending state
    this.pollSubscription = interval(10000).subscribe(() => {
      this.documents$.subscribe((docs: Document[]) => {
        const hasProcessing = docs.some((d: Document) => d.status === 'PROCESSING' || d.status === 'PENDING');
        if (hasProcessing) {
          this.store.dispatch(DocActions.loadDocuments({
            status: this.activeFilter() || undefined
          }));
        }
      }).unsubscribe();
    });
  }

  private stopPolling(): void {
    if (this.pollSubscription) {
      this.pollSubscription.unsubscribe();
    }
  }

  filterByStatus(status: string): void {
    this.activeFilter.set(status);
    this.store.dispatch(DocActions.loadDocuments({ status: status || undefined }));
  }

  onFileSelect(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) {
      this.selectedFile.set(input.files[0]);
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragover.set(true);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragover.set(false);
    const file = event.dataTransfer?.files[0];
    if (file && file.type === 'application/pdf') {
      this.selectedFile.set(file);
    }
  }

  onUpload(): void {
    const file = this.selectedFile();
    if (!file) return;

    this.store.dispatch(DocActions.uploadDocument({
      file,
      title: this.uploadTitle || undefined,
      description: this.uploadDescription || undefined,
    }));

    // Reset modal after upload
    this.showUpload.set(false);
    this.selectedFile.set(null);
    this.uploadTitle = '';
    this.uploadDescription = '';
  }

  onDelete(id: string): void {
    this.store.dispatch(DocActions.deleteDocument({ id }));
  }
}
