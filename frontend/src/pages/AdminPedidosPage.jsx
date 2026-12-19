import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import FormControl from '@mui/material/FormControl';
import Grid from '@mui/material/Grid';
import InputAdornment from '@mui/material/InputAdornment';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { ChevronRight, ClipboardCheck, Home, Search, User } from 'lucide-react';
import { EmptyState, ErrorState, ListSkeleton } from '../components/FeedbackStates';
import { PedidoStatusBadge } from '../components/StatusBadge';
import { api } from '../services/api';
import { paletteTokens } from '../theme';
import { formatarData, labelTipoMoradia } from '../utils/format';

const ABAS = [
  {
    value: 'enviado',
    label: 'Novos',
    vazioTitulo: 'Nenhum pedido novo aguardando análise',
    vazioDescricao: 'Quando novos adotantes enviarem candidaturas, elas aparecerão nesta aba.',
  },
  {
    value: 'em_analise',
    label: 'Em análise',
    vazioTitulo: 'Nenhum pedido em análise no momento',
    vazioDescricao: 'Abra um pedido na aba Novos e clique em Iniciar análise para acompanhá-lo aqui.',
  },
  {
    value: 'finalizados',
    label: 'Finalizados',
    vazioTitulo: 'Nenhum pedido finalizado ainda',
    vazioDescricao: 'Pedidos aprovados, recusados ou cancelados ficarão registrados neste histórico.',
  },
];

async function carregarTodosAnimaisParaFiltro() {
  const todos = [];
  let pagina = 1;
  while (pagina <= 10) {
    const resp = await api.listarAnimais({ status: 'todos', page: pagina });
    todos.push(...(resp?.results || []));
    if (!resp?.next) break;
    pagina += 1;
  }
  return todos;
}

