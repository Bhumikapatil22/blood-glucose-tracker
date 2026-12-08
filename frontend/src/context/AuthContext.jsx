import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import * as authApi from '../api/auth';
import { setUnauthorizedHandler, tokenStore } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(tokenStore.get())); // only need to check if a token exists

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  // Restore the session on page load.
  useEffect(() => {
    if (!tokenStore.get()) return;
    authApi
      .getMe()
      .then(setUser)
      .catch(logout)
      .finally(() => setLoading(false));
  }, [logout]);

  // A logged-in user's token was rejected (expired): log out and say why.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout();
      toast.error('Your session has expired. Please log in again.', { id: 'session-expired' });
    });
  }, [logout]);

  const authenticate = useCallback(async (request, data) => {
    const { user: loggedInUser, token } = await request(data);
    tokenStore.set(token);
    setUser(loggedInUser);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      login: (data) => authenticate(authApi.login, data),
      register: (data) => authenticate(authApi.register, data),
      logout,
    }),
    [user, loading, authenticate, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
