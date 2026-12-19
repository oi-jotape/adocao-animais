import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Grid from '@mui/material/Grid';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { AlertCircle, ArrowLeft, Inbox, RefreshCw } from 'lucide-react';
import { paletteTokens } from '../theme';

export function LoadingState({ message = 'Carregando...' }) {
  return (
    <Box
      role="status"
      aria-live="polite"
      sx={{
        py: 8,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
      }}
    >
      <CircularProgress size={32} thickness={4} color="primary" />
      <Typography variant="body2" color="text.secondary">
        {message}
      </Typography>
    </Box>
  );
}

export function ErrorState({
  title = 'Não foi possível carregar os dados',
  message = 'Verifique sua conexão e tente novamente.',
  actionLabel,
  onRetry,
}) {
  const isCustomAction = Boolean(actionLabel);

  return (
    <Box
      role="alert"
      sx={{
        py: 6,
        px: 3,
        textAlign: 'center',
        borderRadius: 4,
        border: `1px solid ${paletteTokens.border}`,
        backgroundColor: paletteTokens.surface,
        maxWidth: 520,
        mx: 'auto',
      }}
    >
      <Box
        sx={{
          width: 48,
          height: 48,
          borderRadius: '50%',
          backgroundColor: paletteTokens.rubySoft,
          color: paletteTokens.ruby,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          mb: 2,
        }}
      >
        <AlertCircle size={22} />
      </Box>
      <Typography variant="h6" sx={{ mb: 0.75 }}>
        {title}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: onRetry ? 2.5 : 0 }}>
        {message}
      </Typography>
      {onRetry && (
        <Button
          variant="outlined"
          color="primary"
          startIcon={isCustomAction ? <ArrowLeft size={16} /> : <RefreshCw size={16} />}
          onClick={onRetry}
        >
          {actionLabel || 'Tentar de novo'}
        </Button>
      )}
    </Box>
  );
}

export function EmptyState({
  title,
  description,
  icon: IconComponent = Inbox,
  action,
}) {
  return (
    <Box
      sx={{
        py: 7,
        px: 3,
        textAlign: 'center',
        borderRadius: 4,
        border: `1px dashed ${paletteTokens.borderStrong}`,
        backgroundColor: paletteTokens.surfaceWarm,
      }}
    >
      <Box
        sx={{
          width: 48,
          height: 48,
          borderRadius: '50%',
          backgroundColor: paletteTokens.surface,
          color: paletteTokens.inkMuted,
          border: `1px solid ${paletteTokens.border}`,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          mb: 2,
        }}
      >
        <IconComponent size={22} />
      </Box>
      <Typography variant="h6" sx={{ mb: description ? 0.75 : 0 }}>
        {title}
      </Typography>
      {description && (
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ maxWidth: 440, mx: 'auto', mb: action ? 2.5 : 0 }}
        >
          {description}
        </Typography>
      )}
      {action && <Box sx={{ mt: description ? 0 : 2.5 }}>{action}</Box>}
    </Box>
  );
}

export function AnimalGridSkeleton({ count = 6 }) {
  return (
    <Grid container spacing={3}>
      {Array.from({ length: count }).map((_, index) => (
        <Grid key={index} size={{ xs: 12, sm: 6, md: 4 }}>
          <Box
            sx={{
              borderRadius: 4,
              border: `1px solid ${paletteTokens.border}`,
              overflow: 'hidden',
              backgroundColor: paletteTokens.surface,
            }}
          >
            <Skeleton variant="rectangular" sx={{ width: '100%', aspectRatio: '4 / 3', height: 'auto' }} />
            <Box sx={{ p: 2.25 }}>
              <Skeleton variant="text" width="55%" height={28} />
              <Skeleton variant="text" width="80%" height={20} sx={{ mt: 0.5 }} />
            </Box>
          </Box>
        </Grid>
      ))}
    </Grid>
  );
}

export function ListSkeleton({ rows = 4 }) {
  return (
    <Stack spacing={1.5}>
      {Array.from({ length: rows }).map((_, idx) => (
        <Box
          key={idx}
          sx={{
            p: 2,
            borderRadius: 3.5,
            border: `1px solid ${paletteTokens.border}`,
            backgroundColor: paletteTokens.surface,
            display: 'flex',
            alignItems: 'center',
            gap: 2,
          }}
        >
          <Skeleton variant="rounded" width={64} height={64} />
          <Box sx={{ flex: 1 }}>
            <Skeleton variant="text" width="42%" height={24} />
            <Skeleton variant="text" width="68%" height={18} />
          </Box>
          <Skeleton variant="rounded" width={90} height={28} />
        </Box>
      ))}
    </Stack>
  );
}
