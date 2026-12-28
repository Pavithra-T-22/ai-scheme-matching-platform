import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  ExternalLink,
  FileStack,
  FileText,
  Layers,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { DataError, DataLoading } from '../../components/common/DataState.jsx';
import DashboardNotice from '../../components/dashboard/DashboardNotice.jsx';
import DashboardPanel from '../../components/dashboard/DashboardPanel.jsx';
import PageHeader from '../../components/dashboard/PageHeader.jsx';
import StatCard from '../../components/dashboard/StatCard.jsx';
import usePageTitle from '../../hooks/usePageTitle.js';
import {
  AdminDocumentsApiError,
  fetchIndexedDocuments,
  getSessionAccessToken,
  uploadDocument,
} from '../../lib/adminDocumentsApi.js';

const MAX_PDF_MB = 15;
const MAX_PDF_BYTES = MAX_PDF_MB * 1024 * 1024;

const LANGUAGE_LABELS = {
  en: 'English',
  ta: 'Tamil',
  hi: 'Hindi',
};

const EMPTY_FORM = {
  document_name: '',
  scheme_name: '',
  official_source_url: '',
  source_title: '',
  verification_date: '',
  language: 'en',
};

const EMPTY_UPLOAD_STATE = {
  status: 'idle',
  percent: 0,
  message: '',
};

const FIELD_IDS = {
  file: 'adoc-file',
  document_name: 'adoc-document-name',
  scheme_name: 'adoc-scheme-name',
  official_source_url: 'adoc-source-url',
  source_title: 'adoc-source-title',
  verification_date: 'adoc-verification-date',
  language: 'adoc-language',
};

function getSafeUrl(value) {
  try {
    const url = new URL(String(value ?? ''));
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return null;
    }
    return url;
  } catch {
    return null;
  }
}

function getSourceLabel(value) {
  const url = getSafeUrl(value);
  if (!url) {
    return value || 'Source URL not available';
  }
  const host = url.hostname.replace(/^www\./, '');
  const path = url.pathname && url.pathname !== '/' ? url.pathname : '';
  return `${host}${path}`;
}

