import Chip from '@mui/material/Chip';
import { ANIMAL_STATUS_META, PEDIDO_STATUS_META } from '../utils/format';

export function AnimalStatusBadge({ status, size = 'small' }) {
  const meta = ANIMAL_STATUS_META[status] || {
    label: status,
    bg: '#EDE7E0',
    color: '#59514A',
    border: '#D5CBC0',
  };

  return (
    <Chip
      size={size}
      label={meta.label}
      sx={{
        backgroundColor: meta.bg,
        color: meta.color,
        border: `1px solid ${meta.border}`,
        fontWeight: 600,
        height: size === 'small' ? 26 : 30,
      }}
    />
  );
}

export function PedidoStatusBadge({ status, size = 'small' }) {
  const meta = PEDIDO_STATUS_META[status] || {
    label: status,
    bg: '#EDE7E0',
    color: '#59514A',
    border: '#D5CBC0',
  };

  return (
    <Chip
      size={size}
      label={meta.label}
      sx={{
        backgroundColor: meta.bg,
        color: meta.color,
        border: `1px solid ${meta.border}`,
        fontWeight: 600,
        height: size === 'small' ? 26 : 30,
      }}
    />
  );
}
