import { useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Container from '@mui/material/Container';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { KeyRound, LogOut, ShieldCheck, User } from 'lucide-react';
import { ErrorState, LoadingState } from '../components/FeedbackStates';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { paletteTokens } from '../theme';

export function PerfilPage() {
  const { user, atualizarNome, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [perfil, setPerfil] = useState(user);
  const [nome, setNome] = useState(user?.nome || '');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [saving, setSaving] = useState(false);

  const carregar = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const dados = await api.eu();
      setPerfil(dados);
      setNome(dados.nome || '');
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregar();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!nome.trim()) {
      setFieldErrors({ nome: 'Informe seu nome.' });
      return;
    }

    setSaving(true);
    setFieldErrors({});
    setGeneralError('');
    try {
      const atualizado = await atualizarNome(nome);
      setPerfil(atualizado);
      showToast('Perfil atualizado com sucesso.');
    } catch (err) {
      setFieldErrors(err.fieldErrors || {});
      if (Object.keys(err.fieldErrors || {}).length === 0) {
        setGeneralError(err.message);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    showToast('Você saiu da sua conta.', 'info');
    navigate('/');
  };

  if (loading) {
    return (
      <Container maxWidth="sm">
        <LoadingState message="Carregando seu perfil..." />
      </Container>
    );
  }

  if (loadError) {
    return (
      <Container maxWidth="sm">
        <ErrorState message={loadError} onRetry={carregar} />
      </Container>
    );
  }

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
        <Stack
          direction="row"
          spacing={2}
          sx={{ mb: 1, alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Typography variant="h2" component="h1" sx={{ fontSize: { xs: '1.85rem', sm: '2.15rem' } }}>
            Meu perfil
          </Typography>
          <Chip
            icon={perfil?.is_staff ? <ShieldCheck size={15} /> : <User size={15} />}
            label={perfil?.is_staff ? 'Administrador' : 'Adotante'}
            size="small"
            sx={{
              backgroundColor: perfil?.is_staff ? paletteTokens.terracottaSoft : paletteTokens.forestSoft,
              color: perfil?.is_staff ? paletteTokens.terracottaDark : paletteTokens.forestDark,
            }}
          />
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Mantenha seu nome atualizado para facilitar o contato com o abrigo.
        </Typography>

        {generalError && (
          <Alert severity="error" sx={{ mb: 2.5 }}>
            {generalError}
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit} noValidate>
          <Stack spacing={2.25}>
            <TextField
              label="Nome"
              value={nome}
              onChange={(e) => {
                setNome(e.target.value);
                setFieldErrors({});
                setGeneralError('');
              }}
              error={Boolean(fieldErrors.nome)}
              helperText={fieldErrors.nome}
              required
              fullWidth
            />
            <TextField
              label="E-mail"
              value={perfil?.email || ''}
              disabled
              helperText="O e-mail de acesso não pode ser alterado."
              fullWidth
            />
            <Button type="submit" variant="contained" size="large" disabled={saving}>
              {saving ? 'Salvando...' : 'Salvar alterações'}
            </Button>
          </Stack>
        </Box>

        <Divider sx={{ my: 3.5 }} />

        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          sx={{ justifyContent: 'space-between' }}
        >
          <Button
            component={RouterLink}
            to="/perfil/senha"
            variant="outlined"
            startIcon={<KeyRound size={16} />}
          >
            Alterar senha
          </Button>
          <Button
            variant="text"
            color="error"
            startIcon={<LogOut size={16} />}
            onClick={handleLogout}
          >
            Sair da conta
          </Button>
        </Stack>
      </Box>
    </Container>
  );
}
