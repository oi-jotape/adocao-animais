import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { paletteTokens } from '../theme';

export function AdocoesChart({ dados = [] }) {
  const maxValor = Math.max(1, ...dados.map((item) => item.total || 0));
  const totalPeriodo = dados.reduce((acc, item) => acc + (item.total || 0), 0);

  return (
    <Box
      role="region"
      aria-label="Gráfico de adoções por mês nos últimos 6 meses"
      sx={{
        p: { xs: 2.5, sm: 3.5 },
        borderRadius: 4.5,
        border: `1px solid ${paletteTokens.border}`,
        backgroundColor: paletteTokens.surface,
      }}
    >
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1}
        sx={{
          mb: 3,
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', sm: 'baseline' },
        }}
      >
        <Typography variant="h4" component="h2" sx={{ fontSize: { xs: '1.35rem', sm: '1.5rem' } }}>
          Adoções nos últimos 6 meses
        </Typography>
        <Typography variant="body2" color="text.secondary" className="tabular-nums">
          {totalPeriodo === 1
            ? '1 adoção registrada no período'
            : `${totalPeriodo} adoções registradas no período`}
        </Typography>
      </Stack>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: `repeat(${Math.max(dados.length, 1)}, minmax(0, 1fr))`,
          gap: { xs: 1.25, sm: 2.5 },
          alignItems: 'end',
          height: 196,
          pt: 3,
          px: { xs: 0, sm: 1 },
          borderBottom: `1px solid ${paletteTokens.border}`,
        }}
      >
        {dados.map((item, idx) => {
          const alturaPct = item.total > 0 ? Math.max((item.total / maxValor) * 100, 14) : 6;
          const mesCurto = (item.label || item.mes || '').split('/')[0];
          const anoCurto = (item.label || '').split('/')[1] || '';
          const ultimo = idx === dados.length - 1;

          return (
            <Box
              key={item.mes || idx}
              sx={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                alignItems: 'center',
                gap: 0.75,
              }}
            >
              <Typography
                variant="caption"
                className="tabular-nums"
                sx={{
                  fontWeight: 700,
                  color: item.total > 0 ? paletteTokens.ink : paletteTokens.inkMuted,
                }}
              >
                {item.total}
              </Typography>
              <Box
                title={`${item.label}: ${item.total} ${item.total === 1 ? 'adoção' : 'adoções'}`}
                sx={{
                  width: '100%',
                  maxWidth: 52,
                  height: `${alturaPct}%`,
                  borderRadius: '10px 10px 4px 4px',
                  backgroundColor:
                    item.total === 0
                      ? paletteTokens.surfaceTint
                      : ultimo
                        ? paletteTokens.terracotta
                        : paletteTokens.forest,
                  transition: 'height 380ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              />
              <Box sx={{ textAlign: 'center', pt: 0.75, pb: 0.5 }}>
                <Typography
                  variant="caption"
                  sx={{ display: 'block', fontWeight: 600, color: paletteTokens.ink, lineHeight: 1.2 }}
                >
                  {mesCurto}
                </Typography>
                {anoCurto && (
                  <Typography
                    variant="caption"
                    className="tabular-nums"
                    sx={{ display: { xs: 'none', sm: 'block' }, fontSize: '0.7rem', color: paletteTokens.inkMuted }}
                  >
                    {anoCurto}
                  </Typography>
                )}
              </Box>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
