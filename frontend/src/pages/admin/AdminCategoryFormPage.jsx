import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ApiError } from '../../api/apiClient';
import { createCategory, getCategory, updateCategory } from '../../api/categoryApi';
import ErrorState from '../../components/common/ErrorState';
import LoadingState from '../../components/common/LoadingState';

const MAX_INTEGER = 2_147_483_647;

function parseId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 && id <= MAX_INTEGER ? id : null;
}

export default function AdminCategoryFormPage() {
  const { id: rawId } = useParams();
  const categoryId = rawId === undefined ? null : parseId(rawId);
  const editing = rawId !== undefined;
  const navigate = useNavigate();
  const [draft, setDraft] = useState({ name: '', description: '' });
  const [loading, setLoading] = useState(editing);
  const [error, setError] = useState(null);
  const [formError, setFormError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [retryNumber, setRetryNumber] = useState(0);
  const submitLock = useRef(false);

  useEffect(() => {
    if (!editing || categoryId === null) {
      if (editing) setLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setError(null);
    getCategory(categoryId, { signal: controller.signal })
      .then((category) => {
        if (!active || controller.signal.aborted) return;
        if (!category || Number(category.id) !== categoryId) {
          throw new Error('The category response could not be verified.');
        }
        setDraft({
          name: category.name || '',
          description: category.description || '',
        });
        setLoading(false);
      })
      .catch((requestError) => {
        if (!active || controller.signal.aborted || requestError?.kind === 'aborted') return;
        setError(requestError);
        setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [editing, categoryId, retryNumber]);

  function changeField(event) {
    const { name, value } = event.target;
    setDraft((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
    setFormError(null);
  }

  async function submit(event) {
    event.preventDefault();
    if (submitLock.current || (editing && loading)) return;
    const name = draft.name.trim();
    if (!name) {
      setFieldErrors({ name: ['Name is required.'] });
      return;
    }

    submitLock.current = true;
    setSaving(true);
    setFormError(null);
    setFieldErrors({});
    try {
      const payload = {
        name,
        description: draft.description.trim(),
      };
      if (editing) {
        await updateCategory(categoryId, payload);
      } else {
        await createCategory(payload);
      }
      navigate('/admin/categories', {
        state: {
          adminNotice: editing ? `Category #${categoryId} was updated.` : 'Category created.',
        },
      });
    } catch (requestError) {
      if (requestError?.kind === 'aborted') return;
      if (requestError instanceof ApiError) {
        setFieldErrors(requestError.fieldErrors || {});
      }
      setFormError(requestError);
    } finally {
      submitLock.current = false;
      setSaving(false);
    }
  }

  if (editing && categoryId === null) {
    return (
      <section className="admin-page">
        <h1>EDIT CATEGORY</h1>
        <p className="admin-feedback admin-feedback--error" role="alert">
          Enter a positive category ID within the backend integer range.
        </p>
        <Link className="text-link" to="/admin/categories">Back to categories</Link>
      </section>
    );
  }

  if (loading) {
    return (
      <section className="admin-page">
        <h1>EDIT CATEGORY</h1>
        <LoadingState label="Loading category…" />
      </section>
    );
  }

  if (error) {
    return (
      <section className="admin-page">
        <h1>EDIT CATEGORY</h1>
        <ErrorState error={error} onRetry={() => setRetryNumber((value) => value + 1)} />
        <Link className="text-link" to="/admin/categories">Back to categories</Link>
      </section>
    );
  }

  return (
    <section className="admin-page">
      <header className="admin-page__heading">
        <div>
          <p className="eyebrow">{editing ? `Category #${categoryId}` : 'Catalogue organization'}</p>
          <h1>{editing ? 'EDIT CATEGORY' : 'NEW CATEGORY'}</h1>
        </div>
      </header>

      {formError ? (
        <p className="admin-feedback admin-feedback--error" role="alert">
          {formError.message || 'The category could not be saved.'}
        </p>
      ) : null}

      <form className="admin-form admin-form--narrow" noValidate onSubmit={submit}>
        <label>
          <span>Name <span aria-hidden="true">*</span></span>
          <input
            aria-invalid={Boolean(fieldErrors.name?.length)}
            name="name"
            onChange={changeField}
            required
            value={draft.name}
          />
          {fieldErrors.name?.map((message) => (
            <span className="admin-field-error" key={message}>{message}</span>
          ))}
        </label>
        <label>
          <span>Description</span>
          <textarea
            aria-invalid={Boolean(fieldErrors.description?.length)}
            name="description"
            onChange={changeField}
            rows={4}
            value={draft.description}
          />
          {fieldErrors.description?.map((message) => (
            <span className="admin-field-error" key={message}>{message}</span>
          ))}
        </label>
        <div className="admin-form__actions">
          <button className="button" disabled={saving} type="submit">
            {saving ? 'Saving…' : editing ? 'Save category' : 'Create category'}
          </button>
          <Link className="text-link" to="/admin/categories">Cancel</Link>
        </div>
      </form>

      <p className="admin-note">
        Category deletion or renaming does not remove product records. The API
        determines whether existing relationships permit a deletion.
      </p>
    </section>
  );
}
