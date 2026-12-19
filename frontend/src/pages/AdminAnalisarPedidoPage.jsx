import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Divider from '@mui/material/Divider';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import {
  ArrowLeft,
  CheckCircle2,
  Mail,
  Phone,
  PlayCircle,
  User,
  Users,
  XCircle,
} from 'lucide-react';
import { ErrorState, LoadingState } from '../components/FeedbackStates';
import { PedidoTimeline } from '../components/PedidoTimeline';
import { AnimalStatusBadge, PedidoStatusBadge } from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { paletteTokens } from '../theme';
import { labelEspecie, labelPorte, labelSexo, labelTipoMoradia } from '../utils/format';

export function AdminAnalisarPedidoPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [pedido, setPedido] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState('');

  const [modoDecisao, setModoDecisao] = useState(null); // 'aprovar' | 'recusar' | null
  const [resposta, setResposta] = useState('');
  const [respostaError, setRespostaError] = useState('');
  const [actionError, setActionError] = useState('');
  const [submitting, setSubmitting] = useState(false);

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

  const iniciarAnalise = async () => {
    setSubmitting(true);
    setActionError('');
    try {
      const atualizado = await api.analisarPedido(id);
      setPedido(atualizado);
      showToast('Análise iniciada. O animal agora aparece como Em processo.');
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const confirmarDecisao = async (e) => {
    e.preventDefault();
    setActionError('');
    setRespostaError('');

    if (modoDecisao === 'recusar' && !resposta.trim()) {
      setRespostaError('Informe o motivo da recusa antes de confirmar.');
      return;
    }

    setSubmitting(true);
    try {
      let atualizado;
      if (modoDecisao === 'aprovar') {
        atualizado = await api.aprovarPedido(id, resposta.trim());
        showToast('Pedido aprovado! O animal foi marcado como adotado.');
      } else {
        atualizado = await api.recusarPedido(id, resposta.trim());
        showToast('Pedido recusado.', 'info');
      }
      setPedido(atualizado);
      setModoDecisao(null);
      setResposta('');
    } catch (err) {
      if (err.fieldErrors?.resposta) {
        setRespostaError(err.fieldErrors.resposta);
      } else {
        setActionError(err.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Container maxWidth="lg">
        <LoadingState message="Carregando pedido para análise..." />
      </Container>
    );
  }

  if (notFound) {
    return (
      <Container maxWidth="sm">
        <ErrorState
          title="Não encontrado"
          message="Este pedido não foi encontrado."
          actionLabel="Voltar aos pedidos"
          onRetry={() => navigate('/admin/pedidos')}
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

  const outrosAtivos = pedido.outros_pedidos_ativos ?? 0;

  return (
    <Container maxWidth="lg">
      <Button
        component={RouterLink}
        to="/admin/pedidos"
        variant="text"
        color="inherit"
        startIcon={<ArrowLeft size={16} />}
        sx={{ mb: 2, px: 1 }}
      >
        Voltar aos pedidos
      </Button>

      <Grid container spacing={3.5} sx={{ alignItems: 'flex-start' }}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Stack spacing={3}>
            {/* Cabeçalho e dados do adotante */}
            <Box
              sx={{
                p: { xs: 2.5, sm: 3.5 },
                borderRadius: 5,
                border: `1px solid ${paletteTokens.border}`,
                backgroundColor: paletteTokens.surface,
              }}
            >
              <Stack
                direction="row"
                spacing={2}
                useFlexGap
                sx={{
                  mb: 2.5,
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                }}
              >
                <Typography variant="h2" component="h1" sx={{ fontSize: { xs: '1.65rem', sm: '2rem' } }}>
                  Pedido #{pedido.id}
                </Typography>
                <PedidoStatusBadge status={pedido.status} size="medium" />
              </Stack>

              <Typography variant="h6" sx={{ mb: 1.5 }}>
                Dados do adotante
              </Typography>
              <Stack spacing={1} sx={{ mb: 3 }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <User size={16} color={paletteTokens.inkMuted} />
                  <Typography variant="body1">{pedido.adotante?.nome}</Typography>
                </Stack>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Mail size={16} color={paletteTokens.inkMuted} />
                  <Typography variant="body2" color="text.secondary">
                    {pedido.adotante?.email}
                  </Typography>
                </Stack>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Phone size={16} color={paletteTokens.inkMuted} />
                  <Typography variant="body2" color="text.secondary">
                    {pedido.telefone}
                  </Typography>
                </Stack>
              </Stack>

              <Divider sx={{ my: 2.5 }} />

              <Typography variant="h6" sx={{ mb: 1.5 }}>
                Respostas do formulário
              </Typography>
              <Stack spacing={1.75}>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <Typography variant="caption" color="text.secondary">
                      Tipo de moradia
                    </Typography>
                    <Typography variant="body1">{labelTipoMoradia(pedido.tipo_moradia)}</Typography>
                  </Grid>
                  <Grid size={{ xs: 6, sm: 4 }}>
                    <Typography variant="caption" color="text.secondary">
                      Outros animais
                    </Typography>
                    <Typography variant="body1">{pedido.outros_animais ? 'Sim' : 'Não'}</Typography>
                  </Grid>
                  <Grid size={{ xs: 6, sm: 4 }}>
                    <Typography variant="caption" color="text.secondary">
                      Todos concordam
                    </Typography>
                    <Typography variant="body1">{pedido.todos_concordam ? 'Sim' : 'Não'}</Typography>
                  </Grid>
                </Grid>

                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Motivação
                  </Typography>
                  <Typography variant="body1" sx={{ whiteSpace: 'pre-line', mt: 0.5, maxWidth: '68ch' }}>
                    {pedido.motivacao}
                  </Typography>
                </Box>
              </Stack>

              {pedido.resposta && (
                <Alert severity={pedido.status === 'aprovado' ? 'success' : 'info'} sx={{ mt: 3 }}>
                  <Typography variant="subtitle2">Resposta registrada pelo abrigo</Typography>
                  <Typography variant="body2" sx={{ whiteSpace: 'pre-line', mt: 0.25 }}>
                    {pedido.resposta}
                  </Typography>
                </Alert>
              )}
            </Box>

            {/* Painel de decisões do administrador */}
            {(pedido.status === 'enviado' || pedido.status === 'em_analise') && (
              <Box
                sx={{
                  p: { xs: 2.5, sm: 3.5 },
                  borderRadius: 5,
                  border: `1px solid ${paletteTokens.border}`,
                  backgroundColor: paletteTokens.surface,
                }}
              >
                <Typography variant="h5" component="h2" sx={{ mb: 2 }}>
                  Decisão do abrigo
                </Typography>

                {actionError && (
                  <Alert severity="error" sx={{ mb: 2 }}>
                    {actionError}
                  </Alert>
                )}

                {!modoDecisao ? (
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                    {pedido.status === 'enviado' && (
                      <Button
                        variant="contained"
                        color="primary"
                        size="large"
                        startIcon={<PlayCircle size={18} />}
                        onClick={iniciarAnalise}
                        disabled={submitting}
                      >
                        {submitting ? 'Iniciando análise...' : 'Iniciar análise'}
                      </Button>
                    )}

                    {pedido.status === 'em_analise' && (
                      <Button
                        variant="contained"
                        color="secondary"
                        size="large"
                        startIcon={<CheckCircle2 size={18} />}
                        onClick={() => {
                          setModoDecisao('aprovar');
                          setResposta('');
                          setRespostaError('');
                          setActionError('');
                        }}
                        disabled={submitting}
                      >
                        Aprovar
                      </Button>
                    )}

                    <Button
                      variant="outlined"
                      color="error"
                      size="large"
                      startIcon={<XCircle size={18} />}
                      onClick={() => {
                        setModoDecisao('recusar');
                        setResposta('');
                        setRespostaError('');
                        setActionError('');
                      }}
                      disabled={submitting}
                    >
                      Recusar
                    </Button>
                  </Stack>
                ) : (
                  <Box component="form" onSubmit={confirmarDecisao} noValidate>
                    <Stack spacing={2}>
                      {modoDecisao === 'aprovar' && (
                        <Alert severity="warning">
                          {outrosAtivos > 0
                            ? `Ao aprovar este pedido, ${pedido.animal?.nome} será marcado como adotado e ${
                                outrosAtivos === 1
                                  ? 'o outro pedido ativo será recusado'
                                  : `os outros ${outrosAtivos} pedidos ativos serão recusados`
                              } automaticamente com a mensagem "O animal foi adotado por outra família".`
                            : `Ao aprovar este pedido, ${pedido.animal?.nome} será marcado como adotado e eventuais outros pedidos ativos serão recusados automaticamente.`}
                        </Alert>
                      )}

                      <TextField
                        label={
                          modoDecisao === 'aprovar'
                            ? 'Mensagem de aprovação para o adotante (opcional)'
                            : 'Motivo da recusa (obrigatório)'
                        }
                        placeholder={
                          modoDecisao === 'aprovar'
                            ? 'Ex.: Parabéns! Aguardamos você no abrigo para assinar o termo e buscar seu novo amigo.'
                            : 'Explique ao adotante o motivo da decisão...'
                        }
                        value={resposta}
                        onChange={(e) => {
                          setResposta(e.target.value);
                          setRespostaError('');
                          setActionError('');
                        }}
                        error={Boolean(respostaError)}
                        helperText={respostaError}
                        required={modoDecisao === 'recusar'}
                        multiline
                        minRows={3}
                        fullWidth
                      />

                      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                        <Button
                          type="submit"
                          variant="contained"
                          color={modoDecisao === 'aprovar' ? 'secondary' : 'error'}
                          disabled={submitting}
                        >
                          {submitting
                            ? 'Salvando decisão...'
                            : modoDecisao === 'aprovar'
                              ? 'Confirmar aprovação'
                              : 'Confirmar recusa'}
                        </Button>
                        <Button
                          variant="text"
                          color="inherit"
                          disabled={submitting}
                          onClick={() => {
                            setModoDecisao(null);
                            setResposta('');
                            setRespostaError('');
                            setActionError('');
                          }}
                        >
                          Cancelar
                        </Button>
                      </Stack>
                    </Stack>
                  </Box>
                )}
              </Box>
            )}
          </Stack>
        </Grid>

        {/* Coluna lateral: Animal + outros pedidos ativos + linha do tempo */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Stack spacing={3}>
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
                src={pedido.animal?.foto}
                alt={pedido.animal?.nome}
                sx={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', display: 'block' }}
              />
              <Box sx={{ p: 2.5 }}>
                <Stack
                  direction="row"
                  spacing={1}
                  sx={{ mb: 0.75, alignItems: 'center', justifyContent: 'space-between' }}
                >
                  <Typography
                    variant="h5"
                    component={RouterLink}
                    to={`/animais/${pedido.animal?.id}`}
                    sx={{ textDecoration: 'none', color: 'inherit' }}
                  >
                    {pedido.animal?.nome}
                  </Typography>
                  <AnimalStatusBadge status={pedido.animal?.status} />
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  {labelEspecie(pedido.animal?.especie)} · {pedido.animal?.idade} ·{' '}
                  {labelSexo(pedido.animal?.sexo)} · Porte {labelPorte(pedido.animal?.porte).toLowerCase()}
                </Typography>

                <Box
                  sx={{
                    p: 1.5,
                    borderRadius: 3,
                    backgroundColor: paletteTokens.surfaceWarm,
                    border: `1px solid ${paletteTokens.border}`,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.25,
                  }}
                >
                  <Users size={18} color={paletteTokens.terracottaDark} />
                  <Typography variant="body2" className="tabular-nums">
                    {outrosAtivos === 0
                      ? 'Nenhum outro pedido ativo para este animal'
                      : outrosAtivos === 1
                        ? '1 outro pedido ativo para este animal'
                        : `${outrosAtivos} outros pedidos ativos para este animal`}
                  </Typography>
                </Box>
              </Box>
            </Box>

            <Box
              sx={{
                p: 2.5,
                borderRadius: 4.5,
                border: `1px solid ${paletteTokens.border}`,
                backgroundColor: paletteTokens.surface,
              }}
            >
              <Typography variant="h6" sx={{ mb: 2 }}>
                Linha do tempo
              </Typography>
              <PedidoTimeline pedido={pedido} />
            </Box>
          </Stack>
        </Grid>
      </Grid>
    </Container>
  );
}
