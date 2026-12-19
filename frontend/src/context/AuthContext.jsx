import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  api,
  clearTokens,
  getAccessToken,
  getRefreshToken,
  saveTokens,
  setUnauthorizedHandler,
} from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    clearTokens();
    setUser(null);
  }, []);

  const carregarUsuario = useCallback(async () => {
    if (!getAccessToken() && !getRefreshToken()) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const dados = await api.eu();
      setUser(dados);
      return dados;
    } catch {
      clearTokens();
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
    });
    carregarUsuario();
    return () => setUnauthorizedHandler(null);
  }, [carregarUsuario]);

  const login = useCallback(async ({ email, password }) => {
    const tokens = await api.login({
      username: email.trim(),
      password,
    });
    saveTokens(tokens);
    const perfil = await api.eu();
    setUser(perfil);
    return perfil;
  }, []);

  const cadastrar = useCallback(async ({ nome, email, senha }) => {
    await api.cadastro({
      nome: nome.trim(),
      email: email.trim(),
      senha,
    });
    const tokens = await api.login({
      username: email.trim(),
      password: senha,
    });
    saveTokens(tokens);
    const perfil = await api.eu();
    setUser(perfil);
    return perfil;
  }, []);

  const atualizarNome = useCallback(async (nome) => {
    const atualizado = await api.atualizarPerfil({ nome: nome.trim() });
    setUser(atualizado);
    return atualizado;
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      isAdmin: Boolean(user?.is_staff),
      isAdotante: Boolean(user && !user.is_staff),
      login,
      cadastrar,
      atualizarNome,
      logout,
      recarregarUsuario: carregarUsuario,
    }),
    [user, loading, login, cadastrar, atualizarNome, logout, carregarUsuario],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider');
  }
  return ctx;
}
