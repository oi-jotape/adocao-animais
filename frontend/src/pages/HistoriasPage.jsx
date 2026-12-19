import { useCallback, useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Heart, Trash2 } from 'lucide-react';
import { AnimalGridSkeleton, EmptyState, ErrorState } from '../components/FeedbackStates';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { paletteTokens } from '../theme';
import { formatarData } from '../utils/format';

export function HistoriasPage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();

  const [historias, setHistorias] = useState([]);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const [historiaRemover, setHistoriaRemover] = useState(null);
  const [removendo, setRemovendo] = useState(false);

  const carregar = useCallback(async (pagina = 1, append = false) => {
    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }
    setError('');
    try {
      const resp = await api.listarHistorias({ page: pagina });
      const itens = resp?.results || [];
      setHistorias((prev) => (append ? [...prev, ...itens] : itens));
      setPage(pagina);
      setHasNext(Boolean(resp?.next));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    carregar(1, false);
  }, [carregar]);

  const confirmarRemocao = async () => {
    if (!historiaRemover) return;
    setRemovendo(true);
    try {
      await api.removerHistoria(historiaRemover.id);
      setHistorias((prev) => prev.filter((item) => item.id !== historiaRemover.id));
      showToast('História removida.');
      setHistoriaRemover(null);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setRemovendo(false);
    }
  };

  return (
    <Container maxWidth="lg">
      <Stack spacing={4}>
        <Box>
          <Typography variant="h2" component="h1" sx={{ fontSize: { xs: '1.9rem', sm: '2.4rem' }, mb: 0.75 }}>
            Histórias de adoção
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ maxWidth: '62ch' }}>
            Finais felizes compartilhados por quem abriu as portas de casa e do coração para um animal do abrigo.
          </Typography>
        </Box>

        {loading ? (
          <AnimalGridSkeleton count={3} />
        ) : error ? (
          <ErrorState message={error} onRetry={() => carregar(1, false)} />
        ) : historias.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="As primeiras histórias aparecerão aqui"
            description="Assim que um adotante compartilhar como está sendo a vida com seu novo companheiro, ela será exibida nesta página."
          />
        ) : (
          <>
            <Grid container spacing={3.5}>
              {historias.map((historia) => (
                <Grid key={historia.id} size={{ xs: 12, md: 6 }}>
                  <Box
                    component="article"
                    sx={{
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      borderRadius: 5,
                      overflow: 'hidden',
                      border: `1px solid ${paletteTokens.border}`,
                      backgroundColor: paletteTokens.surface,
                    }}
                  >
                    <Box
                      component="img"
                      src={historia.foto}
                      alt={`${historia.animal_nome} no novo lar`}
                      loading="lazy"
                      sx={{
                        width: '100%',
                        aspectRatio: '4 / 3',
                        objectFit: 'cover',
                        display: 'block',
                        backgroundColor: paletteTokens.surfaceWarm,
                      }}
                    />

                    <Box sx={{ p: { xs: 2.5, sm: 3.25 }, display: 'flex', flexDirection: 'column', flex: 1, gap: 1.5 }}>
                      <Stack
                        direction="row"
                        spacing={2}
                        sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}
                      >
                        <Box>
                          <Typography variant="h4" component="h2" sx={{ fontSize: '1.45rem' }}>
                            {historia.animal_nome}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            Adotado por <strong>{historia.adotante_primeiro_nome}</strong> ·{' '}
                            <span className="tabular-nums">{formatarData(historia.criada_em)}</span>
                          </Typography>
                        </Box>

                        {isAdmin && (
                          <Button
                            size="small"
                            color="error"
                            variant="text"
                            startIcon={<Trash2 size={15} />}
                            onClick={() => setHistoriaRemover(historia)}
                          >
                            Remover
                          </Button>
                        )}
                      </Stack>

                      <Typography variant="body1" sx={{ whiteSpace: 'pre-line', flex: 1 }}>
                        {historia.texto}
                      </Typography>
                    </Box>
                  </Box>
                </Grid>
              ))}
            </Grid>

            {hasNext && (
              <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                <Button
                  variant="outlined"
                  size="large"
                  disabled={loadingMore}
                  onClick={() => carregar(page + 1, true)}
                >
                  {loadingMore ? 'Carregando...' : 'Carregar mais'}
                </Button>
              </Box>
            )}
          </>
        )}
      </Stack>

      <Dialog open={Boolean(historiaRemover)} onClose={() => !removendo && setHistoriaRemover(null)}>
        <DialogTitle>Remover história de adoção?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            A história de <strong>{historiaRemover?.animal_nome}</strong> será removida permanentemente da página pública.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setHistoriaRemover(null)} disabled={removendo}>
            Cancelar
          </Button>
          <Button color="error" variant="contained" onClick={confirmarRemocao} disabled={removendo}>
            {removendo ? 'Removendo...' : 'Remover'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
