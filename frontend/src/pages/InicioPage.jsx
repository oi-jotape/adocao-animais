import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Divider from '@mui/material/Divider';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { ArrowRight, Heart } from 'lucide-react';
import { AdocoesChart } from '../components/AdocoesChart';
import { AnimalCard } from '../components/AnimalCard';
import { AnimalGridSkeleton, ErrorState, LoadingState } from '../components/FeedbackStates';
import { api } from '../services/api';
import { paletteTokens } from '../theme';
import { formatarData } from '../utils/format';

export function InicioPage() {
  const [estatisticas, setEstatisticas] = useState(null);
  const [animaisAntigos, setAnimaisAntigos] = useState([]);
  const [historiaRecente, setHistoriaRecente] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const carregar = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsResp, animaisResp, historiasResp] = await Promise.all([
        api.estatisticasAnimais(),
        api.listarAnimais({ ordering: 'chegada' }),
        api.listarHistorias(),
      ]);
      setEstatisticas(statsResp);
      setAnimaisAntigos((animaisResp?.results || []).slice(0, 4));
      setHistoriaRecente((historiasResp?.results || [])[0] || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  if (loading) {
    return (
      <Container maxWidth="lg">
        <LoadingState message="Carregando novidades do abrigo..." />
        <Box sx={{ mt: 2 }}>
          <AnimalGridSkeleton count={4} />
        </Box>
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="lg">
        <ErrorState message={error} onRetry={carregar} />
      </Container>
    );
  }

  return (
    <Container maxWidth="lg">
      <Stack spacing={{ xs: 6, md: 8 }}>
        {/* Apresentação do abrigo + números */}
        <Box
          className="hero-reveal"
          sx={{
            p: { xs: 3, sm: 5, md: 6 },
            borderRadius: 6,
            backgroundColor: paletteTokens.surfaceWarm,
            border: `1px solid ${paletteTokens.border}`,
          }}
        >
          <Grid container spacing={{ xs: 4, md: 5 }} sx={{ alignItems: 'center' }}>
            <Grid size={{ xs: 12, md: 7 }}>
              <Typography
                variant="h1"
                sx={{
                  fontSize: { xs: '2.25rem', sm: '3rem', md: '3.45rem' },
                  textWrap: 'balance',
                  mb: 2,
                }}
              >
                Todo animal resgatado merece um recomeço com afeto.
              </Typography>
              <Typography
                variant="body1"
                color="text.secondary"
                sx={{ fontSize: { xs: '1rem', md: '1.08rem' }, maxWidth: '58ch', mb: 3.5 }}
              >
                No Abrigo Patas, cuidamos de cães, gatos e pequenos companheiros até encontrarem
                uma família responsável. Conheça quem está esperando por você e acompanhe seu pedido
                de adoção em cada etapa.
              </Typography>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                <Button
                  component={RouterLink}
                  to="/animais"
                  variant="contained"
                  size="large"
                  endIcon={<ArrowRight size={18} />}
                >
                  Ver todos os animais
                </Button>
                <Button
                  component={RouterLink}
                  to="/historias"
                  variant="outlined"
                  size="large"
                  color="inherit"
                >
                  Ler histórias de adoção
                </Button>
              </Stack>
            </Grid>

            <Grid size={{ xs: 12, md: 5 }}>
              <Box
                sx={{
                  p: { xs: 2.5, sm: 3.5 },
                  borderRadius: 4.5,
                  backgroundColor: paletteTokens.surface,
                  border: `1px solid ${paletteTokens.border}`,
                }}
              >
                <Typography variant="h5" component="h2" sx={{ mb: 2.5 }}>
                  O abrigo hoje
                </Typography>

                <Stack divider={<Divider />} spacing={2}>
                  <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <Typography variant="body1" color="text.secondary">
                      Disponíveis para adoção
                    </Typography>
                    <Typography
                      variant="h3"
                      component="span"
                      className="tabular-nums"
                      sx={{ color: paletteTokens.forest, fontSize: '2rem' }}
                    >
                      {estatisticas?.disponiveis ?? 0}
                    </Typography>
                  </Stack>

                  <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <Typography variant="body1" color="text.secondary">
                      Em processo de adoção
                    </Typography>
                    <Typography
                      variant="h3"
                      component="span"
                      className="tabular-nums"
                      sx={{ color: paletteTokens.amber, fontSize: '2rem' }}
                    >
                      {estatisticas?.em_processo ?? 0}
                    </Typography>
                  </Stack>

                  <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <Typography variant="body1" color="text.secondary">
                      Já encontraram um lar
                    </Typography>
                    <Typography
                      variant="h3"
                      component="span"
                      className="tabular-nums"
                      sx={{ color: paletteTokens.terracotta, fontSize: '2rem' }}
                    >
                      {estatisticas?.adotados ?? 0}
                    </Typography>
                  </Stack>
                </Stack>
              </Box>
            </Grid>
          </Grid>
        </Box>

        {/* 4 animais que estão há mais tempo no abrigo */}
        {animaisAntigos.length > 0 && (
          <Box component="section">
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1.5}
              sx={{
                mb: 3,
                alignItems: { xs: 'flex-start', sm: 'flex-end' },
                justifyContent: 'space-between',
              }}
            >
              <Box>
                <Typography variant="h2" sx={{ fontSize: { xs: '1.7rem', sm: '2.1rem' } }}>
                  Esperando há mais tempo
                </Typography>
                <Typography variant="body1" color="text.secondary" sx={{ mt: 0.5 }}>
                  Estes companheiros estão no abrigo há mais tempo e sonham com uma casa para chamar de sua.
                </Typography>
              </Box>
              <Button
                component={RouterLink}
                to="/animais"
                variant="outlined"
                endIcon={<ArrowRight size={16} />}
                sx={{ flexShrink: 0 }}
              >
                Ver todos os animais
              </Button>
            </Stack>

            <Grid container spacing={3}>
              {animaisAntigos.map((animal) => (
                <Grid key={animal.id} size={{ xs: 12, sm: 6, md: 3 }}>
                  <AnimalCard animal={animal} showTempoAbrigo />
                </Grid>
              ))}
            </Grid>
          </Box>
        )}

        {/* Gráfico simples de adoções por mês */}
        {estatisticas?.adotados_por_mes && (
          <Box component="section">
            <AdocoesChart dados={estatisticas.adotados_por_mes} />
          </Box>
        )}

        {/* História mais recente */}
        {historiaRecente && (
          <Box component="section">
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1.5}
              sx={{
                mb: 3,
                alignItems: { xs: 'flex-start', sm: 'flex-end' },
                justifyContent: 'space-between',
              }}
            >
              <Typography variant="h2" sx={{ fontSize: { xs: '1.7rem', sm: '2.1rem' } }}>
                Final feliz mais recente
              </Typography>
              <Button
                component={RouterLink}
                to="/historias"
                variant="text"
                endIcon={<ArrowRight size={16} />}
              >
                Ver todas as histórias
              </Button>
            </Stack>

            <Box
              sx={{
                borderRadius: 5,
                overflow: 'hidden',
                border: `1px solid ${paletteTokens.border}`,
                backgroundColor: paletteTokens.surface,
              }}
            >
              <Grid container>
                <Grid size={{ xs: 12, md: 5 }}>
                  <Box
                    component="img"
                    src={historiaRecente.foto}
                    alt={`${historiaRecente.animal_nome} no novo lar`}
                    sx={{
                      width: '100%',
                      height: '100%',
                      minHeight: { xs: 240, md: 320 },
                      maxHeight: 380,
                      objectFit: 'cover',
                      display: 'block',
                    }}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 7 }}>
                  <Box
                    sx={{
                      p: { xs: 3, sm: 4.5 },
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'center',
                      gap: 2,
                    }}
                  >
                    <Stack direction="row" spacing={1} sx={{ color: paletteTokens.terracotta, alignItems: 'center' }}>
                      <Heart size={18} />
                      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                        {historiaRecente.animal_nome} · adotado por {historiaRecente.adotante_primeiro_nome}
                      </Typography>
                    </Stack>

                    <Typography
                      variant="body1"
                      sx={{
                        fontSize: { xs: '1.05rem', sm: '1.15rem' },
                        lineHeight: 1.7,
                        maxWidth: '62ch',
                      }}
                    >
                      “{historiaRecente.texto}”
                    </Typography>

                    <Typography variant="caption" color="text.secondary" className="tabular-nums">
                      Publicado em {formatarData(historiaRecente.criada_em)}
                    </Typography>
                  </Box>
                </Grid>
              </Grid>
            </Box>
          </Box>
        )}
      </Stack>
    </Container>
  );
}
