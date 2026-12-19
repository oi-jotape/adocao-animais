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

export function CadastroPage() {
  const { cadastrar } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const destino = location.state?.from?.pathname || '/animais';

  const [form, setForm] = useState({ nome: '', email: '', senha: '', confirmarSenha: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (campo) => (e) => {
    setForm((prev) => ({ ...prev, [campo]: e.target.value }));
    setFieldErrors((prev) => ({ ...prev, [campo]: '' }));
    setGeneralError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errosLocais = {};
    if (!form.nome.trim()) errosLocais.nome = 'Informe seu nome.';
    if (!form.email.trim()) errosLocais.email = 'Informe seu e-mail.';
    if (!form.senha) errosLocais.senha = 'Informe uma senha.';
    if (form.senha !== form.confirmarSenha) {
      errosLocais.confirmarSenha = 'As senhas não conferem.';
    }
    if (Object.keys(errosLocais).length > 0) {
      setFieldErrors(errosLocais);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    setGeneralError('');
    try {
      await cadastrar({ nome: form.nome, email: form.email, senha: form.senha });
      showToast('Conta criada com sucesso! Bem-vindo ao Abrigo Patas.');
      navigate(destino, { replace: true });
    } catch (err) {
      setFieldErrors(err.fieldErrors || {});
      if (Object.keys(err.fieldErrors || {}).length === 0 || err.status !== 400) {
        setGeneralError(err.message);
      }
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
          Criar conta
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
          Cadastre-se para enviar pedidos de adoção, acompanhar o andamento e compartilhar sua história.
        </Typography>

        {generalError && (
          <Alert severity="error" sx={{ mb: 2.5 }}>
            {generalError}
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit} noValidate>
          <Stack spacing={2.25}>
            <TextField
              label="Nome completo"
              value={form.nome}
              onChange={handleChange('nome')}
              error={Boolean(fieldErrors.nome)}
              helperText={fieldErrors.nome}
              autoComplete="name"
              required
              fullWidth
            />
            <TextField
              label="E-mail"
              type="email"
              value={form.email}
              onChange={handleChange('email')}
              error={Boolean(fieldErrors.email)}
              helperText={fieldErrors.email}
              autoComplete="email"
              required
              fullWidth
            />
            <TextField
              label="Senha"
              type="password"
              value={form.senha}
              onChange={handleChange('senha')}
              error={Boolean(fieldErrors.senha)}
              helperText={fieldErrors.senha || 'Mínimo de 8 caracteres, evitando senhas muito comuns.'}
              autoComplete="new-password"
              required
              fullWidth
            />
            <TextField
              label="Confirmar senha"
              type="password"
              value={form.confirmarSenha}
              onChange={handleChange('confirmarSenha')}
              error={Boolean(fieldErrors.confirmarSenha)}
              helperText={fieldErrors.confirmarSenha}
              autoComplete="new-password"
              required
              fullWidth
            />
            <Button type="submit" variant="contained" size="large" disabled={submitting} fullWidth>
              {submitting ? 'Criando conta...' : 'Criar conta'}
            </Button>
          </Stack>
        </Box>

        <Typography variant="body2" color="text.secondary" sx={{ mt: 3, textAlign: 'center' }}>
          Já tem uma conta?{' '}
          <Link component={RouterLink} to="/entrar" state={location.state} sx={{ fontWeight: 600 }}>
            Entrar
          </Link>
        </Typography>
      </Box>
    </Container>
  );
}
