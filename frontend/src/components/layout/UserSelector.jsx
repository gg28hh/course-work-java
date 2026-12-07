import useUser from '../../hooks/useUser';

export default function UserSelector({ id }) {
  const {
    selectedUserId,
    selectionError,
    users,
    usersLoading,
    usersError,
    selectUser,
  } = useUser();

  return (
    <div className="user-selector">
      <label htmlFor={id}>Demo user</label>
      <select
        id={id}
        value={selectedUserId ?? ''}
        disabled={usersLoading || Boolean(usersError)}
        onChange={(event) => selectUser(event.target.value)}
        aria-describedby={selectionError || usersError ? `${id}-message` : undefined}
      >
        <option value="">
          {usersLoading ? 'Loading users…' : 'Select a user'}
        </option>
        {users.map((user) => (
          <option key={user.id} value={user.id}>
            {user.firstName} {user.lastName} · #{user.id}
          </option>
        ))}
      </select>
      {selectionError || usersError ? (
        <span className="user-selector__message" id={`${id}-message`} role="status">
          {selectionError || 'User selection is unavailable.'}
        </span>
      ) : null}
    </div>
  );
}
