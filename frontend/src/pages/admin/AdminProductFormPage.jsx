import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { createProduct, getProduct, updateProduct } from '../../api/productApi';
import { ApiError } from '../../api/apiClient';
import ErrorState from '../../components/common/ErrorState';
import LoadingState from '../../components/common/LoadingState';
import useCategories from '../../hooks/useCategories';
import { discoverProductCategoryIds } from '../../utils/adminProductCategoryIds';

const MAX_INTEGER = 2_147_483_647;
const EMPTY_DRAFT = { name: '', description: '', price: '', stockQuantity: '0' };

function isValidProductId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 && id <= MAX_INTEGER ? id : null;
}

function productSnapshot(product, categoryIds) {
  return JSON.stringify({
    name: product.name,
    description: product.description,
    price: Number(product.price),
    stockQuantity: Number(product.stockQuantity),
    categoryIds: [...categoryIds].sort((first, second) => first - second),
  });
}

function validateDraft(draft) {
  const errors = {};
  const name = draft.name.trim();
  const description = draft.description;
  const price = Number(draft.price);
  const stockQuantity = Number(draft.stockQuantity);

  if (!name) errors.name = ['Name is required.'];
  if (!description.trim()) {
    errors.description = ['Description is required.'];
  } else if (description.length < 15) {
    errors.description = ['Description must be at least 15 characters.'];
  }
  if (draft.price.trim() === '' || !Number.isFinite(price) || price < 0) {
    errors.price = ['Price must be a non-negative number.'];
  }
  if (
    draft.stockQuantity.trim() === '' ||
    !Number.isSafeInteger(stockQuantity) ||
    stockQuantity < 0 ||
    stockQuantity > MAX_INTEGER
  ) {
    errors.stockQuantity = ['Stock must be a whole number from 0 to 2147483647.'];
  }

  return {
    errors,
    payload: {
      name,
      description,
      price,
      stockQuantity,
    },
  };
}

function messagesFor(errors, field) {
  return Array.isArray(errors?.[field]) ? errors[field] : [];
}