export function AdminPedidosPage() {
  const [aba, setAba] = useState('enviado');
  const [animalFiltro, setAnimalFiltro] = useState('');
  const [buscaInput, setBuscaInput] = useState('');
  const [buscaAplicada, setBuscaAplicada] = useState('');

  const [animaisOpcoes, setAnimaisOpcoes] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    carregarTodosAnimaisParaFiltro()
      .then((lista) => setAnimaisOpcoes(lista))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setBuscaAplicada(buscaInput.trim()), 300);
    return () => clearTimeout(timer);
  }, [buscaInput]);

  const carregarPedidos = useCallback(
    async (pagina = 1, append = false) => {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setError('');
      try {
        const resp = await api.listarPedidos({
          status: aba,
          animal: animalFiltro,
          search: buscaAplicada,
          ordering: '-criado_em',
          page: pagina,
        });
        const itens = resp?.results || [];
        setPedidos((prev) => (append ? [...prev, ...itens] : itens));
        setTotal(resp?.count || 0);
        setPage(pagina);
        setHasNext(Boolean(resp?.next));
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [aba, animalFiltro, buscaAplicada],
  );

  useEffect(() => {
    carregarPedidos(1, false);
  }, [carregarPedidos]);

  const abaAtual = ABAS.find((item) => item.value === aba) || ABAS[0];

  return (
    <Container maxWidth="lg">
      <Stack spacing={3}>
        <Box>
          <Typography variant="h2" component="h1" sx={{ fontSize: { xs: '1.9rem', sm: '2.35rem' }, mb: 0.5 }}>
            Pedidos de adoção
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Organize as candidaturas recebidas, inicie análises e registre aprovações ou recusas.
          </Typography>
        </Box>

        <Box
          sx={{
            borderRadius: 4,
            border: `1px solid ${paletteTokens.border}`,
            backgroundColor: paletteTokens.surface,
            overflow: 'hidden',
          }}
        >
          <Tabs
            value={aba}
            onChange={(_, novoValor) => setAba(novoValor)}
            variant="scrollable"
            scrollButtons="auto"
            sx={{ px: 2, borderBottom: `1px solid ${paletteTokens.border}` }}
          >
            {ABAS.map((item) => (
              <Tab key={item.value} value={item.value} label={item.label} />
            ))}
          </Tabs>

          <Box sx={{ p: { xs: 2, sm: 2.5 } }}>
            <Grid container spacing={2} sx={{ alignItems: 'center' }}>
              <Grid size={{ xs: 12, sm: 6, md: 5 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Buscar por nome do adotante"
                  placeholder="Ex.: Maria, João..."
                  value={buscaInput}
                  onChange={(e) => setBuscaInput(e.target.value)}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <Search size={17} color={paletteTokens.inkMuted} />
                        </InputAdornment>
                      ),
                    },
                  }}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                <FormControl fullWidth size="small">
                  <InputLabel id="admin-filtro-animal-label">Filtrar por animal</InputLabel>
                  <Select
                    labelId="admin-filtro-animal-label"
                    label="Filtrar por animal"
                    value={animalFiltro}
                    onChange={(e) => setAnimalFiltro(e.target.value)}
                  >
                    <MenuItem value="">Todos os animais</MenuItem>
                    {animaisOpcoes.map((animal) => (
                      <MenuItem key={animal.id} value={String(animal.id)}>
                        {animal.nome}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid size={{ xs: 12, md: 3 }}>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  className="tabular-nums"
                  sx={{ textAlign: { xs: 'left', md: 'right' } }}
                >
                  {loading
                    ? 'Carregando...'
                    : total === 1
                      ? '1 pedido nesta aba'
                      : `${total} pedidos nesta aba`}
                </Typography>
              </Grid>
            </Grid>
          </Box>
        </Box>

        {loading ? (
          <ListSkeleton rows={4} />
        ) : error ? (
          <ErrorState message={error} onRetry={() => carregarPedidos(1, false)} />
        ) : pedidos.length === 0 ? (
          <EmptyState
            icon={ClipboardCheck}
            title={abaAtual.vazioTitulo}
            description={abaAtual.vazioDescricao}
          />
        ) : (
          <>
            <Stack spacing={1.5}>
              {pedidos.map((pedido) => (
                <Box
                  key={pedido.id}
                  component={RouterLink}
                  to={`/admin/pedidos/${pedido.id}`}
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
                    transition: 'border-color 180ms ease, box-shadow 180ms ease',
                    '&:hover': {
                      borderColor: paletteTokens.borderStrong,
                      boxShadow: '0 8px 20px rgba(35, 28, 23, 0.06)',
                    },
                  }}
                >
                  <Box
                    component="img"
                    src={pedido.animal?.foto}
                    alt={pedido.animal?.nome}
                    sx={{
                      width: { xs: 56, sm: 68 },
                      height: { xs: 56, sm: 68 },
                      borderRadius: 3,
                      objectFit: 'cover',
                      flexShrink: 0,
                      backgroundColor: paletteTokens.surfaceWarm,
                    }}
                  />

                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Stack
                      direction="row"
                      spacing={1.25}
                      useFlexGap
                      sx={{ mb: 0.5, alignItems: 'center', flexWrap: 'wrap' }}
                    >
                      <Typography variant="h5" component="h2" sx={{ fontSize: '1.15rem' }}>
                        {pedido.animal?.nome}
                      </Typography>
                      <PedidoStatusBadge status={pedido.status} />
                    </Stack>

                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      spacing={{ xs: 0.5, sm: 2.25 }}
                      sx={{ color: 'text.secondary' }}
                    >
                      <Stack direction="row" spacing={0.6} sx={{ alignItems: 'center' }}>
                        <User size={14} />
                        <Typography variant="body2">{pedido.adotante?.nome}</Typography>
                      </Stack>
                      <Stack direction="row" spacing={0.6} sx={{ alignItems: 'center' }}>
                        <Home size={14} />
                        <Typography variant="body2">{labelTipoMoradia(pedido.tipo_moradia)}</Typography>
                      </Stack>
                      <Typography variant="body2" className="tabular-nums">
                        {formatarData(pedido.criado_em)}
                      </Typography>
                    </Stack>
                  </Box>

                  <ChevronRight size={18} color={paletteTokens.inkMuted} />
                </Box>
              ))}
            </Stack>

            {hasNext && (
              <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                <Button
                  variant="outlined"
                  disabled={loadingMore}
                  onClick={() => carregarPedidos(page + 1, true)}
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
