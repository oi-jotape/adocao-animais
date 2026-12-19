import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { ArrowLeft } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { paletteTokens } from '../theme';

export function AlterarSenhaPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    senha_atual: '',
    nova_senha: '',
    confirmar_nova_senha: '',
  });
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
    const erros = {};
    if (!form.senha_atual) erros.senha_atual = 'Informe sua senha atual.';
    if (!form.nova_senha) erros.nova_senha = 'Informe a nova senha.';
    if (form.nova_senha !== form.confirmar_nova_senha) {
      erros.confirmar_nova_senha = 'A confirmação não corresponde à nova senha.';
    }
    if (Object.keys(erros).length > 0) {
      setFieldErrors(erros);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    setGeneralError('');
    try {
      await api.alterarSenha({
        senha_atual: form.senha_atual,
        nova_senha: form.nova_senha,
      });
      showToast('Senha alterada com sucesso.');
      navigate('/perfil');
    } catch (err) {
      setFieldErrors(err.fieldErrors || {});
      if (Object.keys(err.fieldErrors || {}).length === 0) {
        setGeneralError(err.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Container maxWidth="sm">
      <Button
        component={RouterLink}
        to="/perfil"
        variant="text"
        color="inherit"
        startIcon={<ArrowLeft size={16} />}
        sx={{ mb: 2, px: 1 }}
      >
        Voltar ao perfil
      </Button>

      <Box
        sx={{
          p: { xs: 3, sm: 4.5 },
          borderRadius: 5,
          border: `1px solid ${paletteTokens.border}`,
          backgroundColor: paletteTokens.surface,
        }}
      >
        <Typography variant="h2" component="h1" sx={{ fontSize: { xs: '1.85rem', sm: '2.15rem' }, mb: 1 }}>
          Alterar senha
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Escolha uma nova senha forte com pelo menos 8 caracteres.
        </Typography>

        {generalError && (
          <Alert severity="error" sx={{ mb: 2.5 }}>
            {generalError}
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit} noValidate>
          <Stack spacing={2.25}>
            <TextField
              label="Senha atual"
              type="password"
              value={form.senha_atual}
              onChange={handleChange('senha_atual')}
              error={Boolean(fieldErrors.senha_atual)}
              helperText={fieldErrors.senha_atual}
              autoComplete="current-password"
              required
              fullWidth
            />
            <TextField
              label="Nova senha"
              type="password"
              value={form.nova_senha}
              onChange={handleChange('nova_senha')}
              error={Boolean(fieldErrors.nova_senha)}
              helperText={fieldErrors.nova_senha}
              autoComplete="new-password"
              required
              fullWidth
            />
            <TextField
              label="Confirmar nova senha"
              type="password"
              value={form.confirmar_nova_senha}
              onChange={handleChange('confirmar_nova_senha')}
              error={Boolean(fieldErrors.confirmar_nova_senha)}
              helperText={fieldErrors.confirmar_nova_senha}
              autoComplete="new-password"
              required
              fullWidth
            />
            <Button type="submit" variant="contained" size="large" disabled={submitting} fullWidth>
              {submitting ? 'Atualizando senha...' : 'Atualizar senha'}
            </Button>
          </Stack>
        </Box>
      </Box>
    </Container>
  );
}
