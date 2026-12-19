import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Container from '@mui/material/Container';
import Divider from '@mui/material/Divider';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Heart,
  Pencil,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ErrorState, LoadingState } from '../components/FeedbackStates';
import { AnimalStatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { paletteTokens } from '../theme';
import { formatarData, labelEspecie, labelPorte, labelSexo } from '../utils/format';

export function AnimalDetalhePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin } = useAuth();

  const [animal, setAnimal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState('');

  const carregar = useCallback(async () => {
    setLoading(true);
    setError('');
    setNotFound(false);
    try {
      const dados = await api.detalharAnimal(id);
      setAnimal(dados);
    } catch (err) {
      if (err.status === 404) {
        setNotFound(true);
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  if (loading) {
    return (
      <Container maxWidth="lg">
        <LoadingState message="Carregando detalhes do animal..." />
      </Container>
    );
  }

  if (notFound) {
    return (
      <Container maxWidth="sm">
        <ErrorState
          title="Não encontrado"
          message="Este animal não foi encontrado no abrigo."
          actionLabel="Voltar aos animais"
          onRetry={() => navigate('/animais')}
        />
      </Container>
    );
  }

  if (error || !animal) {
    return (
      <Container maxWidth="md">
        <ErrorState message={error} onRetry={carregar} />
      </Container>
    );
  }

  const podeAdotar = animal.status === 'disponivel' || animal.status === 'em_processo';

  return (
    <Container maxWidth="lg">
      <Button
        component={RouterLink}
        to="/animais"
        variant="text"
        color="inherit"
        startIcon={<ArrowLeft size={16} />}
        sx={{ mb: 2.5, px: 1 }}
      >
        Voltar aos animais
      </Button>

      <Grid container spacing={{ xs: 3.5, md: 5 }} sx={{ alignItems: 'flex-start' }}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Box
            sx={{
              borderRadius: 5,
              overflow: 'hidden',
              border: `1px solid ${paletteTokens.border}`,
              backgroundColor: paletteTokens.surfaceWarm,
            }}
          >
            <Box
              component="img"
              src={animal.foto}
              alt={animal.nome}
              sx={{
                width: '100%',
                aspectRatio: '4 / 3',
                objectFit: 'cover',
                display: 'block',
              }}
            />
          </Box>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Stack spacing={2.5}>
            <Stack
              direction="row"
              spacing={2}
              sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}
            >
              <Typography variant="h1" sx={{ fontSize: { xs: '2.1rem', sm: '2.75rem' } }}>
                {animal.nome}
              </Typography>
              <AnimalStatusBadge status={animal.status} size="medium" />
            </Stack>

            {/* Atributos principais */}
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 1.5,
                p: 2.25,
                borderRadius: 4,
                border: `1px solid ${paletteTokens.border}`,
                backgroundColor: paletteTokens.surface,
              }}
            >
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Espécie
                </Typography>
                <Typography variant="subtitle1">{labelEspecie(animal.especie)}</Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Idade aproximada
                </Typography>
                <Typography variant="subtitle1">{animal.idade}</Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Sexo
                </Typography>
                <Typography variant="subtitle1">{labelSexo(animal.sexo)}</Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Porte
                </Typography>
                <Typography variant="subtitle1">{labelPorte(animal.porte)}</Typography>
              </Box>
            </Box>

            {/* Saúde e tempo no abrigo */}
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
              <Chip
                icon={animal.castrado ? <Check size={15} /> : <X size={15} />}
                label={animal.castrado ? 'Castrado' : 'Não castrado'}
                sx={{
                  backgroundColor: animal.castrado ? paletteTokens.forestSoft : paletteTokens.slateSoft,
                  color: animal.castrado ? paletteTokens.forestDark : paletteTokens.slate,
                }}
              />
              <Chip
                icon={animal.vacinado ? <ShieldCheck size={15} /> : <X size={15} />}
                label={animal.vacinado ? 'Vacinado' : 'Vacinação pendente'}
                sx={{
                  backgroundColor: animal.vacinado ? paletteTokens.forestSoft : paletteTokens.slateSoft,
                  color: animal.vacinado ? paletteTokens.forestDark : paletteTokens.slate,
                }}
              />
              <Chip
                icon={<Clock size={15} />}
                label={`No abrigo há ${animal.tempo_no_abrigo}`}
                sx={{
                  backgroundColor: paletteTokens.surfaceWarm,
                  color: paletteTokens.ink,
                  border: `1px solid ${paletteTokens.border}`,
                }}
              />
              <Chip
                icon={<Calendar size={15} />}
                label={`Chegou em ${formatarData(animal.chegada)}`}
                sx={{
                  backgroundColor: paletteTokens.surface,
                  color: paletteTokens.inkMuted,
                  border: `1px solid ${paletteTokens.border}`,
                }}
              />
            </Stack>

            {animal.temperamento && (
              <Box>
                <Typography variant="h6" sx={{ mb: 0.5 }}>
                  Temperamento
                </Typography>
                <Typography variant="body1" color="text.secondary">
                  {animal.temperamento}
                </Typography>
              </Box>
            )}

            <Divider />

            <Box>
              <Typography variant="h6" sx={{ mb: 0.75 }}>
                História
              </Typography>
              <Typography variant="body1" sx={{ whiteSpace: 'pre-line', maxWidth: '65ch' }}>
                {animal.historia}
              </Typography>
            </Box>

            {animal.status === 'em_processo' && (
              <Alert severity="warning">
                Este animal já tem pedidos em análise, mas você ainda pode se candidatar.
              </Alert>
            )}

            {animal.status === 'adotado' && (
              <Alert severity="success">
                {animal.nome} já foi adotado e está em um novo lar!
              </Alert>
            )}

            {/* Ação principal conforme perfil e status */}
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ pt: 0.5 }}>
              {podeAdotar && !isAuthenticated && (
                <Button
                  component={RouterLink}
                  to="/entrar"
                  state={{ from: { pathname: `/animais/${animal.id}/adotar` } }}
                  variant="contained"
                  size="large"
                  startIcon={<Heart size={18} />}
                >
                  Entre para adotar
                </Button>
              )}

              {podeAdotar && isAuthenticated && !isAdmin && (
                <Button
                  component={RouterLink}
                  to={`/animais/${animal.id}/adotar`}
                  variant="contained"
                  size="large"
                  startIcon={<Heart size={18} />}
                >
                  Quero adotar
                </Button>
              )}

              {isAdmin && (
                <Button
                  component={RouterLink}
                  to={`/admin/animais/${animal.id}/editar`}
                  variant="outlined"
                  size="large"
                  startIcon={<Pencil size={17} />}
                >
                  Editar animal
                </Button>
              )}
            </Stack>
          </Stack>
        </Grid>
      </Grid>
    </Container>
  );
}
