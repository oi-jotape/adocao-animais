import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { paletteTokens } from '../theme';

export function BrandLogo({ compact = false }) {
  return (
    <Box
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 1.25,
        textDecoration: 'none',
        color: paletteTokens.ink,
      }}
    >
      <Box
        component="svg"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        sx={{ width: compact ? 32 : 36, height: compact ? 32 : 36, flexShrink: 0 }}
      >
        <rect width="64" height="64" rx="18" fill={paletteTokens.terracotta} />
        <ellipse
          cx="20.5"
          cy="24.5"
          rx="4.6"
          ry="6.2"
          transform="rotate(-16 20.5 24.5)"
          fill={paletteTokens.canvas}
        />
        <ellipse cx="32" cy="19.2" rx="4.8" ry="6.4" fill={paletteTokens.canvas} />
        <ellipse
          cx="43.5"
          cy="24.5"
          rx="4.6"
          ry="6.2"
          transform="rotate(16 43.5 24.5)"
          fill={paletteTokens.canvas}
        />
        <path
          d="M32 30.2c-7.4 0-13.2 5.4-13.2 11.4 0 4.2 3.1 7.2 7.5 7.2 2.4 0 4.3-.8 5.7-.8s3.3.8 5.7.8c4.4 0 7.5-3 7.5-7.2 0-6-5.8-11.4-13.2-11.4Z"
          fill={paletteTokens.canvas}
        />
      </Box>
      <Typography
        component="span"
        sx={{
          fontFamily: "'Newsreader', Georgia, serif",
          fontWeight: 700,
          fontSize: compact ? '1.15rem' : '1.3rem',
          letterSpacing: '-0.025em',
          lineHeight: 1,
          color: paletteTokens.ink,
        }}
      >
        Abrigo Patas
      </Typography>
    </Box>
  );
}
