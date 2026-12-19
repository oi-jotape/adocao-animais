import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Grid';
import InputAdornment from '@mui/material/InputAdornment';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { ChevronRight, PawPrint, Pencil, Plus, Search } from 'lucide-react';
import { EmptyState, ErrorState, ListSkeleton } from '../components/FeedbackStates';
import { AnimalStatusBadge } from '../components/StatusBadge';
import { api } from '../services/api';
import { paletteTokens } from '../theme';
import { labelEspecie, labelPorte, labelSexo } from '../utils/format';

const STATUS_TABS = [
  { value: 'todos', label: 'Todos' },
  { value: 'disponivel', label: 'Disponíveis' },
  { value: 'em_processo', label: 'Em processo' },
  { value: 'adotado', label: 'Adotados' },
];

export function AdminAnimaisPage() {
  const navigate = useNavigate();

  const [statusFiltro, setStatusFiltro] = useState('todos');
  const [buscaInput, setBuscaInput] = useState('');
  const [buscaAplicada, setBuscaAplicada] = useState('');

  const [animais, setAnimais] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setBuscaAplicada(buscaInput.trim()), 300);
    return () => clearTimeout(timer);
  }, [buscaInput]);

  const carregarAnimais = useCallback(
    async (pagina = 1, append = false) => {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setError('');
      try {
        const resp = await api.listarAnimais({
          status: statusFiltro,
          search: buscaAplicada,
          page: pagina,
        });
        const itens = resp?.results || [];
        setAnimais((prev) => (append ? [...prev, ...itens] : itens));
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
    [statusFiltro, buscaAplicada],
  );

  useEffect(() => {
    carregarAnimais(1, false);
  }, [carregarAnimais]);

  const semFiltros = statusFiltro === 'todos' && !buscaAplicada;

  return (
    <Container maxWidth="lg">
      <Stack spacing={3}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{
            alignItems: { xs: 'flex-start', sm: 'center' },
            justifyContent: 'space-between',
          }}
        >
          <Box>
            <Typography
              variant="h2"
              component="h1"
              sx={{ fontSize: { xs: '1.9rem', sm: '2.35rem' }, mb: 0.5 }}
            >
              Animais do abrigo
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Cadastre novos animais, atualize fotos e acompanhe quem possui pedidos ativos.
            </Typography>
          </Box>

          <Button
            component={RouterLink}
            to="/admin/animais/novo"
            variant="contained"
            size="large"
            startIcon={<Plus size={18} />}
            sx={{ flexShrink: 0 }}
          >
            Novo animal
          </Button>
        </Stack>

        <Box
          sx={{
            borderRadius: 4,
            border: `1px solid ${paletteTokens.border}`,
            backgroundColor: paletteTokens.surface,
            overflow: 'hidden',
          }}
        >
          <Tabs
            value={statusFiltro}
            onChange={(_, novoValor) => setStatusFiltro(novoValor)}
            variant="scrollable"
            scrollButtons="auto"
            sx={{ px: 2, borderBottom: `1px solid ${paletteTokens.border}` }}
          >
            {STATUS_TABS.map((tab) => (
              <Tab key={tab.value} value={tab.value} label={tab.label} />
            ))}
          </Tabs>

          <Box sx={{ p: { xs: 2, sm: 2.5 } }}>
            <Grid container spacing={2} sx={{ alignItems: 'center' }}>
              <Grid size={{ xs: 12, sm: 7, md: 6 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Buscar por nome ou temperamento"
                  placeholder="Ex.: Paçoca, dócil..."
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

              <Grid size={{ xs: 12, sm: 5, md: 6 }}>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  className="tabular-nums"
                  sx={{ textAlign: { xs: 'left', sm: 'right' } }}
                >
                  {loading
                    ? 'Carregando...'
                    : total === 1
                      ? '1 animal encontrado'
                      : `${total} animais encontrados`}
                </Typography>
              </Grid>
            </Grid>
          </Box>
        </Box>

        {loading ? (
          <ListSkeleton rows={5} />
        ) : error ? (
          <ErrorState message={error} onRetry={() => carregarAnimais(1, false)} />
        ) : animais.length === 0 ? (
          <EmptyState
            icon={PawPrint}
            title={semFiltros ? 'Cadastre o primeiro animal' : 'Nenhum animal encontrado neste filtro'}
            description={
              semFiltros
                ? 'Adicione o primeiro animal do abrigo com foto e informações para começar a divulgar adoções.'
                : 'Altere o status selecionado ou limpe a busca para visualizar outros animais.'
            }
            action={
              semFiltros ? (
                <Button
                  component={RouterLink}
                  to="/admin/animais/novo"
                  variant="contained"
                  startIcon={<Plus size={17} />}
                >
                  Novo animal
                </Button>
              ) : (
                <Button
                  variant="outlined"
                  onClick={() => {
                    setStatusFiltro('todos');
                    setBuscaInput('');
                    setBuscaAplicada('');
                  }}
                >
                  Mostrar todos
                </Button>
              )
            }
          />
        ) : (
          <>
            {/* Tabela em telas médias/grandes */}
            <TableContainer
              sx={{
                display: { xs: 'none', md: 'block' },
                borderRadius: 4,
                border: `1px solid ${paletteTokens.border}`,
                backgroundColor: paletteTokens.surface,
                overflow: 'hidden',
              }}
            >
              <Table aria-label="Tabela de animais cadastrados">
                <TableHead>
                  <TableRow>
                    <TableCell>Animal</TableCell>
                    <TableCell>Espécie</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="center">Pedidos ativos</TableCell>
                    <TableCell align="right">Ação</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {animais.map((animal) => {
                    const ativos = animal.pedidos_ativos ?? 0;
                    return (
                      <TableRow
                        key={animal.id}
                        hover
                        onClick={() => navigate(`/admin/animais/${animal.id}/editar`)}
                        sx={{
                          cursor: 'pointer',
                          '&:last-child td': { borderBottom: 0 },
                          '&:hover': { backgroundColor: paletteTokens.surfaceWarm },
                        }}
                      >
                        <TableCell>
                          <Stack direction="row" spacing={1.75} sx={{ alignItems: 'center' }}>
                            <Box
                              component="img"
                              src={animal.foto}
                              alt={animal.nome}
                              sx={{
                                width: 52,
                                height: 52,
                                borderRadius: 2.5,
                                objectFit: 'cover',
                                flexShrink: 0,
                                backgroundColor: paletteTokens.surfaceWarm,
                              }}
                            />
                            <Box sx={{ minWidth: 0 }}>
                              <Typography variant="subtitle1" sx={{ lineHeight: 1.25 }}>
                                {animal.nome}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {animal.idade} · {labelSexo(animal.sexo)} · Porte{' '}
                                {labelPorte(animal.porte).toLowerCase()}
                              </Typography>
                            </Box>
                          </Stack>
                        </TableCell>

                        <TableCell>
                          <Typography variant="body2">{labelEspecie(animal.especie)}</Typography>
                        </TableCell>

                        <TableCell>
                          <AnimalStatusBadge status={animal.status} />
                        </TableCell>

                        <TableCell align="center">
                          <Chip
                            size="small"
                            className="tabular-nums"
                            label={ativos === 1 ? '1 ativo' : `${ativos} ativos`}
                            sx={{
                              backgroundColor:
                                ativos > 0 ? paletteTokens.terracottaSoft : paletteTokens.slateSoft,
                              color:
                                ativos > 0 ? paletteTokens.terracottaDark : paletteTokens.slate,
                              fontWeight: 600,
                            }}
                          />
                        </TableCell>

                        <TableCell align="right">
                          <Button
                            component={RouterLink}
                            to={`/admin/animais/${animal.id}/editar`}
                            size="small"
                            variant="text"
                            color="inherit"
                            startIcon={<Pencil size={14} />}
                            onClick={(e) => e.stopPropagation()}
                          >
                            Editar
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>

            {/* Lista em cartões responsivos para celular */}
            <Stack spacing={1.5} sx={{ display: { xs: 'flex', md: 'none' } }}>
              {animais.map((animal) => {
                const ativos = animal.pedidos_ativos ?? 0;
                return (
                  <Box
                    key={animal.id}
                    component={RouterLink}
                    to={`/admin/animais/${animal.id}/editar`}
                    sx={{
                      p: 1.75,
                      borderRadius: 4,
                      border: `1px solid ${paletteTokens.border}`,
                      backgroundColor: paletteTokens.surface,
                      textDecoration: 'none',
                      color: 'inherit',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1.75,
                    }}
                  >
                    <Box
                      component="img"
                      src={animal.foto}
                      alt={animal.nome}
                      sx={{
                        width: 60,
                        height: 60,
                        borderRadius: 3,
                        objectFit: 'cover',
                        flexShrink: 0,
                        backgroundColor: paletteTokens.surfaceWarm,
                      }}
                    />

                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Stack
                        direction="row"
                        spacing={1}
                        useFlexGap
                        sx={{ mb: 0.5, alignItems: 'center', flexWrap: 'wrap' }}
                      >
                        <Typography variant="h6" sx={{ fontSize: '1.05rem' }}>
                          {animal.nome}
                        </Typography>
                        <AnimalStatusBadge status={animal.status} />
                      </Stack>
                      <Typography variant="body2" color="text.secondary">
                        {labelEspecie(animal.especie)} ·{' '}
                        <span className="tabular-nums">
                          {ativos === 1 ? '1 pedido ativo' : `${ativos} pedidos ativos`}
                        </span>
                      </Typography>
                    </Box>

                    <ChevronRight size={18} color={paletteTokens.inkMuted} />
                  </Box>
                );
              })}
            </Stack>

            {hasNext && (
              <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                <Button
                  variant="outlined"
                  disabled={loadingMore}
                  onClick={() => carregarAnimais(page + 1, true)}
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
