import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Container from '@mui/material/Container';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormHelperText from '@mui/material/FormHelperText';
import FormLabel from '@mui/material/FormLabel';
import Grid from '@mui/material/Grid';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { ArrowLeft, Send } from 'lucide-react';
import { ErrorState, LoadingState } from '../components/FeedbackStates';
import { AnimalStatusBadge } from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { paletteTokens } from '../theme';
import { formatarTelefone, labelEspecie, labelPorte, labelSexo } from '../utils/format';

const MIN_MOTIVACAO = 50;

export function FormularioAdocaoPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [animal, setAnimal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState('');

  const [form, setForm] = useState({
    telefone: '',
    tipo_moradia: '',
    outros_animais: '',
    todos_concordam: false,
    motivacao: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const carregarAnimal = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    setNotFound(false);
    try {
      const dados = await api.detalharAnimal(id);
      setAnimal(dados);
    } catch (err) {
      if (err.status === 404) {
        setNotFound(true);
      } else {
        setLoadError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    carregarAnimal();
  }, [carregarAnimal]);

  const motivacaoLimpa = form.motivacao.trim();
  const faltamChars = Math.max(0, MIN_MOTIVACAO - motivacaoLimpa.length);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const erros = {};
    if (!form.telefone.trim()) erros.telefone = 'Informe um telefone para contato.';
    if (!form.tipo_moradia) erros.tipo_moradia = 'Selecione o tipo de moradia.';
    if (form.outros_animais === '') {
      erros.outros_animais = 'Informe se já existem outros animais na casa.';
    }
    if (!form.todos_concordam) {
      erros.todos_concordam = 'Todos na residência precisam concordar com a adoção.';
    }
    if (motivacaoLimpa.length < MIN_MOTIVACAO) {
      erros.motivacao = `A motivação deve ter no mínimo ${MIN_MOTIVACAO} caracteres.`;
    }
    if (Object.keys(erros).length > 0) {
      setFieldErrors(erros);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    setGeneralError('');
    try {
      const criado = await api.criarPedido({
        animal: Number(id),
        telefone: form.telefone.trim(),
        tipo_moradia: form.tipo_moradia,
        outros_animais: form.outros_animais === 'true',
        todos_concordam: form.todos_concordam,
        motivacao: motivacaoLimpa,
      });
      showToast('Pedido de adoção enviado com sucesso!');
      navigate(`/pedidos/${criado.id}`, { replace: true });
    } catch (err) {
      setFieldErrors(err.fieldErrors || {});
      if (Object.keys(err.fieldErrors || {}).length === 0 || err.data?.non_field_errors || err.data?.detail) {
        setGeneralError(err.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Container maxWidth="md">
        <LoadingState message="Preparando formulário de adoção..." />
      </Container>
    );
  }

  if (notFound) {
    return (
      <Container maxWidth="sm">
        <ErrorState
          title="Não encontrado"
          message="Este animal não foi encontrado."
          actionLabel="Voltar aos animais"
          onRetry={() => navigate('/animais')}
        />
      </Container>
    );
  }

  if (loadError || !animal) {
    return (
      <Container maxWidth="md">
        <ErrorState message={loadError} onRetry={carregarAnimal} />
      </Container>
    );
  }

  const animalIndisponivel = animal.status === 'adotado';

  return (
    <Container maxWidth="md">
      <Button
        component={RouterLink}
        to={`/animais/${animal.id}`}
        variant="text"
        color="inherit"
        startIcon={<ArrowLeft size={16} />}
        sx={{ mb: 2, px: 1 }}
      >
        Voltar para {animal.nome}
      </Button>

      <Grid container spacing={3.5} sx={{ alignItems: 'flex-start' }}>
        {/* Resumo do animal */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Box
            sx={{
              borderRadius: 4.5,
              overflow: 'hidden',
              border: `1px solid ${paletteTokens.border}`,
              backgroundColor: paletteTokens.surface,
            }}
          >
            <Box
              component="img"
              src={animal.foto}
              alt={animal.nome}
              sx={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', display: 'block' }}
            />
            <Box sx={{ p: 2.25 }}>
              <Stack
                direction="row"
                spacing={1}
                sx={{ mb: 0.75, alignItems: 'center', justifyContent: 'space-between' }}
              >
                <Typography variant="h5">{animal.nome}</Typography>
                <AnimalStatusBadge status={animal.status} />
              </Stack>
              <Typography variant="body2" color="text.secondary">
                {labelEspecie(animal.especie)} · {animal.idade} · {labelSexo(animal.sexo)} · Porte{' '}
                {labelPorte(animal.porte).toLowerCase()}
              </Typography>
            </Box>
          </Box>
        </Grid>

        {/* Formulário de adoção */}
        <Grid size={{ xs: 12, md: 8 }}>
          <Box
            sx={{
              p: { xs: 2.5, sm: 4 },
              borderRadius: 5,
              border: `1px solid ${paletteTokens.border}`,
              backgroundColor: paletteTokens.surface,
            }}
          >
            <Typography variant="h2" component="h1" sx={{ fontSize: { xs: '1.7rem', sm: '2.05rem' }, mb: 0.75 }}>
              Pedido de adoção
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Conte um pouco sobre sua casa e sua rotina para a equipe do abrigo avaliar sua candidatura.
            </Typography>

            {animal.status === 'em_processo' && (
              <Alert severity="warning" sx={{ mb: 2.5 }}>
                Este animal já tem pedidos em análise, mas você ainda pode enviar sua candidatura.
              </Alert>
            )}

            {animalIndisponivel && (
              <Alert severity="info" sx={{ mb: 2.5 }}>
                {animal.nome} já foi adotado e não recebe novos pedidos.
              </Alert>
            )}

            {generalError && (
              <Alert severity="error" sx={{ mb: 2.5 }}>
                {generalError}
              </Alert>
            )}

            <Box component="form" onSubmit={handleSubmit} noValidate>
              <Stack spacing={2.5}>
                <TextField
                  label="Telefone / WhatsApp"
                  placeholder="(84) 99999-0000"
                  value={form.telefone}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, telefone: formatarTelefone(e.target.value) }));
                    setFieldErrors((p) => ({ ...p, telefone: '' }));
                    setGeneralError('');
                  }}
                  error={Boolean(fieldErrors.telefone)}
                  helperText={fieldErrors.telefone}
                  disabled={animalIndisponivel}
                  required
                  fullWidth
                />

                <FormControl fullWidth required error={Boolean(fieldErrors.tipo_moradia)} disabled={animalIndisponivel}>
                  <InputLabel id="tipo-moradia-label">Tipo de moradia</InputLabel>
                  <Select
                    labelId="tipo-moradia-label"
                    label="Tipo de moradia"
                    value={form.tipo_moradia}
                    onChange={(e) => {
                      setForm((p) => ({ ...p, tipo_moradia: e.target.value }));
                      setFieldErrors((p) => ({ ...p, tipo_moradia: '' }));
                    }}
                  >
                    <MenuItem value="casa_com_quintal">Casa com quintal</MenuItem>
                    <MenuItem value="casa_sem_quintal">Casa sem quintal</MenuItem>
                    <MenuItem value="apartamento">Apartamento</MenuItem>
                  </Select>
                  {fieldErrors.tipo_moradia && <FormHelperText>{fieldErrors.tipo_moradia}</FormHelperText>}
                </FormControl>

                <FormControl error={Boolean(fieldErrors.outros_animais)} disabled={animalIndisponivel} required>
                  <FormLabel id="outros-animais-label">Já existem outros animais na casa?</FormLabel>
                  <RadioGroup
                    row
                    aria-labelledby="outros-animais-label"
                    value={form.outros_animais}
                    onChange={(e) => {
                      setForm((p) => ({ ...p, outros_animais: e.target.value }));
                      setFieldErrors((p) => ({ ...p, outros_animais: '' }));
                    }}
                  >
                    <FormControlLabel value="true" control={<Radio />} label="Sim" />
                    <FormControlLabel value="false" control={<Radio />} label="Não" />
                  </RadioGroup>
                  {fieldErrors.outros_animais && <FormHelperText>{fieldErrors.outros_animais}</FormHelperText>}
                </FormControl>

                <FormControl error={Boolean(fieldErrors.todos_concordam)} disabled={animalIndisponivel}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={form.todos_concordam}
                        onChange={(e) => {
                          setForm((p) => ({ ...p, todos_concordam: e.target.checked }));
                          setFieldErrors((p) => ({ ...p, todos_concordam: '' }));
                        }}
                      />
                    }
                    label="Todos os moradores da casa concordam com a adoção"
                  />
                  {fieldErrors.todos_concordam && <FormHelperText>{fieldErrors.todos_concordam}</FormHelperText>}
                </FormControl>

                <Box>
                  <TextField
                    label="Por que você deseja adotar este animal?"
                    placeholder="Conte sobre sua rotina, espaço disponível e cuidados planejados..."
                    value={form.motivacao}
                    onChange={(e) => {
                      setForm((p) => ({ ...p, motivacao: e.target.value }));
                      setFieldErrors((p) => ({ ...p, motivacao: '' }));
                    }}
                    error={Boolean(fieldErrors.motivacao)}
                    helperText={fieldErrors.motivacao}
                    disabled={animalIndisponivel}
                    multiline
                    minRows={4}
                    required
                    fullWidth
                  />
                  <Stack direction="row" sx={{ mt: 0.75, px: 0.5, justifyContent: 'space-between' }}>
                    <Typography variant="caption" color="text.secondary">
                      {faltamChars > 0
                        ? `Faltam ${faltamChars} caracteres para o mínimo obrigatório`
                        : 'Mínimo de caracteres atingido'}
                    </Typography>
                    <Typography
                      variant="caption"
                      className="tabular-nums"
                      sx={{
                        fontWeight: 600,
                        color: faltamChars > 0 ? paletteTokens.amber : paletteTokens.forest,
                      }}
                    >
                      {motivacaoLimpa.length} / {MIN_MOTIVACAO}
                    </Typography>
                  </Stack>
                </Box>

                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  endIcon={<Send size={17} />}
                  disabled={submitting || animalIndisponivel}
                >
                  {submitting ? 'Enviando pedido...' : 'Enviar pedido'}
                </Button>
              </Stack>
            </Box>
          </Box>
        </Grid>
      </Grid>
    </Container>
  );
}
