import { useEffect, useRef, useState } from 'react';
import { createUser, updateUser } from '../api/userApi';
import UserSelector from '../components/layout/UserSelector';
import useUser from '../hooks/useUser';

const EMPTY_DRAFT = { firstName: '', lastName: '', email: '' };
const FIELD_LABELS = {
  firstName: 'First name',
  lastName: 'Last name',
  email: 'Email',
};

function firstFieldError(error, field) {
  return error?.fieldErrors?.[field]?.[0] || '';
}

function UserFields({ draft, onChange, errorPrefix, error }) {
  return Object.entries(FIELD_LABELS).map(([field, label]) => {
    const inputId = `${errorPrefix}-${field}`;
    const message = firstFieldError(error, field);
    return (
      <div className="profile-form__field" key={field}>
        <label htmlFor={inputId}>{label}</label>
        <input
          aria-describedby={message ? `${inputId}-error` : undefined}
          aria-invalid={Boolean(message)}
          autoComplete={field === 'email' ? 'email' : field === 'firstName' ? 'given-name' : 'family-name'}
          id={inputId}
          maxLength={field === 'email' ? 254 : 100}
          name={field}
          onChange={onChange}
          required
          type={field === 'email' ? 'email' : 'text'}
          value={draft[field]}
        />
        {message ? (
          <span className="profile-form__field-error" id={`${inputId}-error`}>
            {message}
          </span>
        ) : null}
      </div>
    );
  });
}

