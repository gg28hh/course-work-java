import { useCallback, useEffect, useMemo, useState } from 'react';
import { ApiError } from '../api/apiClient';
import { getUser, getUsers } from '../api/userApi';
import UserContext from './userContext';

const STORAGE_KEY = 'common-goods-demo-user-id';

function readStoredUserId() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    const userId = Number(stored);
    return Number.isInteger(userId) && userId > 0 ? userId : null;
  } catch {
    return null;
  }
}

function saveStoredUserId(userId) {
  try {
    if (userId === null) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, String(userId));
    }
    return true;
  } catch {
    return false;
  }
}

export function UserProvider({ children }) {
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [selectionVersion, setSelectionVersion] = useState(0);
  const [selectionError, setSelectionError] = useState('');
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const storedUserId = readStoredUserId();

    getUsers({ signal: controller.signal })
      .then((result) => {
        if (!Array.isArray(result)) {
          throw new Error('The user response had an unexpected format.');
        }
        setUsers(result);
        setUsersLoading(false);
      })
      .catch((error) => {
        if (error?.kind === 'aborted') {
          return;
        }
        setUsersError(error.message);
        setUsersLoading(false);
      });

    if (storedUserId !== null) {
      getUser(storedUserId, { signal: controller.signal })
        .then(() => {
          setSelectedUserId(storedUserId);
          setSelectionVersion((version) => version + 1);
        })
        .catch((error) => {
          if (error?.kind === 'aborted') {
            return;
          }
          if (error instanceof ApiError && error.status === 404) {
            saveStoredUserId(null);
            return;
          }
          setSelectionError(
            'The saved demo user could not be verified. Select a user again when the service is available.',
          );
        });
    }

    return () => controller.abort();
  }, []);

  const selectUser = useCallback(async (value) => {
    const userId = value === '' || value === null ? null : Number(value);
    if (userId === null) {
      saveStoredUserId(null);
      setSelectedUserId(null);
      setSelectionError('');
      setSelectionVersion((version) => version + 1);
      return true;
    }

    if (!Number.isInteger(userId) || userId <= 0) {
      setSelectionError('Choose an existing user with a positive numeric ID.');
      return false;
    }

    setSelectionError('');
    try {
      await getUser(userId);
    } catch (error) {
      setSelectionError(
        error instanceof ApiError && error.status === 404
          ? 'That user no longer exists. Choose another user.'
          : error.message,
      );
      return false;
    }

    if (!saveStoredUserId(userId)) {
      setSelectionError('The selected user could not be saved in this browser.');
    }
    setSelectedUserId(userId);
    setSelectionVersion((version) => version + 1);
    return true;
  }, []);

  const value = useMemo(
    () => ({
      selectedUserId,
      selectionVersion,
      selectionError,
      users,
      usersLoading,
      usersError,
      selectUser,
    }),
    [
      selectedUserId,
      selectionVersion,
      selectionError,
      users,
      usersLoading,
      usersError,
      selectUser,
    ],
  );

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}
