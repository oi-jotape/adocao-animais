import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { ChevronRight, ClipboardList } from 'lucide-react';
import { EmptyState, ErrorState, ListSkeleton } from '../components/FeedbackStates';
import { PedidoStatusBadge } from '../components/StatusBadge';
import { api } from '../services/api';
import { paletteTokens } from '../theme';
import { formatarData } from '../utils/format';

export function MeusPedidosPage() {
  const [pedidos, setPedidos] = useState([]);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const carregar = useCallback(async (pagina = 1, append = false) => {
    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }
    setError('');
    try {
      const resp = await api.listarPedidos({ ordering: '-criado_em', page: pagina });
      const itens = resp?.results || [];
      setPedidos((prev) => (append ? [...prev, ...itens] : itens));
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

  return (
    <Container maxWidth="md">
      <Stack spacing={3.5}>
        <Box>
          <Typography variant="h2" component="h1" sx={{ fontSize: { xs: '1.9rem', sm: '2.35rem' }, mb: 0.75 }}>
            Meus pedidos
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Acompanhe o andamento de todas as suas solicitações de adoção.
          </Typography>
        </Box>

        {loading ? (
          <ListSkeleton rows={4} />
        ) : error ? (
          <ErrorState message={error} onRetry={() => carregar(1, false)} />
        ) : pedidos.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="Você ainda não fez pedidos"
            description="Explore os animais disponíveis no abrigo e envie sua primeira candidatura de adoção."
            action={
              <Button component={RouterLink} to="/animais" variant="contained">
                Conhecer animais
              </Button>
            }
          />
        ) : (
          <>
            <Stack spacing={1.75}>
              {pedidos.map((pedido) => (
                <Box
                  key={pedido.id}
                  component={RouterLink}
                  to={`/pedidos/${pedido.id}`}
                  sx={{
                    p: { xs: 1.75, sm: 2.25 },
                    borderRadius: 4,
                    border: `1px solid ${paletteTokens.border}`,
                    backgroundColor: paletteTokens.surface,
                    textDecoration: 'none',
                    color: 'inherit',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 2,
                    transition: 'border-color 180ms ease, box-shadow 180ms ease, transform 180ms ease',
                    '&:hover': {
                      borderColor: paletteTokens.borderStrong,
                      boxShadow: '0 8px 22px rgba(35, 28, 23, 0.06)',
                      transform: 'translateY(-1px)',
                    },
                  }}
                >
                  <Box
                    component="img"
                    src={pedido.animal?.foto}
                    alt={pedido.animal?.nome}
                    sx={{
                      width: { xs: 64, sm: 76 },
                      height: { xs: 64, sm: 76 },
                      borderRadius: 3,
                      objectFit: 'cover',
                      flexShrink: 0,
                      backgroundColor: paletteTokens.surfaceWarm,
                    }}
                  />

                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography
                      variant="h5"
                      component="h2"
                      sx={{
                        fontSize: '1.2rem',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {pedido.animal?.nome}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" className="tabular-nums">
                      Enviado em {formatarData(pedido.criado_em)}
                    </Typography>
                  </Box>

                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <PedidoStatusBadge status={pedido.status} />
                    <ChevronRight size={18} color={paletteTokens.inkMuted} />
                  </Stack>
                </Box>
              ))}
            </Stack>

            {hasNext && (
              <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                <Button
                  variant="outlined"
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
    </Container>
  );
}
