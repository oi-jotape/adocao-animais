import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Container from '@mui/material/Container';
import { ErrorState } from './components/FeedbackStates';
import { Layout } from './components/Layout';
import {
  GuestOnly,
  RequireAdmin,
  RequireAdotante,
  RequireAuth,
} from './components/RouteGuards';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AdminAnalisarPedidoPage } from './pages/AdminAnalisarPedidoPage';
import { AdminAnimaisPage } from './pages/AdminAnimaisPage';
import { AdminAnimalFormPage } from './pages/AdminAnimalFormPage';
import { AdminPedidosPage } from './pages/AdminPedidosPage';
import { AlterarSenhaPage } from './pages/AlterarSenhaPage';
import { AnimaisPage } from './pages/AnimaisPage';
import { AnimalDetalhePage } from './pages/AnimalDetalhePage';
import { CadastroPage } from './pages/CadastroPage';
import { ContarHistoriaPage } from './pages/ContarHistoriaPage';
import { FormularioAdocaoPage } from './pages/FormularioAdocaoPage';
import { HistoriasPage } from './pages/HistoriasPage';
import { InicioPage } from './pages/InicioPage';
import { LoginPage } from './pages/LoginPage';
import { MeusPedidosPage } from './pages/MeusPedidosPage';
import { PedidoDetalhePage } from './pages/PedidoDetalhePage';
import { PerfilPage } from './pages/PerfilPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <Container maxWidth="sm">
      <ErrorState
        title="Não encontrado"
        message="A página que você tentou acessar não existe ou foi movida."
        actionLabel="Voltar ao início"
        onRetry={() => navigate('/')}
      />
    </Container>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <ScrollToTop />
          <Routes>
            <Route element={<Layout />}>
              {/* Telas públicas (V1 a V4) */}
              <Route path="/" element={<InicioPage />} />
              <Route path="/animais" element={<AnimaisPage />} />
              <Route path="/animais/:id" element={<AnimalDetalhePage />} />
              <Route path="/historias" element={<HistoriasPage />} />

              {/* Autenticação (E1, E2) */}
              <Route
                path="/entrar"
                element={
                  <GuestOnly>
                    <LoginPage />
                  </GuestOnly>
                }
              />
              <Route
                path="/cadastro"
                element={
                  <GuestOnly>
                    <CadastroPage />
                  </GuestOnly>
                }
              />

              {/* Perfil e senha (E3, E4) */}
              <Route
                path="/perfil"
                element={
                  <RequireAuth>
                    <PerfilPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/perfil/senha"
                element={
                  <RequireAuth>
                    <AlterarSenhaPage />
                  </RequireAuth>
                }
              />

              {/* Adotante (D1 a D4) */}
              <Route
                path="/animais/:id/adotar"
                element={
                  <RequireAdotante>
                    <FormularioAdocaoPage />
                  </RequireAdotante>
                }
              />
              <Route
                path="/meus-pedidos"
                element={
                  <RequireAdotante>
                    <MeusPedidosPage />
                  </RequireAdotante>
                }
              />
              <Route
                path="/pedidos/:id"
                element={
                  <RequireAdotante>
                    <PedidoDetalhePage />
                  </RequireAdotante>
                }
              />
              <Route
                path="/pedidos/:id/historia"
                element={
                  <RequireAdotante>
                    <ContarHistoriaPage />
                  </RequireAdotante>
                }
              />

              {/* Administrador (A1 a A4) */}
              <Route
                path="/admin/pedidos"
                element={
                  <RequireAdmin>
                    <AdminPedidosPage />
                  </RequireAdmin>
                }
              />
              <Route
                path="/admin/pedidos/:id"
                element={
                  <RequireAdmin>
                    <AdminAnalisarPedidoPage />
                  </RequireAdmin>
                }
              />
              <Route
                path="/admin/animais"
                element={
                  <RequireAdmin>
                    <AdminAnimaisPage />
                  </RequireAdmin>
                }
              />
              <Route
                path="/admin/animais/novo"
                element={
                  <RequireAdmin>
                    <AdminAnimalFormPage />
                  </RequireAdmin>
                }
              />
              <Route
                path="/admin/animais/:id/editar"
                element={
                  <RequireAdmin>
                    <AdminAnimalFormPage />
                  </RequireAdmin>
                }
              />

              {/* Fallback 404 */}
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
