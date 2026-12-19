import { useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { paletteTokens } from '../theme';

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errosLocais = {};
    if (!email.trim()) errosLocais.email = 'Informe seu e-mail.';
    if (!password) errosLocais.password = 'Informe sua senha.';
    if (Object.keys(errosLocais).length > 0) {
      setFieldErrors(errosLocais);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    setGeneralError('');
    try {
      const perfil = await login({ email, password });
      showToast(`Olá, ${perfil.nome.split(' ')[0]}!`);
      const from = location.state?.from?.pathname;
      if (from && (!perfil.is_staff || !from.includes('/adotar'))) {
        navigate(from, { replace: true });
      } else {
        navigate(perfil.is_staff ? '/admin/pedidos' : '/animais', { replace: true });
      }
    } catch (err) {
      setFieldErrors(err.fieldErrors || {});
      setGeneralError(
        err.status === 401
          ? 'E-mail ou senha inválidos. Confira seus dados e tente novamente.'
          : err.message,
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Container maxWidth="sm">
      <Box
        sx={{
          p: { xs: 3, sm: 4.5 },
          borderRadius: 5,
          border: `1px solid ${paletteTokens.border}`,
          backgroundColor: paletteTokens.surface,
        }}
      >
        <Typography variant="h2" component="h1" sx={{ fontSize: { xs: '1.85rem', sm: '2.2rem' }, mb: 1 }}>
          Entrar
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
          Acesse sua conta para acompanhar seus pedidos de adoção ou gerenciar o abrigo.
        </Typography>

        {generalError && (
          <Alert severity="error" sx={{ mb: 2.5 }}>
            {generalError}
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit} noValidate>
          <Stack spacing={2.25}>
            <TextField
              label="E-mail"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setFieldErrors((p) => ({ ...p, email: '' }));
                setGeneralError('');
              }}
              error={Boolean(fieldErrors.email || fieldErrors.username)}
              helperText={fieldErrors.email || fieldErrors.username}
              autoComplete="email"
              required
              fullWidth
            />
            <TextField
              label="Senha"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setFieldErrors((p) => ({ ...p, password: '' }));
                setGeneralError('');
              }}
              error={Boolean(fieldErrors.password)}
              helperText={fieldErrors.password}
              autoComplete="current-password"
              required
              fullWidth
            />
            <Button type="submit" variant="contained" size="large" disabled={submitting} fullWidth>
              {submitting ? 'Entrando...' : 'Entrar'}
            </Button>
          </Stack>
        </Box>

        <Typography variant="body2" color="text.secondary" sx={{ mt: 3, textAlign: 'center' }}>
          Ainda não tem conta?{' '}
          <Link component={RouterLink} to="/cadastro" state={location.state} sx={{ fontWeight: 600 }}>
            Criar conta
          </Link>
        </Typography>
      </Box>
    </Container>
  );
}
