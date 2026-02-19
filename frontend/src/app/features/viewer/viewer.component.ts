/**
 * DocuMind — Document Viewer Component
 *
 * Split-panel layout:
 * - Left: PDF viewer (placeholder for ng2-pdf-viewer integration)
 * - Right: Metadata panel with AI extraction results + edit capability
 */

import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DocumentService, Document, AIResult } from '../../shared/services/document.service';

@Component({
    selector: 'app-viewer',
    standalone: true,
    imports: [CommonModule, FormsModule],
    template: `
    <div class="viewer-container">
      @if (loading()) {
        <div class="loading-state">
          <span class="material-icons-round spinner">autorenew</span>
          <p>Cargando documento...</p>
        </div>
      } @else if (document()) {
        <!-- Toolbar -->
        <div class="viewer-toolbar glass-panel">
          <button class="btn-secondary btn-sm" (click)="goBack()">
            <span class="material-icons-round">arrow_back</span>
            Volver
          </button>
          <h2 class="toolbar-title">{{ document()!.title }}</h2>
          <div class="toolbar-actions">
            <span class="badge" [ngClass]="getStatusClass()">
              {{ getStatusLabel() }}
            </span>
            <button class="btn-secondary btn-sm" (click)="reprocess()" [disabled]="reprocessing()">
              <span class="material-icons-round" [class.spinner]="reprocessing()">refresh</span>
              Reprocesar
            </button>
          </div>
        </div>

        <!-- Split Panel -->
        <div class="viewer-panels">
          <!-- Left: PDF Preview -->
          <div class="panel-pdf glass-panel">
            <div class="pdf-header">
              <span class="material-icons-round">picture_as_pdf</span>
              <span>Vista del Documento — {{ document()!.page_count }} páginas</span>
            </div>
            <div class="pdf-content">
              <!-- Raw text view (shows extracted text) -->
              <div class="text-preview">
                @if (document()!.raw_text) {
                  <pre class="raw-text">{{ document()!.raw_text }}</pre>
                } @else {
                  <div class="pdf-placeholder">
                    <span class="material-icons-round">hourglass_top</span>
                    <p>El texto se mostrará cuando se complete el análisis</p>
                  </div>
                }
              </div>
            </div>
          </div>

          <!-- Right: Metadata Panel -->
          <div class="panel-meta glass-panel">
            <div class="meta-header">
              <h3>
                <span class="material-icons-round">psychology</span>
                Datos Extraídos por IA
              </h3>
              @if (!editing()) {
                <button class="btn-secondary btn-sm" (click)="startEditing()">
                  <span class="material-icons-round">edit</span>
                  Editar
                </button>
              }
            </div>

            @if (document()!.ai_result) {
              <div class="meta-grid">
                <!-- Empresa -->
                <div class="meta-field">
                  <label>
                    <span class="material-icons-round">business</span>
                    Empresa
                  </label>
                  @if (editing()) {
                    <input class="input-field" [(ngModel)]="editData.empresa"
                      placeholder="Nombre de la empresa" />
                  } @else {
                    <span class="meta-value">{{ document()!.ai_result!.empresa || '—' }}</span>
                  }
                </div>

                <!-- Tipo Documento -->
                <div class="meta-field">
                  <label>
                    <span class="material-icons-round">category</span>
                    Tipo de Documento
                  </label>
                  @if (editing()) {
                    <select class="input-field" [(ngModel)]="editData.tipo_documento">
                      <option value="">Seleccionar...</option>
                      <option value="Contrato">Contrato</option>
                      <option value="Factura">Factura</option>
                      <option value="Informe">Informe</option>
                      <option value="Legal">Legal</option>
                      <option value="Otro">Otro</option>
                    </select>
                  } @else {
                    <span class="meta-value">{{ document()!.ai_result!.tipo_documento || '—' }}</span>
                  }
                </div>

                <!-- Monto -->
                <div class="meta-field">
                  <label>
                    <span class="material-icons-round">payments</span>
                    Monto Total
                  </label>
                  @if (editing()) {
                    <input class="input-field" type="number" [(ngModel)]="editData.monto_total"
                      placeholder="0.00" />
                  } @else {
                    <span class="meta-value highlight">
                      @if (document()!.ai_result!.monto_total != null) {
                        {{ document()!.ai_result!.moneda || '$' }}
                        {{ document()!.ai_result!.monto_total | number:'1.2-2' }}
                      } @else {
                        —
                      }
                    </span>
                  }
                </div>

                <!-- Moneda -->
                <div class="meta-field">
                  <label>
                    <span class="material-icons-round">currency_exchange</span>
                    Moneda
                  </label>
                  @if (editing()) {
                    <input class="input-field" [(ngModel)]="editData.moneda"
                      placeholder="USD, COP, EUR..." />
                  } @else {
                    <span class="meta-value">{{ document()!.ai_result!.moneda || '—' }}</span>
                  }
                </div>

                <!-- Fecha Vencimiento -->
                <div class="meta-field full-width">
                  <label>
                    <span class="material-icons-round">event</span>
                    Fecha de Vencimiento
                  </label>
                  @if (editing()) {
                    <input class="input-field" type="date" [(ngModel)]="editData.fecha_vencimiento" />
                  } @else {
                    <span class="meta-value">{{ document()!.ai_result!.fecha_vencimiento || '—' }}</span>
                  }
                </div>

                <!-- Resumen -->
                <div class="meta-field full-width">
                  <label>
                    <span class="material-icons-round">summarize</span>
                    Resumen
                  </label>
                  @if (editing()) {
                    <textarea class="input-field textarea" [(ngModel)]="editData.resumen"
                      rows="4" placeholder="Resumen del documento..."></textarea>
                  } @else {
                    <span class="meta-value summary">{{ document()!.ai_result!.resumen || '—' }}</span>
                  }
                </div>
              </div>

              <!-- Edit Actions -->
              @if (editing()) {
                <div class="edit-actions">
                  <button class="btn-secondary" (click)="cancelEditing()">Cancelar</button>
                  <button class="btn-primary" (click)="saveEdits()" [disabled]="saving()">
                    @if (saving()) {
                      <span class="material-icons-round spinner">sync</span>
                    } @else {
                      <span class="material-icons-round">save</span>
                    }
                    Guardar Correcciones
                  </button>
                </div>
              }
            } @else {
              <div class="meta-empty">
                <span class="material-icons-round">pending</span>
                <p>Los datos extraídos aparecerán aquí cuando termine el análisis</p>
              </div>
            }

            <!-- Error Message -->
            @if (document()!.error_message) {
              <div class="error-panel">
                <span class="material-icons-round">warning</span>
                <div>
                  <strong>Error en el procesamiento:</strong>
                  <p>{{ document()!.error_message }}</p>
                </div>
              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
    styles: [`
    .viewer-container {
      height: calc(100vh - 64px);
      display: flex;
      flex-direction: column;
      padding: 16px;
      gap: 12px;
    }

    .loading-state {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      color: var(--color-text-muted);
    }
    .loading-state .material-icons-round { font-size: 48px; margin-bottom: 12px; }

    /* ── Toolbar ─────────────────────────────────────────── */
    .viewer-toolbar {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 12px 20px;
      flex-shrink: 0;
    }
    .toolbar-title {
      flex: 1;
      font-size: 1rem;
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .toolbar-actions { display: flex; align-items: center; gap: 12px; }
    .btn-sm { padding: 6px 14px; font-size: 0.8rem; }

    /* ── Split Panels ────────────────────────────────────── */
    .viewer-panels {
      flex: 1;
      display: grid;
      grid-template-columns: 1fr 420px;
      gap: 12px;
      min-height: 0;
    }

    .panel-pdf, .panel-meta {
      overflow-y: auto;
      padding: 20px;
    }

    .pdf-header {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 0.85rem;
      color: var(--color-text-secondary);
      font-weight: 500;
      margin-bottom: 16px;
    }
    .pdf-header .material-icons-round { font-size: 20px; color: var(--color-error); }

    .text-preview { flex: 1; }
    .raw-text {
      font-family: 'JetBrains Mono', monospace, var(--font-primary);
      font-size: 0.82rem;
      line-height: 1.8;
      color: var(--color-text-secondary);
      white-space: pre-wrap;
      word-break: break-word;
    }
    .pdf-placeholder {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 80px 24px;
      color: var(--color-text-muted);
      text-align: center;
    }
    .pdf-placeholder .material-icons-round { font-size: 48px; margin-bottom: 12px; }

    /* ── Metadata Panel ──────────────────────────────────── */
    .meta-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 24px;
    }
    .meta-header h3 {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 1rem;
      font-weight: 600;
    }
    .meta-header h3 .material-icons-round {
      color: var(--color-accent-primary);
    }

    .meta-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
    }
    .meta-field {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .meta-field.full-width { grid-column: 1 / -1; }
    .meta-field label {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--color-text-muted);
      font-weight: 600;
    }
    .meta-field label .material-icons-round { font-size: 16px; }
    .meta-value {
      font-size: 0.9rem;
      color: var(--color-text-primary);
      font-weight: 500;
    }
    .meta-value.highlight { color: var(--color-success); font-weight: 700; }
    .meta-value.summary { font-weight: 400; color: var(--color-text-secondary); line-height: 1.6; }

    .textarea { resize: vertical; min-height: 100px; }

    .edit-actions {
      display: flex;
      justify-content: flex-end;
      gap: 12px;
      margin-top: 24px;
      padding-top: 16px;
      border-top: 1px solid var(--color-border);
    }

    .meta-empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 48px 16px;
      color: var(--color-text-muted);
      text-align: center;
    }
    .meta-empty .material-icons-round { font-size: 40px; margin-bottom: 12px; }

    .error-panel {
      display: flex;
      gap: 12px;
      padding: 16px;
      margin-top: 24px;
      border-radius: var(--radius-sm);
      background: rgba(239, 68, 68, 0.08);
      border: 1px solid rgba(239, 68, 68, 0.2);
      color: var(--color-error);
      font-size: 0.85rem;
    }
    .error-panel .material-icons-round { font-size: 24px; flex-shrink: 0; }
    .error-panel p { margin-top: 4px; font-size: 0.8rem; }

    @media (max-width: 900px) {
      .viewer-panels { grid-template-columns: 1fr; }
    }
  `],
})
export class ViewerComponent implements OnInit {
    document = signal<Document | null>(null);
    loading = signal(true);
    editing = signal(false);
    saving = signal(false);
    reprocessing = signal(false);

    editData: Partial<AIResult> = {};

    constructor(
        private route: ActivatedRoute,
        private router: Router,
        private documentService: DocumentService,
    ) { }

    ngOnInit(): void {
        const id = this.route.snapshot.paramMap.get('id');
        if (id) {
            this.documentService.getDocument(id).subscribe({
                next: (doc) => {
                    this.document.set(doc);
                    this.loading.set(false);
                },
                error: () => {
                    this.loading.set(false);
                    this.router.navigate(['/dashboard']);
                },
            });
        }
    }

    goBack(): void {
        this.router.navigate(['/dashboard']);
    }

    getStatusClass(): string {
        const map: Record<string, string> = {
            PENDING: 'badge-pending', PROCESSING: 'badge-processing',
            ANALYZED: 'badge-analyzed', ERROR: 'badge-error',
        };
        return map[this.document()?.status || ''] || '';
    }

    getStatusLabel(): string {
        const map: Record<string, string> = {
            PENDING: 'Pendiente', PROCESSING: 'Procesando',
            ANALYZED: 'Analizado', ERROR: 'Error',
        };
        return map[this.document()?.status || ''] || '';
    }

    startEditing(): void {
        const aiResult = this.document()?.ai_result;
        if (aiResult) {
            this.editData = { ...aiResult };
            this.editing.set(true);
        }
    }

    cancelEditing(): void {
        this.editing.set(false);
        this.editData = {};
    }

    saveEdits(): void {
        const doc = this.document();
        if (!doc) return;

        this.saving.set(true);
        this.documentService.updateAIResult(doc.id, this.editData).subscribe({
            next: (updated) => {
                this.document.set(updated);
                this.editing.set(false);
                this.saving.set(false);
            },
            error: () => this.saving.set(false),
        });
    }

    reprocess(): void {
        const doc = this.document();
        if (!doc) return;

        this.reprocessing.set(true);
        this.documentService.reprocessDocument(doc.id).subscribe({
            next: () => {
                this.document.update(d => d ? { ...d, status: 'PROCESSING' as const } : d);
                this.reprocessing.set(false);
            },
            error: () => this.reprocessing.set(false),
        });
    }
}
