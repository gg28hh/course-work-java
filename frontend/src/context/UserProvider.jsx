import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ApiError } from '../api/apiClient';
import { getUser, getUsers } from '../api/userApi';
import UserContext from './userContext';

const STORAGE_KEY = 'common-goods-demo-user-id';
const MAX_BACKEND_INTEGER = 2_147_483_647;

function readStoredUserId() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    const userId = Number(stored);
    return Number.isSafeInteger(userId) &&
      userId > 0 &&
      userId <= MAX_BACKEND_INTEGER
      ? userId
      : null;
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
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectionVersion, setSelectionVersion] = useState(0);
  const [selectionError, setSelectionError] = useState('');
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState('');
  const selectionRequestId = useRef(0);
  const usersRequestId = useRef(0);

  const refreshUsers = useCallback(async (options = {}) => {
    const requestId = ++usersRequestId.current;
    setUsersLoading(true);
    setUsersError('');

    try {
      const result = await getUsers(options);
      if (!Array.isArray(result)) {
        throw new Error('The user response had an unexpected format.');
      }
      if (requestId === usersRequestId.current && !options.signal?.aborted) {
        setUsers((currentUsers) => {
          const knownIds = new Set(result.map((user) => Number(user.id)));
          return [
            ...result,
            ...currentUsers.filter((user) => !knownIds.has(Number(user.id))),
          ];
        });
      }
      return result;
    } catch (error) {
      if (requestId === usersRequestId.current && error?.kind !== 'aborted') {
        setUsersError(error.message);
      }
      throw error;
    } finally {
      if (requestId === usersRequestId.current && !options.signal?.aborted) {
        setUsersLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const storedUserId = readStoredUserId();
    const restoreRequestId = ++selectionRequestId.current;

    refreshUsers({ signal: controller.signal }).catch(() => {});

    if (storedUserId !== null) {
      getUser(storedUserId, { signal: controller.signal })
        .then((user) => {
          if (
            controller.signal.aborted ||
            restoreRequestId !== selectionRequestId.current
          ) {
            return;
          }
          if (Number(user?.id) !== storedUserId) {
            throw new Error('The selected user response had an unexpected format.');
          }
          setSelectedUserId(storedUserId);
          setSelectedUser(user);
          setSelectionVersion((version) => version + 1);
        })
        .catch((error) => {
          if (
            error?.kind === 'aborted' ||
            controller.signal.aborted ||
            restoreRequestId !== selectionRequestId.current
          ) {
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

    return () => {
      controller.abort();
      if (selectionRequestId.current === restoreRequestId) {
        selectionRequestId.current += 1;
      }
    };
  }, [refreshUsers]);

  const selectUser = useCallback(async (value) => {
    const userId = value === '' || value === null ? null : Number(value);
    const requestId = ++selectionRequestId.current;
    setSelectedUserId(null);
    setSelectedUser(null);
    setSelectionVersion((version) => version + 1);
    setSelectionError('');

    if (userId === null) {
      saveStoredUserId(null);
      return true;
    }

    if (
      !Number.isSafeInteger(userId) ||
      userId <= 0 ||
      userId > MAX_BACKEND_INTEGER
    ) {
      setSelectionError('Choose an existing user with a positive numeric ID.');
      return false;
    }

    try {
      const user = await getUser(userId);
      if (requestId !== selectionRequestId.current) {
        return false;
      }
      if (Number(user?.id) !== userId) {
        throw new Error('The selected user response had an unexpected format.');
      }
      if (!saveStoredUserId(userId)) {
        setSelectionError('The selected user could not be saved in this browser.');
      }
      setSelectedUserId(userId);
      setSelectedUser(user);
      return true;
    } catch (error) {
      if (requestId !== selectionRequestId.current) {
        return false;
      }
      setSelectionError(
        error instanceof ApiError && error.status === 404
          ? 'That user no longer exists. Choose another user.'
          : error.message,
      );
      return false;
    }
  }, []);

  const upsertUser = useCallback((user) => {
    const userId = Number(user?.id);
    if (
      !Number.isSafeInteger(userId) ||
      userId <= 0 ||
      userId > MAX_BACKEND_INTEGER
    ) {
      return false;
    }

    setUsers((currentUsers) => {
      const existingIndex = currentUsers.findIndex(
        (candidate) => Number(candidate.id) === userId,
      );
      if (existingIndex < 0) {
        return [...currentUsers, user];
      }
      return currentUsers.map((candidate, index) =>
        index === existingIndex ? user : candidate,
      );
    });
    setSelectedUser((currentUser) =>
      Number(currentUser?.id) === userId ? user : currentUser,
    );
    return true;
  }, []);

  const selectUserFromResponse = useCallback(
    (user) => {
      const userId = Number(user?.id);
      if (!upsertUser(user)) {
        return false;
      }

      selectionRequestId.current += 1;
      const saved = saveStoredUserId(userId);
      setSelectedUserId(userId);
      setSelectedUser(user);
      setSelectionError(
        saved ? '' : 'The selected user could not be saved in this browser.',
      );
      setSelectionVersion((version) => version + 1);
      return true;
    },
    [upsertUser],
  );

  const value = useMemo(
    () => ({
      selectedUserId,
      selectedUser,
      selectionVersion,
      selectionError,
      users,
      usersLoading,
      usersError,
      selectUser,
      selectUserFromResponse,
      upsertUser,
      refreshUsers,
    }),
    [
      selectedUserId,
      selectedUser,
      selectionVersion,
      selectionError,
      users,
      usersLoading,
      usersError,
      selectUser,
      selectUserFromResponse,
      upsertUser,
      refreshUsers,
    ],
  );

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}
