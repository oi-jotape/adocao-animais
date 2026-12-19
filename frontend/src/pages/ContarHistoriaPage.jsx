import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import FormHelperText from '@mui/material/FormHelperText';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { ArrowLeft, ImagePlus, Sparkles } from 'lucide-react';
import { ErrorState, LoadingState } from '../components/FeedbackStates';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { paletteTokens } from '../theme';

export function ContarHistoriaPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [pedido, setPedido] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState('');

  const [texto, setTexto] = useState('');
  const [foto, setFoto] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const carregarPedido = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    setNotFound(false);
    try {
      const dados = await api.detalharPedido(id);
      setPedido(dados);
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
    carregarPedido();
  }, [carregarPedido]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFoto(file);
    setPreviewUrl(URL.createObjectURL(file));
    setFieldErrors((p) => ({ ...p, foto: '' }));
    setGeneralError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const erros = {};
    if (!texto.trim()) erros.texto = 'Escreva como está sendo a adaptação no novo lar.';
    if (!foto) erros.foto = 'Envie uma foto do animal no novo lar.';
    if (Object.keys(erros).length > 0) {
      setFieldErrors(erros);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    setGeneralError('');
    try {
      const formData = new FormData();
      formData.append('pedido', String(id));
      formData.append('texto', texto.trim());
      formData.append('foto', foto);
      await api.criarHistoria(formData);
      showToast('História publicada com sucesso!');
      navigate('/historias', { replace: true });
    } catch (err) {
      setFieldErrors(err.fieldErrors || {});
      const msgPedido = err.fieldErrors?.pedido;
      if (msgPedido) {
        setGeneralError(msgPedido);
      } else if (Object.keys(err.fieldErrors || {}).length === 0 || err.status !== 400) {
        setGeneralError(err.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Container maxWidth="sm">
        <LoadingState message="Carregando dados da adoção..." />
      </Container>
    );
  }

  if (notFound) {
    return (
      <Container maxWidth="sm">
        <ErrorState
          title="Não encontrado"
          message="Este pedido não foi encontrado."
          actionLabel="Voltar aos meus pedidos"
          onRetry={() => navigate('/meus-pedidos')}
        />
      </Container>
    );
  }

  if (loadError || !pedido) {
    return (
      <Container maxWidth="sm">
        <ErrorState message={loadError} onRetry={carregarPedido} />
      </Container>
    );
  }

  const jaPublicada = Boolean(pedido.tem_historia);
  const naoAprovado = pedido.status !== 'aprovado';
  const bloqueado = jaPublicada || naoAprovado;

  return (
    <Container maxWidth="sm">
      <Button
        component={RouterLink}
        to={`/pedidos/${pedido.id}`}
        variant="text"
        color="inherit"
        startIcon={<ArrowLeft size={16} />}
        sx={{ mb: 2, px: 1 }}
      >
        Voltar ao pedido
      </Button>

      <Box
        sx={{
          p: { xs: 3, sm: 4 },
          borderRadius: 5,
          border: `1px solid ${paletteTokens.border}`,
          backgroundColor: paletteTokens.surface,
        }}
      >
        <Typography variant="h2" component="h1" sx={{ fontSize: { xs: '1.75rem', sm: '2.1rem' }, mb: 0.75 }}>
          Contar nossa história
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Compartilhe uma foto de <strong>{pedido.animal?.nome}</strong> no novo lar e inspire outras famílias a adotarem.
        </Typography>

        {jaPublicada && (
          <Alert severity="info" sx={{ mb: 2.5 }}>
            Você já publicou uma história para este pedido.
          </Alert>
        )}

        {naoAprovado && (
          <Alert severity="warning" sx={{ mb: 2.5 }}>
            Só é possível publicar uma história quando o pedido estiver aprovado.
          </Alert>
        )}

        {generalError && (
          <Alert severity="error" sx={{ mb: 2.5 }}>
            {generalError}
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit} noValidate>
          <Stack spacing={2.5}>
            <Box>
              <Button
                component="label"
                variant="outlined"
                startIcon={<ImagePlus size={18} />}
                disabled={bloqueado}
                fullWidth
                sx={{ py: 1.5, borderStyle: 'dashed' }}
              >
                {foto ? 'Trocar foto escolhida' : 'Escolher foto no novo lar'}
                <input type="file" hidden accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleFileChange} />
              </Button>
              {fieldErrors.foto && (
                <FormHelperText error sx={{ mx: 1.5 }}>
                  {fieldErrors.foto}
                </FormHelperText>
              )}

              {previewUrl && (
                <Box
                  sx={{
                    mt: 2,
                    borderRadius: 3.5,
                    overflow: 'hidden',
                    border: `1px solid ${paletteTokens.border}`,
                    backgroundColor: paletteTokens.surfaceWarm,
                  }}
                >
                  <Box
                    component="img"
                    src={previewUrl}
                    alt="Pré-visualização da foto da história"
                    sx={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', display: 'block' }}
                  />
                </Box>
              )}
            </Box>

            <TextField
              label="Como está sendo a vida juntos?"
              placeholder="Conte sobre a chegada, as brincadeiras e a adaptação..."
              value={texto}
              onChange={(e) => {
                setTexto(e.target.value);
                setFieldErrors((p) => ({ ...p, texto: '' }));
                setGeneralError('');
              }}
              error={Boolean(fieldErrors.texto)}
              helperText={fieldErrors.texto}
              disabled={bloqueado}
              multiline
              minRows={5}
              required
              fullWidth
            />

            <Button
              type="submit"
              variant="contained"
              size="large"
              startIcon={<Sparkles size={17} />}
              disabled={submitting || bloqueado}
            >
              {submitting ? 'Publicando...' : 'Publicar'}
            </Button>
          </Stack>
        </Box>
      </Box>
    </Container>
  );
}
