import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Container from '@mui/material/Container';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormHelperText from '@mui/material/FormHelperText';
import Grid from '@mui/material/Grid';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { ArrowLeft, ImagePlus, Save, Trash2 } from 'lucide-react';
import { ErrorState, LoadingState } from '../components/FeedbackStates';
import { AnimalStatusBadge } from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { paletteTokens } from '../theme';
import { dataHojeISO } from '../utils/format';

export function AdminAnimalFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [animalAtual, setAnimalAtual] = useState(null);
  const [loading, setLoading] = useState(isEdit);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState('');

  const [form, setForm] = useState({
    nome: '',
    especie: 'cachorro',
    sexo: 'macho',
    porte: 'medio',
    nascimento_aproximado: '',
    chegada: dataHojeISO(),
    castrado: false,
    vacinado: false,
    temperamento: '',
    historia: '',
  });
  const [fotoArquivo, setFotoArquivo] = useState(null);
  const [fotoPreview, setFotoPreview] = useState('');
  const [fotoExistente, setFotoExistente] = useState('');

  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const carregarAnimal = useCallback(async () => {
    if (!isEdit) return;
    setLoading(true);
    setLoadError('');
    setNotFound(false);
    try {
      const dados = await api.detalharAnimal(id);
      setAnimalAtual(dados);
      setForm({
        nome: dados.nome || '',
        especie: dados.especie || 'cachorro',
        sexo: dados.sexo || 'macho',
        porte: dados.porte || 'medio',
        nascimento_aproximado: dados.nascimento_aproximado || '',
        chegada: dados.chegada || dataHojeISO(),
        castrado: Boolean(dados.castrado),
        vacinado: Boolean(dados.vacinado),
        temperamento: dados.temperamento || '',
        historia: dados.historia || '',
      });
      setFotoExistente(dados.foto || '');
    } catch (err) {
      if (err.status === 404) {
        setNotFound(true);
      } else {
        setLoadError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, [id, isEdit]);

  useEffect(() => {
    carregarAnimal();
  }, [carregarAnimal]);

  useEffect(() => {
    return () => {
      if (fotoPreview) URL.revokeObjectURL(fotoPreview);
    };
  }, [fotoPreview]);

  const handleChange = (campo) => (e) => {
    const valor = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [campo]: valor }));
    setFieldErrors((prev) => ({ ...prev, [campo]: '' }));
    setGeneralError('');
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (fotoPreview) URL.revokeObjectURL(fotoPreview);
    setFotoArquivo(file);
    setFotoPreview(URL.createObjectURL(file));
    setFieldErrors((prev) => ({ ...prev, foto: '' }));
    setGeneralError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const erros = {};
    if (!form.nome.trim()) erros.nome = 'Informe o nome do animal.';
    if (!form.especie) erros.especie = 'Selecione a espécie.';
    if (!form.sexo) erros.sexo = 'Selecione o sexo.';
    if (!form.porte) erros.porte = 'Selecione o porte.';
    if (!form.nascimento_aproximado) {
      erros.nascimento_aproximado = 'Informe a data aproximada de nascimento.';
    }
    if (!form.chegada) {
      erros.chegada = 'Informe a data de chegada ao abrigo.';
    }
    if (!form.historia.trim()) erros.historia = 'Conte a história do animal.';
    if (!isEdit && !fotoArquivo) erros.foto = 'Envie uma foto do animal.';

    if (Object.keys(erros).length > 0) {
      setFieldErrors(erros);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    setGeneralError('');

    try {
      const formData = new FormData();
      formData.append('nome', form.nome.trim());
      formData.append('especie', form.especie);
      formData.append('sexo', form.sexo);
      formData.append('porte', form.porte);
      formData.append('nascimento_aproximado', form.nascimento_aproximado);
      formData.append('chegada', form.chegada);
      formData.append('castrado', form.castrado ? 'true' : 'false');
      formData.append('vacinado', form.vacinado ? 'true' : 'false');
      formData.append('temperamento', form.temperamento.trim());
      formData.append('historia', form.historia.trim());
      if (fotoArquivo) {
        formData.append('foto', fotoArquivo);
      }

      if (isEdit) {
        await api.atualizarAnimal(id, formData);
        showToast('Animal atualizado com sucesso.');
      } else {
        await api.criarAnimal(formData);
        showToast('Animal cadastrado com sucesso!');
      }
      navigate('/admin/animais', { replace: true });
    } catch (err) {
      setFieldErrors(err.fieldErrors || {});
      if (
        Object.keys(err.fieldErrors || {}).length === 0 ||
        err.data?.detail ||
        err.data?.non_field_errors
      ) {
        setGeneralError(err.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const confirmarExclusao = async () => {
    setDeleting(true);
    setGeneralError('');
    try {
      await api.excluirAnimal(id);
      showToast('Animal excluído do abrigo.', 'info');
      navigate('/admin/animais', { replace: true });
    } catch (err) {
      setConfirmDeleteOpen(false);
      setGeneralError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <Container maxWidth="md">
        <LoadingState message="Carregando dados do animal..." />
      </Container>
    );
  }

  if (notFound) {
    return (
      <Container maxWidth="sm">
        <ErrorState
          title="Não encontrado"
          message="Este animal não foi encontrado no cadastro."
          actionLabel="Voltar aos animais"
          onRetry={() => navigate('/admin/animais')}
        />
      </Container>
    );
  }

  if (loadError) {
    return (
      <Container maxWidth="md">
        <ErrorState message={loadError} onRetry={carregarAnimal} />
      </Container>
    );
  }

  const imagemExibida = fotoPreview || fotoExistente;
  const totalPedidos = animalAtual?.total_pedidos ?? 0;
  const podeExcluir = isEdit && totalPedidos === 0;
  const hoje = dataHojeISO();

  return (
    <Container maxWidth="md">
      <Button
        component={RouterLink}
        to="/admin/animais"
        variant="text"
        color="inherit"
        startIcon={<ArrowLeft size={16} />}
        sx={{ mb: 2, px: 1 }}
      >
        Voltar aos animais
      </Button>

      <Box
        sx={{
          p: { xs: 2.5, sm: 4 },
          borderRadius: 5,
          border: `1px solid ${paletteTokens.border}`,
          backgroundColor: paletteTokens.surface,
        }}
      >
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          sx={{
            mb: 1,
            alignItems: { xs: 'flex-start', sm: 'center' },
            justifyContent: 'space-between',
          }}
        >
          <Typography
            variant="h2"
            component="h1"
            sx={{ fontSize: { xs: '1.75rem', sm: '2.15rem' } }}
          >
            {isEdit ? `Editar ${animalAtual?.nome || 'animal'}` : 'Novo animal'}
          </Typography>
          {isEdit && animalAtual?.status && (
            <AnimalStatusBadge status={animalAtual.status} size="medium" />
          )}
        </Stack>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          {isEdit
            ? 'Atualize as informações exibidas na vitrine do abrigo. O status é atualizado automaticamente pelos pedidos.'
            : 'Preencha os dados e adicione uma foto nítida para divulgar o animal para adoção.'}
        </Typography>

        {generalError && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {generalError}
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit} noValidate>
          <Grid container spacing={3.5} sx={{ alignItems: 'flex-start' }}>
            {/* Coluna da foto com pré-visualização */}
            <Grid size={{ xs: 12, md: 4 }}>
              <Stack spacing={1.5}>
                <Box
                  sx={{
                    width: '100%',
                    aspectRatio: '4 / 3',
                    borderRadius: 4,
                    overflow: 'hidden',
                    border: `1px ${imagemExibida ? 'solid' : 'dashed'} ${
                      fieldErrors.foto ? paletteTokens.ruby : paletteTokens.borderStrong
                    }`,
                    backgroundColor: paletteTokens.surfaceWarm,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: paletteTokens.inkMuted,
                    textAlign: 'center',
                    p: imagemExibida ? 0 : 2,
                  }}
                >
                  {imagemExibida ? (
                    <Box
                      component="img"
                      src={imagemExibida}
                      alt="Pré-visualização do animal"
                      sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  ) : (
                    <>
                      <ImagePlus size={28} />
                      <Typography variant="body2" sx={{ mt: 1, fontWeight: 500 }}>
                        Nenhuma foto selecionada
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        JPG, PNG, WEBP ou GIF até 5 MB
                      </Typography>
                    </>
                  )}
                </Box>

                <Button
                  component="label"
                  variant="outlined"
                  startIcon={<ImagePlus size={16} />}
                  fullWidth
                >
                  {imagemExibida ? 'Trocar foto' : 'Escolher foto'}
                  <input
                    type="file"
                    hidden
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleFileChange}
                  />
                </Button>

                {fieldErrors.foto && (
                  <FormHelperText error sx={{ mx: 0.5 }}>
                    {fieldErrors.foto}
                  </FormHelperText>
                )}

                {isEdit && animalAtual && (
                  <Box
                    sx={{
                      p: 1.75,
                      borderRadius: 3,
                      backgroundColor: paletteTokens.surfaceWarm,
                      border: `1px solid ${paletteTokens.border}`,
                    }}
                  >
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                      Idade calculada: <strong>{animalAtual.idade}</strong>
                    </Typography>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      className="tabular-nums"
                      sx={{ display: 'block', mt: 0.5 }}
                    >
                      Pedidos vinculados: <strong>{totalPedidos}</strong> (
                      {(animalAtual.pedidos_ativos ?? 0) === 1
                        ? '1 ativo'
                        : `${animalAtual.pedidos_ativos ?? 0} ativos`}
                      )
                    </Typography>
                  </Box>
                )}
              </Stack>
            </Grid>

            {/* Coluna dos campos */}
            <Grid size={{ xs: 12, md: 8 }}>
              <Stack spacing={2.25}>
                <TextField
                  label="Nome"
                  placeholder="Ex.: Paçoca"
                  value={form.nome}
                  onChange={handleChange('nome')}
                  error={Boolean(fieldErrors.nome)}
                  helperText={fieldErrors.nome}
                  slotProps={{ htmlInput: { maxLength: 50 } }}
                  required
                  fullWidth
                />

                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <FormControl fullWidth required error={Boolean(fieldErrors.especie)}>
                      <InputLabel id="animal-especie-label">Espécie</InputLabel>
                      <Select
                        labelId="animal-especie-label"
                        label="Espécie"
                        value={form.especie}
                        onChange={handleChange('especie')}
                      >
                        <MenuItem value="cachorro">Cachorro</MenuItem>
                        <MenuItem value="gato">Gato</MenuItem>
                        <MenuItem value="outro">Outro</MenuItem>
                      </Select>
                      {fieldErrors.especie && (
                        <FormHelperText>{fieldErrors.especie}</FormHelperText>
                      )}
                    </FormControl>
                  </Grid>

                  <Grid size={{ xs: 12, sm: 4 }}>
                    <FormControl fullWidth required error={Boolean(fieldErrors.sexo)}>
                      <InputLabel id="animal-sexo-label">Sexo</InputLabel>
                      <Select
                        labelId="animal-sexo-label"
                        label="Sexo"
                        value={form.sexo}
                        onChange={handleChange('sexo')}
                      >
                        <MenuItem value="macho">Macho</MenuItem>
                        <MenuItem value="femea">Fêmea</MenuItem>
                      </Select>
                      {fieldErrors.sexo && <FormHelperText>{fieldErrors.sexo}</FormHelperText>}
                    </FormControl>
                  </Grid>

                  <Grid size={{ xs: 12, sm: 4 }}>
                    <FormControl fullWidth required error={Boolean(fieldErrors.porte)}>
                      <InputLabel id="animal-porte-label">Porte</InputLabel>
                      <Select
                        labelId="animal-porte-label"
                        label="Porte"
                        value={form.porte}
                        onChange={handleChange('porte')}
                      >
                        <MenuItem value="pequeno">Pequeno</MenuItem>
                        <MenuItem value="medio">Médio</MenuItem>
                        <MenuItem value="grande">Grande</MenuItem>
                      </Select>
                      {fieldErrors.porte && <FormHelperText>{fieldErrors.porte}</FormHelperText>}
                    </FormControl>
                  </Grid>
                </Grid>

                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="Nascimento aproximado"
                      type="date"
                      value={form.nascimento_aproximado}
                      onChange={handleChange('nascimento_aproximado')}
                      error={Boolean(fieldErrors.nascimento_aproximado)}
                      helperText={fieldErrors.nascimento_aproximado}
                      slotProps={{
                        inputLabel: { shrink: true },
                        htmlInput: { max: hoje },
                      }}
                      required
                      fullWidth
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="Chegada ao abrigo"
                      type="date"
                      value={form.chegada}
                      onChange={handleChange('chegada')}
                      error={Boolean(fieldErrors.chegada)}
                      helperText={fieldErrors.chegada}
                      slotProps={{
                        inputLabel: { shrink: true },
                        htmlInput: { max: hoje },
                      }}
                      required
                      fullWidth
                    />
                  </Grid>
                </Grid>

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 0.5, sm: 3 }}>
                  <FormControlLabel
                    control={
                      <Checkbox checked={form.castrado} onChange={handleChange('castrado')} />
                    }
                    label="Castrado"
                  />
                  <FormControlLabel
                    control={
                      <Checkbox checked={form.vacinado} onChange={handleChange('vacinado')} />
                    }
                    label="Vacinado"
                  />
                </Stack>

                <TextField
                  label="Temperamento (opcional)"
                  placeholder="Ex.: Brincalhão, carinhoso, se dá bem com crianças"
                  value={form.temperamento}
                  onChange={handleChange('temperamento')}
                  error={Boolean(fieldErrors.temperamento)}
                  helperText={fieldErrors.temperamento}
                  slotProps={{ htmlInput: { maxLength: 200 } }}
                  fullWidth
                />

                <TextField
                  label="História"
                  placeholder="Conte como o animal chegou ao abrigo, sua personalidade e cuidados..."
                  value={form.historia}
                  onChange={handleChange('historia')}
                  error={Boolean(fieldErrors.historia)}
                  helperText={fieldErrors.historia}
                  multiline
                  minRows={4}
                  required
                  fullWidth
                />

                <Divider sx={{ my: 0.5 }} />

                <Stack
                  direction={{ xs: 'column-reverse', sm: 'row' }}
                  spacing={1.5}
                  sx={{
                    alignItems: { xs: 'stretch', sm: 'center' },
                    justifyContent: 'space-between',
                  }}
                >
                  <Box>
                    {podeExcluir && (
                      <Button
                        variant="outlined"
                        color="error"
                        startIcon={<Trash2 size={16} />}
                        onClick={() => setConfirmDeleteOpen(true)}
                        disabled={submitting || deleting}
                      >
                        Excluir
                      </Button>
                    )}
                    {isEdit && totalPedidos > 0 && (
                      <Typography variant="caption" color="text.secondary">
                        Animais com pedidos vinculados não podem ser excluídos.
                      </Typography>
                    )}
                  </Box>

                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                    <Button
                      component={RouterLink}
                      to="/admin/animais"
                      variant="text"
                      color="inherit"
                      disabled={submitting}
                    >
                      Cancelar
                    </Button>
                    <Button
                      type="submit"
                      variant="contained"
                      size="large"
                      startIcon={<Save size={17} />}
                      disabled={submitting}
                    >
                      {submitting ? 'Salvando...' : 'Salvar'}
                    </Button>
                  </Stack>
                </Stack>
              </Stack>
            </Grid>
          </Grid>
        </Box>
      </Box>

      <Dialog
        open={confirmDeleteOpen}
        onClose={() => !deleting && setConfirmDeleteOpen(false)}
      >
        <DialogTitle>Excluir animal?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Tem certeza de que deseja remover <strong>{animalAtual?.nome}</strong> do abrigo? Esta
            ação não pode ser desfeita.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setConfirmDeleteOpen(false)} disabled={deleting}>
            Cancelar
          </Button>
          <Button color="error" variant="contained" onClick={confirmarExclusao} disabled={deleting}>
            {deleting ? 'Excluindo...' : 'Excluir animal'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
