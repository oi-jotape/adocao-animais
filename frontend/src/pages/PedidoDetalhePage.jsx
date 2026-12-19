import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { ArrowLeft, BookHeart, CheckCircle2, XCircle } from 'lucide-react';
import { ErrorState, LoadingState } from '../components/FeedbackStates';
import { PedidoTimeline } from '../components/PedidoTimeline';
import { PedidoStatusBadge } from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { paletteTokens } from '../theme';
import { labelEspecie, labelPorte, labelSexo, labelTipoMoradia } from '../utils/format';

export function PedidoDetalhePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [pedido, setPedido] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [canceling, setCanceling] = useState(false);

  const carregar = useCallback(async () => {
    setLoading(true);
    setError('');
    setNotFound(false);
    try {
      const dados = await api.detalharPedido(id);
      setPedido(dados);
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

  const confirmarCancelamento = async () => {
    setCanceling(true);
    setActionError('');
    try {
      const atualizado = await api.cancelarPedido(id);
      setPedido(atualizado);
      setConfirmOpen(false);
      showToast('Pedido cancelado.', 'info');
    } catch (err) {
      setConfirmOpen(false);
      setActionError(err.message);
    } finally {
      setCanceling(false);
    }
  };

  if (loading) {
    return (
      <Container maxWidth="md">
        <LoadingState message="Carregando detalhes do pedido..." />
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

  if (error || !pedido) {
    return (
      <Container maxWidth="md">
        <ErrorState message={error} onRetry={carregar} />
      </Container>
    );
  }

  const podeCancelar = pedido.status === 'enviado' || pedido.status === 'em_analise';
  const podeContarHistoria = pedido.status === 'aprovado' && !pedido.tem_historia;

  return (
    <Container maxWidth="md">
      <Button
        component={RouterLink}
        to="/meus-pedidos"
        variant="text"
        color="inherit"
        startIcon={<ArrowLeft size={16} />}
        sx={{ mb: 2, px: 1 }}
      >
        Voltar aos meus pedidos
      </Button>

      <Stack spacing={3}>
        {/* Cabeçalho do pedido */}
        <Box
          sx={{
            p: { xs: 2.5, sm: 3.5 },
            borderRadius: 5,
            border: `1px solid ${paletteTokens.border}`,
            backgroundColor: paletteTokens.surface,
          }}
        >
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2.5}
            sx={{ alignItems: { xs: 'flex-start', sm: 'center' } }}
          >
            <Box
              component={RouterLink}
              to={`/animais/${pedido.animal?.id}`}
              sx={{ flexShrink: 0, display: 'block' }}
            >
              <Box
                component="img"
                src={pedido.animal?.foto}
                alt={pedido.animal?.nome}
                sx={{
                  width: { xs: 88, sm: 104 },
                  height: { xs: 88, sm: 104 },
                  borderRadius: 3.5,
                  objectFit: 'cover',
                  display: 'block',
                  backgroundColor: paletteTokens.surfaceWarm,
                }}
              />
            </Box>

            <Box sx={{ flex: 1 }}>
              <Stack
                direction="row"
                spacing={1.5}
                useFlexGap
                sx={{ mb: 0.75, alignItems: 'center', flexWrap: 'wrap' }}
              >
                <Typography
                  variant="h3"
                  component="h1"
                  sx={{ fontSize: { xs: '1.55rem', sm: '1.9rem' } }}
                >
                  <Box
                    component={RouterLink}
                    to={`/animais/${pedido.animal?.id}`}
                    sx={{ textDecoration: 'none', color: 'inherit', '&:hover': { textDecoration: 'underline' } }}
                  >
                    {pedido.animal?.nome}
                  </Box>
                </Typography>
                <PedidoStatusBadge status={pedido.status} size="medium" />
              </Stack>
              <Typography variant="body2" color="text.secondary">
                {labelEspecie(pedido.animal?.especie)} · {pedido.animal?.idade} ·{' '}
                {labelSexo(pedido.animal?.sexo)} · Porte {labelPorte(pedido.animal?.porte).toLowerCase()}
              </Typography>
            </Box>
          </Stack>

          {actionError && (
            <Alert severity="error" sx={{ mt: 2.5 }}>
              {actionError}
            </Alert>
          )}

          {pedido.resposta && (
            <Alert
              severity={pedido.status === 'aprovado' ? 'success' : 'info'}
              sx={{ mt: 2.5 }}
            >
              <Typography variant="subtitle2" sx={{ mb: 0.25 }}>
                Resposta do abrigo
              </Typography>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>
                {pedido.resposta}
              </Typography>
            </Alert>
          )}

          {(podeCancelar || podeContarHistoria || pedido.tem_historia) && (
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 3 }}>
              {podeContarHistoria && (
                <Button
                  component={RouterLink}
                  to={`/pedidos/${pedido.id}/historia`}
                  variant="contained"
                  color="secondary"
                  size="large"
                  startIcon={<BookHeart size={18} />}
                >
                  Contar nossa história
                </Button>
              )}

              {pedido.tem_historia && (
                <Button
                  component={RouterLink}
                  to="/historias"
                  variant="outlined"
                  color="secondary"
                  startIcon={<CheckCircle2 size={17} />}
                >
                  História publicada — ver página
                </Button>
              )}

              {podeCancelar && (
                <Button
                  variant="outlined"
                  color="error"
                  startIcon={<XCircle size={17} />}
                  onClick={() => setConfirmOpen(true)}
                >
                  Cancelar pedido
                </Button>
              )}
            </Stack>
          )}
        </Box>

        <Grid container spacing={3}>
          {/* Linha do tempo */}
          <Grid size={{ xs: 12, md: 5 }}>
            <Box
              sx={{
                p: { xs: 2.5, sm: 3 },
                borderRadius: 4.5,
                border: `1px solid ${paletteTokens.border}`,
                backgroundColor: paletteTokens.surface,
                height: '100%',
              }}
            >
              <Typography variant="h5" component="h2" sx={{ mb: 2.5 }}>
                Andamento
              </Typography>
              <PedidoTimeline pedido={pedido} />
            </Box>
          </Grid>

          {/* Respostas enviadas */}
          <Grid size={{ xs: 12, md: 7 }}>
            <Box
              sx={{
                p: { xs: 2.5, sm: 3 },
                borderRadius: 4.5,
                border: `1px solid ${paletteTokens.border}`,
                backgroundColor: paletteTokens.surface,
                height: '100%',
              }}
            >
              <Typography variant="h5" component="h2" sx={{ mb: 2 }}>
                Suas respostas
              </Typography>

              <Stack spacing={1.75} divider={<Divider />}>
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Telefone
                  </Typography>
                  <Typography variant="body1">{pedido.telefone}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Tipo de moradia
                  </Typography>
                  <Typography variant="body1">{labelTipoMoradia(pedido.tipo_moradia)}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Outros animais na casa
                  </Typography>
                  <Typography variant="body1">{pedido.outros_animais ? 'Sim' : 'Não'}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Todos na residência concordam
                  </Typography>
                  <Typography variant="body1">{pedido.todos_concordam ? 'Sim' : 'Não'}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Motivação
                  </Typography>
                  <Typography variant="body1" sx={{ whiteSpace: 'pre-line', mt: 0.25 }}>
                    {pedido.motivacao}
                  </Typography>
                </Box>
              </Stack>
            </Box>
          </Grid>
        </Grid>
      </Stack>

      <Dialog open={confirmOpen} onClose={() => !canceling && setConfirmOpen(false)}>
        <DialogTitle>Cancelar pedido de adoção?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Tem certeza de que deseja cancelar o pedido para adotar{' '}
            <strong>{pedido.animal?.nome}</strong>? Essa ação não pode ser desfeita.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setConfirmOpen(false)} disabled={canceling}>
            Manter pedido
          </Button>
          <Button color="error" variant="contained" onClick={confirmarCancelamento} disabled={canceling}>
            {canceling ? 'Cancelando...' : 'Confirmar cancelamento'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