function formatDateTime(value) {
  if (!value) {
    return 'Not recorded';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function formatVerificationDate(value) {
  if (!value || value === 'Not stated') {
    return 'Not stated';
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function validateUpload(form, file) {
  const errors = {};
  const documentName = form.document_name.trim();
  const schemeName = form.scheme_name.trim();
  const sourceUrl = form.official_source_url.trim();

  if (!documentName) {
    errors.document_name = 'Enter the official document name.';
  } else if (documentName.length < 2) {
    errors.document_name = 'Enter at least 2 characters for the document name.';
  }

  if (!schemeName) {
    errors.scheme_name = 'Enter the official scheme name.';
  } else if (schemeName.length < 2) {
    errors.scheme_name = 'Enter at least 2 characters for the scheme name.';
  }

  if (!sourceUrl) {
    errors.official_source_url = 'Enter the official government source URL.';
  } else {
    const url = getSafeUrl(sourceUrl);
    if (!url) {
      errors.official_source_url = 'Enter a valid http or https URL.';
    }
  }

  if (!file) {
    errors.file = 'Choose a PDF file to upload.';
  } else if (!file.name.toLowerCase().endsWith('.pdf')) {
    errors.file = 'Only PDF files are accepted.';
  } else if (file.size === 0) {
    errors.file = 'The PDF file is empty.';
  } else if (file.size > MAX_PDF_BYTES) {
    errors.file = `The PDF file must be ${MAX_PDF_MB} MB or smaller.`;
  }

  if (form.verification_date) {
    const date = new Date(`${form.verification_date}T00:00:00`);
    if (Number.isNaN(date.getTime())) {
      errors.verification_date = 'Enter a valid verification date.';
    }
  }

  return errors;
}

function focusFirstError(errors) {
  const firstKey = Object.keys(errors)[0];
  if (firstKey && FIELD_IDS[firstKey]) {
    document.getElementById(FIELD_IDS[firstKey])?.focus();
  }
}

export default function AdminDocumentsPage() {
  usePageTitle('Admin Document Management | StartupGrowth');

  const mountedRef = useRef(true);
  const listRequestRef = useRef(0);
  const uploadInFlightRef = useRef(false);
  const fileInputRef = useRef(null);

  const [documents, setDocuments] = useState([]);
  const [documentCount, setDocumentCount] = useState(0);
  const [chunkCount, setChunkCount] = useState(0);
  const [listLoading, setListLoading] = useState(true);
  const [listLoaded, setListLoaded] = useState(false);
  const [listError, setListError] = useState('');

  const [form, setForm] = useState(EMPTY_FORM);
  const [selectedFile, setSelectedFile] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [uploadState, setUploadState] = useState(EMPTY_UPLOAD_STATE);

  const busy =
    uploadState.status === 'uploading' ||
    uploadState.status === 'indexing';

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      listRequestRef.current += 1;
    };
  }, []);

  const loadDocuments = useCallback(async () => {
    const requestId = listRequestRef.current + 1;
    listRequestRef.current = requestId;
    setListLoading(true);
    setListError('');

    try {
      const token = await getSessionAccessToken();
      const data = await fetchIndexedDocuments(token);

      if (!mountedRef.current || requestId !== listRequestRef.current) {
        return;
      }

      const nextDocuments = data.documents;
      const nextChunkCount = Number(data.chunk_count ?? 0);
      setDocuments(nextDocuments);
      setDocumentCount(
        Number.isFinite(Number(data.document_count))
          ? Number(data.document_count)
          : nextDocuments.length,
      );
      setChunkCount(Number.isFinite(nextChunkCount) ? nextChunkCount : 0);
      setListLoaded(true);
    } catch (error) {
      if (!mountedRef.current || requestId !== listRequestRef.current) {
        return;
      }
      const message =
        error instanceof AdminDocumentsApiError
          ? error.message
          : 'Could not load indexed documents. Try again.';
      setListError(message);
      setListLoaded(true);
    } finally {
      if (mountedRef.current && requestId === listRequestRef.current) {
        setListLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  function clearFormFields() {
    setForm(EMPTY_FORM);
    setSelectedFile(null);
    setFieldErrors({});
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function updateField(field) {
    return (event) => {
      setForm((current) => ({ ...current, [field]: event.target.value }));
      setFieldErrors((current) =>
        current[field] ? { ...current, [field]: '' } : current,
      );
      if (uploadState.status === 'error') {
        setUploadState(EMPTY_UPLOAD_STATE);
      }
    };
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0] || null;
    setSelectedFile(file);
    setFieldErrors((current) => ({ ...current, file: '' }));
    if (uploadState.status === 'error') {
      setUploadState(EMPTY_UPLOAD_STATE);
    }
  }

  function handleClearForm() {
    if (busy) {
      return;
    }
    clearFormFields();
    setUploadState(EMPTY_UPLOAD_STATE);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (uploadInFlightRef.current) {
      return;
    }

    setUploadState(EMPTY_UPLOAD_STATE);
    const errors = validateUpload(form, selectedFile);
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      focusFirstError(errors);
      return;
    }

    uploadInFlightRef.current = true;
    setUploadState({
      status: 'uploading',
      percent: 0,
      message: 'Uploading PDF...',
    });

    try {
      const token = await getSessionAccessToken();
      const data = await uploadDocument(
        token,
        {
          file: selectedFile,
          fields: {
            document_name: form.document_name.trim(),
            scheme_name: form.scheme_name.trim(),
            official_source_url: form.official_source_url.trim(),
            source_title: form.source_title.trim(),
            verification_date: form.verification_date,
            language: form.language,
          },
        },
        {
          onProgress: (percent) => {
            if (!mountedRef.current) {
              return;
            }
            const nextPercent = Math.min(100, Math.max(0, percent));
            setUploadState((current) => {
              if (
                current.status !== 'uploading' &&
                current.status !== 'indexing'
              ) {
                return current;
              }
              if (nextPercent >= 100) {
                return {
                  status: 'indexing',
                  percent: 100,
                  message:
                    'PDF received. Extracting text, creating embeddings and indexing chunks for the AI assistant...',
                };
              }
              return {
                status: 'uploading',
                percent: nextPercent,
                message: `Uploading PDF... ${nextPercent}%`,
              };
            });
          },
        },
      );

      if (!mountedRef.current) {
        return;
      }

      const document = data.document || {};
      const chunks = Number(
        data.chunks_indexed ?? document.chunk_count ?? 0,
      );
      const label = document.document_name || form.document_name.trim();
      setUploadState({
        status: 'success',
        percent: 100,
        message: `"${label}" is indexed with ${chunks} ${
          chunks === 1 ? 'chunk' : 'chunks'
        } and is available to the AI assistant.`,
      });
      clearFormFields();
      await loadDocuments();
    } catch (error) {
      if (!mountedRef.current) {
        return;
      }
      const message =
        error instanceof AdminDocumentsApiError
          ? error.message
          : 'The PDF could not be uploaded. Try again.';
      setUploadState({ status: 'error', percent: 0, message });
    } finally {
      uploadInFlightRef.current = false;
    }
  }

  const statsLoading = listLoading && !listLoaded;
  const aiReady = documentCount > 0 && chunkCount > 0;

  return (
    <>
      <PageHeader
        title="Document management"
        description="Upload official government scheme PDFs for the AI Scheme Assistant and see which documents are indexed and available to it. Only indexed official PDFs are used as AI knowledge."
        actions={
          <button
            type="button"
            className="dash-btn dash-btn--outline"
            onClick={() => loadDocuments()}
            disabled={listLoading}
          >
            <RefreshCw
              size={16}
              className={listLoading ? 'data-state__spinner' : undefined}
              aria-hidden="true"
            />
            {listLoading ? 'Refreshing...' : 'Refresh list'}
          </button>
        }
      />

      <DashboardNotice>
        <strong>Official government documents only.</strong> Uploaded PDFs are
        extracted, split into chunks and made available to the AI Scheme
        Assistant. Sample, demo or fictional records are rejected. StartupGrowth
        does not accept or process government loan applications.
      </DashboardNotice>

      <section className="dash-stats" aria-label="AI knowledge base summary">
        <StatCard
          icon={FileStack}
          label="Documents available to AI"
          value={statsLoading ? '…' : documentCount}
          meta="Indexed official PDFs"
          tone="teal"
        />
        <StatCard
          icon={Layers}
          label="Indexed text chunks"
          value={statsLoading ? '…' : chunkCount}
          meta="Searchable passages"
          tone="navy"
        />
        <StatCard
          icon={Bot}
          label="AI knowledge base"
          value={statsLoading ? '…' : aiReady ? 'Ready' : 'Empty'}
          meta={
            aiReady
              ? 'Assistant can retrieve and cite indexed PDFs'
              : 'Assistant cannot verify answers yet'
          }
          tone="amber"
        />
        <StatCard
          icon={ShieldCheck}
          label="Upload access"
          value="Admin only"
          meta="Supabase session and administrator role"
          tone="teal"
        />
      </section>

      <div className="dash-grid dash-grid--sidebar">
        <DashboardPanel
          title="Upload official scheme PDF"
          description="The PDF must contain selectable text. Scanned image-only PDFs are rejected because OCR is not available."
          action={<span className="dash-soft-tag">Admin only</span>}
        >
          <form className="dash-form" onSubmit={handleSubmit} noValidate>
            <fieldset className="adoc-fieldset" disabled={busy}>
              <div className="dash-form-grid">
                <div className="dash-field dash-field--full">
                  <label htmlFor="adoc-file">PDF file</label>
                  <input
                    ref={fileInputRef}
                    id="adoc-file"
                    className="dash-input adoc-file-input"
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={handleFileChange}
                    aria-invalid={Boolean(fieldErrors.file)}
                    aria-describedby={
                      fieldErrors.file
                        ? 'adoc-file-hint adoc-file-error'
                        : 'adoc-file-hint'
                    }
                  />
                  {fieldErrors.file ? (
                    <span
                      id="adoc-file-error"
                      className="dash-field__error"
                      role="alert"
                    >
                      <AlertCircle size={14} aria-hidden="true" />
                      {fieldErrors.file}
                    </span>
                  ) : null}
                  <span id="adoc-file-hint" className="dash-field__hint">
                    Selectable-text PDF only. Maximum size: {MAX_PDF_MB} MB.
                    Maximum length: 200 pages.
                  </span>
                </div>

                <div className="dash-field">
                  <label htmlFor="adoc-document-name">
                    Official document name
                  </label>
                  <input
                    id="adoc-document-name"
                    className="dash-input"
                    type="text"
                    value={form.document_name}
                    onChange={updateField('document_name')}
                    maxLength={200}
                    placeholder="Example: Official scheme guidelines"
                    aria-invalid={Boolean(fieldErrors.document_name)}
                    aria-describedby={
                      fieldErrors.document_name
                        ? 'adoc-document-name-error'
                        : undefined
                    }
                  />
                  {fieldErrors.document_name ? (
                    <span
                      id="adoc-document-name-error"
                      className="dash-field__error"
                      role="alert"
                    >
                      <AlertCircle size={14} aria-hidden="true" />
                      {fieldErrors.document_name}
                    </span>
                  ) : null}
                </div>

                <div className="dash-field">
                  <label htmlFor="adoc-scheme-name">Scheme name</label>
                  <input
                    id="adoc-scheme-name"
                    className="dash-input"
                    type="text"
                    value={form.scheme_name}
                    onChange={updateField('scheme_name')}
                    maxLength={200}
                    placeholder="Example: Official scheme title"
                    aria-invalid={Boolean(fieldErrors.scheme_name)}
                    aria-describedby={
                      fieldErrors.scheme_name
                        ? 'adoc-scheme-name-error'
                        : undefined
                    }
                  />
                  {fieldErrors.scheme_name ? (
                    <span
                      id="adoc-scheme-name-error"
                      className="dash-field__error"
                      role="alert"
                    >
                      <AlertCircle size={14} aria-hidden="true" />
                      {fieldErrors.scheme_name}
                    </span>
                  ) : null}
                </div>

                <div className="dash-field dash-field--full">
                  <label htmlFor="adoc-source-url">
                    Official government source URL
                  </label>
                  <input
                    id="adoc-source-url"
                    className="dash-input"
                    type="url"
                    value={form.official_source_url}
                    onChange={updateField('official_source_url')}
                    maxLength={2000}
                    placeholder="https://www.myscheme.gov.in/..."
                    aria-invalid={Boolean(fieldErrors.official_source_url)}
                    aria-describedby={
                      fieldErrors.official_source_url
                        ? 'adoc-source-url-error'
                        : 'adoc-source-url-hint'
                    }
                  />
                  {fieldErrors.official_source_url ? (
                    <span
                      id="adoc-source-url-error"
                      className="dash-field__error"
                      role="alert"
                    >
                      <AlertCircle size={14} aria-hidden="true" />
                      {fieldErrors.official_source_url}
                    </span>
                  ) : null}
                  <span id="adoc-source-url-hint" className="dash-field__hint">
                    Use the real official government page for this document.
                    Placeholder URLs are rejected by the backend.
                  </span>
                </div>

                <div className="dash-field">
                  <label htmlFor="adoc-source-title">
                    Source title (optional)
                  </label>
                  <input
                    id="adoc-source-title"
                    className="dash-input"
                    type="text"
                    value={form.source_title}
                    onChange={updateField('source_title')}
                    maxLength={200}
                    placeholder="Defaults to the document name"
                  />
                </div>

                <div className="dash-field">
                  <label htmlFor="adoc-verification-date">
                    Verification date (optional)
                  </label>
                  <input
                    id="adoc-verification-date"
                    className="dash-input"
                    type="date"
                    value={form.verification_date}
                    onChange={updateField('verification_date')}
                  />
                  <span className="dash-field__hint">
                    Date when an administrator checked the official source.
                  </span>
                </div>

                <div className="dash-field">
                  <label htmlFor="adoc-language">Document language</label>
                  <select
                    id="adoc-language"
                    className="dash-select"
                    value={form.language}
                    onChange={updateField('language')}
                  >
                    <option value="en">English</option>
                    <option value="ta">Tamil</option>
                    <option value="hi">Hindi</option>
                  </select>
                </div>
              </div>
            </fieldset>

            {busy ? (
              <div className="adoc-progress-block">
                <div
                  className="adoc-progress"
                  role="progressbar"
                  aria-label="PDF upload progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={uploadState.percent}
                >
                  <span style={{ width: `${uploadState.percent}%` }} />
                </div>
                <div className="adoc-progress__meta">
                  <span>{uploadState.message}</span>
                  <strong>
                    {uploadState.status === 'indexing'
                      ? 'Indexing'
                      : `${uploadState.percent}%`}
                  </strong>
                </div>
              </div>
            ) : null}

            {uploadState.status === 'success' ? (
              <div
                className="adoc-notice adoc-notice--success"
                role="status"
              >
                <CheckCircle2 size={18} aria-hidden="true" />
                <p>{uploadState.message}</p>
              </div>
            ) : null}

            {uploadState.status === 'error' ? (
              <div className="adoc-notice adoc-notice--error" role="alert">
                <AlertCircle size={18} aria-hidden="true" />
                <p>{uploadState.message}</p>
              </div>
            ) : null}

            <div className="dash-form-actions">
              <button
                type="submit"
                className="dash-btn dash-btn--primary"
                disabled={busy}
              >
                {busy ? (
                  <LoaderCircle
                    size={16}
                    className="data-state__spinner"
                    aria-hidden="true"
                  />
                ) : (
                  <Upload size={16} aria-hidden="true" />
                )}
                {uploadState.status === 'uploading'
                  ? 'Uploading PDF...'
                  : uploadState.status === 'indexing'
                    ? 'Indexing PDF...'
                    : 'Upload and index PDF'}
              </button>
              <button
                type="button"
                className="dash-btn dash-btn--outline"
                onClick={handleClearForm}
                disabled={busy}
              >
                Clear form
              </button>
            </div>
          </form>
        </DashboardPanel>

        <div className="dash-stack">
          <DashboardPanel
            title="AI knowledge base"
            description="These are the only documents the AI Scheme Assistant can retrieve and cite."
            action={
              <span className="dash-soft-tag">
                {statsLoading
                  ? 'Loading'
                  : aiReady
                    ? 'Available'
                    : 'Empty'}
              </span>
            }
          >
            <dl className="adoc-summary-list">
              <div>
                <dt>Documents available to AI</dt>
                <dd>{statsLoading ? '…' : documentCount}</dd>
              </div>
              <div>
                <dt>Indexed chunks</dt>
                <dd>{statsLoading ? '…' : chunkCount}</dd>
              </div>
              <div>
                <dt>Assistant status</dt>
                <dd>
                  {aiReady
                    ? `${documentCount} indexed ${
                        documentCount === 1 ? 'document is' : 'documents are'
                      } available for retrieval and source citations.`
                    : 'No official documents are indexed. The assistant will say it cannot verify answers.'}
                </dd>
              </div>
            </dl>

            <div className="adoc-rules">
              <h3>Before you upload</h3>
              <ul className="adoc-rule-list">
                <li>
                  <CheckCircle2 size={15} aria-hidden="true" />
                  Use a verified official government scheme PDF.
                </li>
                <li>
                  <CheckCircle2 size={15} aria-hidden="true" />
                  Add the real scheme name and official source URL.
                </li>
                <li>
                  <CheckCircle2 size={15} aria-hidden="true" />
                  Sample, demo, fictional or fake records are rejected.
                </li>
                <li>
                  <CheckCircle2 size={15} aria-hidden="true" />
                  The PDF must have selectable text. OCR is not available.
                </li>
                <li>
                  <CheckCircle2 size={15} aria-hidden="true" />
                  The assistant cannot submit or process loan applications.
                </li>
              </ul>
            </div>
          </DashboardPanel>
        </div>
      </div>

      {listError && documents.length > 0 ? (
        <div className="adoc-notice adoc-notice--error" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <p>
            <strong>Could not refresh the document list.</strong> {listError}{' '}
            <button
              type="button"
              className="adoc-inline-btn"
              onClick={() => loadDocuments()}
            >
              Try again
            </button>
          </p>
        </div>
      ) : null}

      <div className="adoc-documents">
        {listLoading && documents.length === 0 ? (
          <DataLoading
            title="Loading indexed documents..."
            description="Checking which official PDFs are available to the AI assistant."
          />
        ) : listError && documents.length === 0 ? (
          <DataError
            title="Could not load indexed documents."
            message={listError}
            onRetry={() => loadDocuments()}
          />
        ) : documents.length === 0 ? (
          <div className="dash-empty">
            <span className="dash-empty__icon" aria-hidden="true">
              <FileText size={24} />
            </span>
            <h2>No official scheme documents are indexed yet.</h2>
            <p>
              Upload a verified official government scheme PDF above. Until then,
              the AI Scheme Assistant says it cannot verify scheme information.
            </p>
          </div>
        ) : (
          <DashboardPanel
            title="Indexed documents available to the AI assistant"
            description={`Showing ${documents.length} ${
              documents.length === 1 ? 'document' : 'documents'
            }. These PDFs are the only knowledge the assistant can use.`}
            action={
              <span className="dash-soft-tag">
                {chunkCount} {chunkCount === 1 ? 'chunk' : 'chunks'}
              </span>
            }
            bodyClassName="dash-panel__body--flush"
          >
            <div
              className="dash-table-wrap"
              role="region"
              aria-label="Indexed documents available to the AI assistant"
              tabIndex={0}
            >
              <table className="dash-table adoc-table">
                <thead>
                  <tr>
                    <th>Document</th>
                    <th>Scheme</th>
                    <th>Official source</th>
                    <th>AI status</th>
                    <th>Indexed on</th>
                  </tr>
                </thead>
                <tbody>
                  {documents.map((document) => {
                    const sourceUrl = getSafeUrl(
                      document.official_source_url,
                    );
                    const pageCount = Array.isArray(document.pages)
                      ? document.pages.length
                      : 0;
                    const chunks = Number(document.chunk_count ?? 0);
                    const language =
                      LANGUAGE_LABELS[document.language] ||
                      document.language ||
                      'Not stated';
                    const shortId = String(document.document_id || '').slice(
                      0,
                      12,
                    );

                    return (
                      <tr key={document.document_id}>
                        <td>
                          <div className="dash-table__entity">
                            <span
                              className="dash-category-icon"
                              aria-hidden="true"
                            >
                              <FileText size={17} />
                            </span>
                            <div>
                              <span className="dash-table__primary">
                                {document.document_name}
                              </span>
                              <span className="dash-table__sub">
                                {document.source_title || 'No source title'} ·{' '}
                                {language}
                              </span>
                              {shortId ? (
                                <span
                                  className="dash-table__sub dash-table__mono"
                                  title={document.document_id}
                                >
                                  ID {shortId}…
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </td>
                        <td>{document.scheme_name}</td>
                        <td>
                          {sourceUrl ? (
                            <a
                              href={sourceUrl.href}
                              className="adoc-source-link"
                              target="_blank"
                              rel="noopener noreferrer"
                              title={sourceUrl.href}
                            >
                              {getSourceLabel(document.official_source_url)}
                              <ExternalLink size={13} aria-hidden="true" />
                            </a>
                          ) : (
                            <span className="adoc-source-link">
                              {getSourceLabel(document.official_source_url)}
                            </span>
                          )}
                          <span className="dash-table__sub">
                            Verified: {formatVerificationDate(
                              document.verification_date,
                            )}
                          </span>
                        </td>
                        <td>
                          <span className="dash-badge dash-badge--success">
                            Indexed · Available to AI
                          </span>
                          <span className="dash-table__sub">
                            {chunks} indexed {chunks === 1 ? 'chunk' : 'chunks'}
                            {pageCount > 0
                              ? ` · ${pageCount} ${
                                  pageCount === 1 ? 'page' : 'pages'
                                }`
                              : ''}
                          </span>
                        </td>
                        <td>{formatDateTime(document.uploaded_at)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </DashboardPanel>
        )}
      </div>
    </>
  );
}
