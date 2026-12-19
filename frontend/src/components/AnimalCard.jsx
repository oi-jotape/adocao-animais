import { Link as RouterLink } from 'react-router-dom';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Clock } from 'lucide-react';
import { paletteTokens } from '../theme';
import { labelEspecie, labelPorte, labelSexo } from '../utils/format';
import { AnimalStatusBadge } from './StatusBadge';

export function AnimalCard({ animal, showTempoAbrigo = false }) {
  return (
    <Box
      component={RouterLink}
      to={`/animais/${animal.id}`}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        textDecoration: 'none',
        color: 'inherit',
        borderRadius: 4.5,
        border: `1px solid ${paletteTokens.border}`,
        backgroundColor: paletteTokens.surface,
        overflow: 'hidden',
        transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 220ms ease, border-color 220ms ease',
        '&:hover': {
          transform: 'translateY(-3px)',
          borderColor: paletteTokens.borderStrong,
          boxShadow: '0 14px 30px rgba(35, 28, 23, 0.08)',
        },
        '&:hover img': {
          transform: 'scale(1.03)',
        },
      }}
    >
      <Box
        sx={{
          position: 'relative',
          aspectRatio: '4 / 3',
          width: '100%',
          overflow: 'hidden',
          backgroundColor: paletteTokens.surfaceWarm,
        }}
      >
        <Box
          component="img"
          src={animal.foto}
          alt={animal.nome}
          loading="lazy"
          sx={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
            transition: 'transform 360ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />
        {animal.status === 'em_processo' && (
          <Box sx={{ position: 'absolute', top: 12, left: 12 }}>
            <AnimalStatusBadge status="em_processo" />
          </Box>
        )}
        {animal.status === 'adotado' && (
          <Box sx={{ position: 'absolute', top: 12, left: 12 }}>
            <AnimalStatusBadge status="adotado" />
          </Box>
        )}
      </Box>

      <Box sx={{ p: 2.25, display: 'flex', flexDirection: 'column', flex: 1, gap: 0.75 }}>
        <Stack
          direction="row"
          spacing={1}
          sx={{ alignItems: 'baseline', justifyContent: 'space-between' }}
        >
          <Typography
            variant="h5"
            component="h3"
            sx={{
              fontSize: '1.25rem',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {animal.nome}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, flexShrink: 0 }}>
            {labelEspecie(animal.especie)}
          </Typography>
        </Stack>

        <Typography variant="body2" color="text.secondary">
          {animal.idade} · {labelSexo(animal.sexo)} · Porte {labelPorte(animal.porte).toLowerCase()}
        </Typography>

        {showTempoAbrigo && animal.tempo_no_abrigo && (
          <Stack
            direction="row"
            spacing={0.75}
            sx={{ mt: 'auto', pt: 1, color: paletteTokens.terracottaDark, alignItems: 'center' }}
          >
            <Clock size={14} />
            <Typography variant="caption" sx={{ fontWeight: 600 }}>
              No abrigo há {animal.tempo_no_abrigo}
            </Typography>
          </Stack>
        )}
      </Box>
    </Box>
  );
}
