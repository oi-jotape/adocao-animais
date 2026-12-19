import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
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
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { AnimalCard } from '../components/AnimalCard';
import { AnimalGridSkeleton, EmptyState, ErrorState } from '../components/FeedbackStates';
import { api } from '../services/api';
import { paletteTokens } from '../theme';

export function AnimaisPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [especie, setEspecie] = useState(searchParams.get('especie') || '');
  const [sexo, setSexo] = useState(searchParams.get('sexo') || '');
  const [porte, setPorte] = useState(searchParams.get('porte') || '');
  const [castrado, setCastrado] = useState(searchParams.get('castrado') || '');
  const [buscaInput, setBuscaInput] = useState(searchParams.get('search') || '');
  const [buscaAplicada, setBuscaAplicada] = useState(searchParams.get('search') || '');

  const [animais, setAnimais] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  // Debounce suave para busca por nome ou temperamento
  useEffect(() => {
    const timer = setTimeout(() => {
      setBuscaAplicada(buscaInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [buscaInput]);

  // Mantém filtros refletidos na URL
  useEffect(() => {
    const next = new URLSearchParams();
    if (especie) next.set('especie', especie);
    if (sexo) next.set('sexo', sexo);
    if (porte) next.set('porte', porte);
    if (castrado) next.set('castrado', castrado);
    if (buscaAplicada) next.set('search', buscaAplicada);
    setSearchParams(next, { replace: true });
  }, [especie, sexo, porte, castrado, buscaAplicada, setSearchParams]);

  const buscarAnimais = useCallback(
    async (pagina = 1, append = false) => {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setError('');

      try {
        const resp = await api.listarAnimais({
          especie,
          sexo,
          porte,
          castrado,
          search: buscaAplicada,
          page: pagina,
        });
        const resultados = resp?.results || [];
        setAnimais((prev) => (append ? [...prev, ...resultados] : resultados));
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
    [especie, sexo, porte, castrado, buscaAplicada],
  );

  useEffect(() => {
    buscarAnimais(1, false);
  }, [buscarAnimais]);

  const temFiltroAtivo = Boolean(especie || sexo || porte || castrado || buscaInput.trim());

  const limparFiltros = () => {
    setEspecie('');
    setSexo('');
    setPorte('');
    setCastrado('');
    setBuscaInput('');
    setBuscaAplicada('');
  };

  return (
    <Container maxWidth="lg">
      <Stack spacing={3.5}>
        <Box>
          <Typography variant="h2" component="h1" sx={{ fontSize: { xs: '1.9rem', sm: '2.4rem' }, mb: 0.75 }}>
            Animais para adoção
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Filtre por espécie, porte, sexo ou busque pelo nome e temperamento para encontrar seu novo companheiro.
          </Typography>
        </Box>

        {/* Painel de busca e filtros */}
        <Box
          sx={{
            p: { xs: 2, sm: 2.5 },
            borderRadius: 4,
            border: `1px solid ${paletteTokens.border}`,
            backgroundColor: paletteTokens.surface,
          }}
        >
          <Grid container spacing={2} sx={{ alignItems: 'center' }}>
            <Grid size={{ xs: 12, md: 4 }}>
              <TextField
                fullWidth
                size="small"
                label="Buscar por nome ou temperamento"
                placeholder="Ex.: Paçoca, brincalhão, crianças..."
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

            <Grid size={{ xs: 6, sm: 3, md: 2 }}>
              <FormControl fullWidth size="small">
                <InputLabel id="filtro-especie-label">Espécie</InputLabel>
                <Select
                  labelId="filtro-especie-label"
                  label="Espécie"
                  value={especie}
                  onChange={(e) => setEspecie(e.target.value)}
                >
                  <MenuItem value="">Todas</MenuItem>
                  <MenuItem value="cachorro">Cachorro</MenuItem>
                  <MenuItem value="gato">Gato</MenuItem>
                  <MenuItem value="outro">Outro</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid size={{ xs: 6, sm: 3, md: 2 }}>
              <FormControl fullWidth size="small">
                <InputLabel id="filtro-sexo-label">Sexo</InputLabel>
                <Select
                  labelId="filtro-sexo-label"
                  label="Sexo"
                  value={sexo}
                  onChange={(e) => setSexo(e.target.value)}
                >
                  <MenuItem value="">Todos</MenuItem>
                  <MenuItem value="macho">Macho</MenuItem>
                  <MenuItem value="femea">Fêmea</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid size={{ xs: 6, sm: 3, md: 2 }}>
              <FormControl fullWidth size="small">
                <InputLabel id="filtro-porte-label">Porte</InputLabel>
                <Select
                  labelId="filtro-porte-label"
                  label="Porte"
                  value={porte}
                  onChange={(e) => setPorte(e.target.value)}
                >
                  <MenuItem value="">Todos</MenuItem>
                  <MenuItem value="pequeno">Pequeno</MenuItem>
                  <MenuItem value="medio">Médio</MenuItem>
                  <MenuItem value="grande">Grande</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid size={{ xs: 6, sm: 3, md: 2 }}>
              <FormControl fullWidth size="small">
                <InputLabel id="filtro-castrado-label">Castração</InputLabel>
                <Select
                  labelId="filtro-castrado-label"
                  label="Castração"
                  value={castrado}
                  onChange={(e) => setCastrado(e.target.value)}
                >
                  <MenuItem value="">Todos</MenuItem>
                  <MenuItem value="true">Castrado</MenuItem>
                  <MenuItem value="false">Não castrado</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>

          <Stack
            direction="row"
            sx={{
              mt: 1.75,
              pt: 1.5,
              borderTop: `1px solid ${paletteTokens.border}`,
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <Typography variant="body2" color="text.secondary" className="tabular-nums">
              {loading
                ? 'Buscando animais...'
                : total === 1
                  ? '1 animal encontrado'
                  : `${total} animais encontrados`}
            </Typography>
            {temFiltroAtivo && (
              <Button
                size="small"
                variant="text"
                color="primary"
                startIcon={<RotateCcw size={14} />}
                onClick={limparFiltros}
              >
                Limpar filtros
              </Button>
            )}
          </Stack>
        </Box>

        {/* Resultados */}
        {loading ? (
          <AnimalGridSkeleton count={6} />
        ) : error ? (
          <ErrorState message={error} onRetry={() => buscarAnimais(1, false)} />
        ) : animais.length === 0 ? (
          <EmptyState
            icon={SlidersHorizontal}
            title="Nenhum animal com esses filtros"
            description="Tente remover um dos filtros ou usar outro termo na busca."
            action={
              temFiltroAtivo ? (
                <Button variant="outlined" onClick={limparFiltros}>
                  Limpar filtros
                </Button>
              ) : null
            }
          />
        ) : (
          <>
            <Grid container spacing={3}>
              {animais.map((animal) => (
                <Grid key={animal.id} size={{ xs: 12, sm: 6, md: 4 }}>
                  <AnimalCard animal={animal} />
                </Grid>
              ))}
            </Grid>

            {hasNext && (
              <Box sx={{ display: 'flex', justifyContent: 'center', pt: 1 }}>
                <Button
                  variant="outlined"
                  size="large"
                  disabled={loadingMore}
                  onClick={() => buscarAnimais(page + 1, true)}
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