export default function AdminProductFormPage() {
  const { id: rawId } = useParams();
  const productId = rawId === undefined ? null : isValidProductId(rawId);
  const editing = rawId !== undefined;
  const navigate = useNavigate();
  const {
    categories,
    loading: categoriesLoading,
    error: categoriesError,
    retry: retryCategories,
  } = useCategories();

  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState([]);
  const [initialSnapshot, setInitialSnapshot] = useState(null);
  const [loadingProduct, setLoadingProduct] = useState(editing);
  const [productError, setProductError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [reloadNumber, setReloadNumber] = useState(0);
  const submitLock = useRef(false);

  useEffect(() => {
    if (!editing || productId === null || categoriesLoading || categoriesError) {
      if (editing && productId === null) setLoadingProduct(false);
      return undefined;
    }

    const controller = new AbortController();
    let active = true;
    setLoadingProduct(true);
    setProductError(null);
    setFormError(null);
    setFieldErrors({});

    Promise.all([
      getProduct(productId, { signal: controller.signal }),
      discoverProductCategoryIds(productId, categories, controller.signal),
    ])
      .then(([product, categoryIds]) => {
        if (!active || controller.signal.aborted) return;
        if (
          !product ||
          Number(product.id) !== productId ||
          !Array.isArray(categoryIds)
        ) {
          throw new Error('The product response could not be verified.');
        }
        setDraft({
          name: product.name || '',
          description: product.description || '',
          price: String(product.price ?? ''),
          stockQuantity: String(product.stockQuantity ?? ''),
        });
        setSelectedCategoryIds(categoryIds);
        setInitialSnapshot(productSnapshot(product, categoryIds));
        setLoadingProduct(false);
      })
      .catch((error) => {
        if (!active || controller.signal.aborted || error?.kind === 'aborted') return;
        setProductError(error);
        setLoadingProduct(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [editing, productId, categories, categoriesLoading, categoriesError, reloadNumber]);

  function changeField(event) {
    const { name, value } = event.target;
    setDraft((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
    setFormError(null);
  }

  function toggleCategory(categoryId) {
    setSelectedCategoryIds((current) =>
      current.includes(categoryId)
        ? current.filter((value) => value !== categoryId)
        : [...current, categoryId],
    );
    setFieldErrors((current) => ({ ...current, categories: undefined }));
    setFormError(null);
  }

  async function submit(event) {
    event.preventDefault();
    if (submitLock.current || (editing && (loadingProduct || !initialSnapshot))) return;

    const validation = validateDraft(draft);
    setFieldErrors(validation.errors);
    setFormError(null);
    if (Object.keys(validation.errors).length) return;

    submitLock.current = true;
    setSaving(true);
    try {
      if (editing) {
        const [freshProduct, freshCategoryIds] = await Promise.all([
          getProduct(productId),
          discoverProductCategoryIds(productId, categories),
        ]);
        if (
          Number(freshProduct?.id) !== productId ||
          productSnapshot(freshProduct, freshCategoryIds) !== initialSnapshot
        ) {
          setFormError({
            message: 'This product changed on the server while you were editing. Reload it to review the latest fields, stock, and category associations before saving.',
          });
          return;
        }
      }

      const payload = {
        ...validation.payload,
        categories: selectedCategoryIds.map((categoryId) => ({ id: categoryId })),
      };
      if (editing) {
        await updateProduct(productId, payload);
      } else {
        await createProduct(payload);
      }
      navigate('/admin/products', {
        state: {
          adminNotice: editing ? `Product #${productId} was updated.` : 'Product created.',
        },
      });
    } catch (error) {
      if (error?.kind === 'aborted') return;
      if (error instanceof ApiError) {
        setFieldErrors(error.fieldErrors || {});
      }
      if (editing && error instanceof ApiError && error.status === 404) {
        setProductError(error);
      } else {
        setFormError(error);
      }
    } finally {
      submitLock.current = false;
      setSaving(false);
    }
  }

  if (editing && productId === null) {
    return (
      <section className="admin-page">
        <h1>EDIT PRODUCT</h1>
        <p className="admin-feedback admin-feedback--error" role="alert">
          Enter a positive product ID within the backend integer range.
        </p>
        <Link className="text-link" to="/admin/products">Back to products</Link>
      </section>
    );
  }

  if (categoriesError) {
    return (
      <section className="admin-page">
        <h1>{editing ? 'EDIT PRODUCT' : 'NEW PRODUCT'}</h1>
        <ErrorState error={categoriesError} onRetry={retryCategories} />
        <Link className="text-link" to="/admin/products">Back to products</Link>
      </section>
    );
  }

  if (categoriesLoading || loadingProduct) {
    return (
      <section className="admin-page">
        <h1>{editing ? 'EDIT PRODUCT' : 'NEW PRODUCT'}</h1>
        <LoadingState label={editing ? 'Loading product and checking category links…' : 'Loading categories…'} />
      </section>
    );
  }

  if (productError) {
    return (
      <section className="admin-page">
        <h1>EDIT PRODUCT</h1>
        <ErrorState
          error={productError}
          onRetry={() => setReloadNumber((value) => value + 1)}
        />
        <Link className="text-link" to="/admin/products">Back to products</Link>
      </section>
    );
  }

  return (
    <section className="admin-page">
      <header className="admin-page__heading">
        <div>
          <p className="eyebrow">{editing ? `Product #${productId}` : 'Catalogue'}</p>
          <h1>{editing ? 'EDIT PRODUCT' : 'NEW PRODUCT'}</h1>
          <p>
            Product changes replace the full record. Current values and category
            links are checked again before an edit is submitted.
          </p>
        </div>
      </header>

      {formError ? (
        <div className="admin-feedback admin-feedback--error" role="alert">
          <p>{formError.message || 'The product could not be saved.'}</p>
          {editing ? (
            <button
              className="text-button"
              onClick={() => setReloadNumber((value) => value + 1)}
              type="button"
            >
              Reload current product and category links
            </button>
          ) : null}
        </div>
      ) : null}

      <form className="admin-form" noValidate onSubmit={submit}>
        <label>
          <span>Name <span aria-hidden="true">*</span></span>
          <input
            aria-invalid={Boolean(messagesFor(fieldErrors, 'name').length)}
            autoComplete="off"
            name="name"
            onChange={changeField}
            required
            value={draft.name}
          />
          {messagesFor(fieldErrors, 'name').map((message) => (
            <span className="admin-field-error" key={message}>{message}</span>
          ))}
        </label>

        <label>
          <span>Description <span aria-hidden="true">*</span></span>
          <textarea
            aria-invalid={Boolean(messagesFor(fieldErrors, 'description').length)}
            minLength={15}
            name="description"
            onChange={changeField}
            required
            rows={5}
            value={draft.description}
          />
          <span className="admin-field-hint">At least 15 characters; no shorter application-specific limit is imposed.</span>
          {messagesFor(fieldErrors, 'description').map((message) => (
            <span className="admin-field-error" key={message}>{message}</span>
          ))}
        </label>

        <div className="admin-form__row">
          <label>
            <span>Price <span aria-hidden="true">*</span></span>
            <input
              aria-invalid={Boolean(messagesFor(fieldErrors, 'price').length)}
              min="0"
              name="price"
              onChange={changeField}
              required
              step="any"
              type="number"
              value={draft.price}
            />
            {messagesFor(fieldErrors, 'price').map((message) => (
              <span className="admin-field-error" key={message}>{message}</span>
            ))}
          </label>
          <label>
            <span>Available stock <span aria-hidden="true">*</span></span>
            <input
              aria-invalid={Boolean(messagesFor(fieldErrors, 'stockQuantity').length)}
              max={MAX_INTEGER}
              min="0"
              name="stockQuantity"
              onChange={changeField}
              required
              step="1"
              type="number"
              value={draft.stockQuantity}
            />
            <span className="admin-field-hint">Zero is valid and means out of stock.</span>
            {messagesFor(fieldErrors, 'stockQuantity').map((message) => (
              <span className="admin-field-error" key={message}>{message}</span>
            ))}
          </label>
        </div>

        <fieldset className="admin-category-choice">
          <legend>Product categories</legend>
          {categories.length === 0 ? (
            <p>No categories are available. The product will have no category links.</p>
          ) : (
            <div className="admin-category-choice__list">
              {categories.map((category) => (
                <label key={category.id}>
                  <input
                    checked={selectedCategoryIds.includes(Number(category.id))}
                    onChange={() => toggleCategory(Number(category.id))}
                    type="checkbox"
                  />
                  <span>{category.name}</span>
                </label>
              ))}
            </div>
          )}
          {messagesFor(fieldErrors, 'categories').map((message) => (
            <span className="admin-field-error" key={message}>{message}</span>
          ))}
          <span className="admin-field-hint">
            Only existing category IDs are submitted. For edits, the existing
            links were discovered through category-filtered product pages because
            the product response does not include them.
          </span>
        </fieldset>

        <div className="admin-form__actions">
          <button className="button" disabled={saving} type="submit">
            {saving ? 'Saving…' : editing ? 'Save product' : 'Create product'}
          </button>
          <Link className="text-link" to="/admin/products">Cancel</Link>
        </div>
      </form>

      <p className="admin-note">
        Stock is shared with customer checkout. A pre-save refresh detects
        changes made while this form was open, but the backend has no version
        field, so it cannot make concurrent administration edits atomic.
      </p>
    </section>
  );
}