export default function ProfilePage() {
  const {
    selectedUserId,
    selectedUser,
    selectionVersion,
    usersError,
    selectUser,
    selectUserFromResponse,
    upsertUser,
    refreshUsers,
  } = useUser();
  const [createDraft, setCreateDraft] = useState(EMPTY_DRAFT);
  const [editDraft, setEditDraft] = useState(EMPTY_DRAFT);
  const [createError, setCreateError] = useState(null);
  const [editError, setEditError] = useState(null);
  const [createMessage, setCreateMessage] = useState('');
  const [editMessage, setEditMessage] = useState('');
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const activeSelection = useRef({ userId: selectedUserId, version: selectionVersion });
  activeSelection.current = { userId: selectedUserId, version: selectionVersion };
  const previousProfileSelection = useRef({
    userId: selectedUserId,
    version: selectionVersion,
  });

  useEffect(() => {
    const previous = previousProfileSelection.current;
    const selectionChanged =
      previous.userId !== selectedUserId ||
      previous.version !== selectionVersion;
    setEditDraft(
      selectedUser
        ? {
            firstName: selectedUser.firstName || '',
            lastName: selectedUser.lastName || '',
            email: selectedUser.email || '',
          }
        : EMPTY_DRAFT,
    );
    if (selectionChanged) {
      setEditError(null);
      setEditMessage('');
    }
    previousProfileSelection.current = {
      userId: selectedUserId,
      version: selectionVersion,
    };
  }, [selectedUser, selectedUserId, selectionVersion]);

  function changeDraft(setDraft) {
    return (event) => {
      const { name, value } = event.target;
      setDraft((current) => ({ ...current, [name]: value }));
    };
  }

  function normalizedDraft(draft) {
    return {
      firstName: draft.firstName.trim(),
      lastName: draft.lastName.trim(),
      email: draft.email.trim(),
    };
  }

  async function handleCreate(event) {
    event.preventDefault();
    if (creating) return;

    const submittedSelection = {
      userId: selectedUserId,
      version: selectionVersion,
    };
    setCreating(true);
    setCreateError(null);
    setCreateMessage('');
    try {
      const user = await createUser(normalizedDraft(createDraft));
      if (!user || !Number.isSafeInteger(Number(user.id)) || Number(user.id) <= 0) {
        throw new Error('The created user response could not be confirmed.');
      }
      const currentSelection = activeSelection.current;
      const selectionUnchanged =
        currentSelection.userId === submittedSelection.userId &&
        currentSelection.version === submittedSelection.version;
      if (selectionUnchanged) {
        if (!selectUserFromResponse(user)) {
          throw new Error('The created user could not be selected.');
        }
      } else {
        upsertUser(user);
      }
      setCreateDraft(EMPTY_DRAFT);
      setCreateMessage(
        selectionUnchanged
          ? 'Your demo profile was created and selected.'
          : 'Your demo profile was created. The currently selected user was left unchanged.',
      );
    } catch (error) {
      const currentSelection = activeSelection.current;
      if (
        currentSelection.userId === submittedSelection.userId &&
        currentSelection.version === submittedSelection.version
      ) {
        setCreateError(error);
      }
    } finally {
      setCreating(false);
    }
  }

  async function handleUpdate(event) {
    event.preventDefault();
    if (saving || selectedUserId === null) return;

    const submittedUserId = selectedUserId;
    const submittedSelectionVersion = selectionVersion;
    setSaving(true);
    setEditError(null);
    setEditMessage('');
    try {
      const user = await updateUser(
        submittedUserId,
        normalizedDraft(editDraft),
      );
      if (
        !user ||
        Number(user.id) !== submittedUserId ||
        !upsertUser(user)
      ) {
        throw new Error('The profile update response could not be confirmed.');
      }
      if (
        activeSelection.current.userId === submittedUserId &&
        activeSelection.current.version === submittedSelectionVersion
      ) {
        setEditMessage('Your profile was updated.');
      }
    } catch (error) {
      if (
        activeSelection.current.userId === submittedUserId &&
        activeSelection.current.version === submittedSelectionVersion
      ) {
        setEditError(error);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="store-page page-gutter profile-page">
      <div className="store-page__heading">
        <div>
          <p className="eyebrow">Demo profile</p>
          <h1>YOUR PROFILE</h1>
        </div>
      </div>

      <p className="profile-page__intro">
        Choose or create a customer profile for this coursework storefront.
        This is a demonstration convenience, not authentication.
      </p>

      <section aria-labelledby="profile-selection-heading" className="profile-section">
        <p className="eyebrow">Customer selection</p>
        <h2 id="profile-selection-heading">Selected profile</h2>
        <div className="profile-page__selector">
          <UserSelector id="profile-demo-user" />
          {selectedUserId !== null ? (
            <button
              className="text-button"
              onClick={() => selectUser('')}
              type="button"
            >
              Clear selection
            </button>
          ) : null}
        </div>
        {usersError ? (
          <div className="profile-page__error" role="alert">
            <p>{usersError}</p>
            <button
              className="text-button"
              onClick={() => refreshUsers().catch(() => {})}
              type="button"
            >
              Refresh user list
            </button>
          </div>
        ) : null}
        {selectedUser ? (
          <dl className="profile-page__details">
            <div><dt>Name</dt><dd>{selectedUser.firstName} {selectedUser.lastName}</dd></div>
            <div><dt>Email</dt><dd>{selectedUser.email}</dd></div>
            <div><dt>Demo user ID</dt><dd>{selectedUserId}</dd></div>
          </dl>
        ) : (
          <p className="profile-page__empty">No customer profile is selected.</p>
        )}
      </section>

      {selectedUser ? (
        <section aria-labelledby="profile-edit-heading" className="profile-section">
          <p className="eyebrow">Existing profile</p>
          <h2 id="profile-edit-heading">Edit your details</h2>
          <form className="profile-form" onSubmit={handleUpdate}>
            <UserFields
              draft={editDraft}
              error={editError}
              errorPrefix="edit-user"
              onChange={changeDraft(setEditDraft)}
            />
            {editError && !Object.keys(editError.fieldErrors || {}).length ? (
              <p className="profile-form__error" role="alert">{editError.message}</p>
            ) : null}
            {editMessage ? <p className="profile-form__success" role="status">{editMessage}</p> : null}
            <button className="button" disabled={saving} type="submit">
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </form>
        </section>
      ) : null}

      <section aria-labelledby="profile-create-heading" className="profile-section">
        <p className="eyebrow">New customer</p>
        <h2 id="profile-create-heading">Create a profile</h2>
        <form className="profile-form" onSubmit={handleCreate}>
          <UserFields
            draft={createDraft}
            error={createError}
            errorPrefix="create-user"
            onChange={changeDraft(setCreateDraft)}
          />
          {createError && !Object.keys(createError.fieldErrors || {}).length ? (
            <p className="profile-form__error" role="alert">{createError.message}</p>
          ) : null}
          {createMessage ? <p className="profile-form__success" role="status">{createMessage}</p> : null}
          <button className="button" disabled={creating} type="submit">
            {creating ? 'Creating…' : 'Create and select profile'}
          </button>
        </form>
      </section>
    </section>
  );
}
