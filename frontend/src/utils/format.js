import { paletteTokens } from '../theme';

export const ESPECIE_LABELS = {
  cachorro: 'Cachorro',
  gato: 'Gato',
  outro: 'Outro',
};

export const SEXO_LABELS = {
  macho: 'Macho',
  femea: 'Fêmea',
};

export const PORTE_LABELS = {
  pequeno: 'Pequeno',
  medio: 'Médio',
  grande: 'Grande',
};

export const TIPO_MORADIA_LABELS = {
  casa_com_quintal: 'Casa com quintal',
  casa_sem_quintal: 'Casa sem quintal',
  apartamento: 'Apartamento',
};

export const ANIMAL_STATUS_META = {
  disponivel: {
    label: 'Disponível',
    bg: paletteTokens.forestSoft,
    color: paletteTokens.forestDark,
    border: '#C4E0D7',
  },
  em_processo: {
    label: 'Em processo',
    bg: paletteTokens.amberSoft,
    color: paletteTokens.amber,
    border: '#EDD3A5',
  },
  adotado: {
    label: 'Adotado',
    bg: paletteTokens.terracottaSoft,
    color: paletteTokens.terracottaDark,
    border: '#EDC7BB',
  },
};

export const PEDIDO_STATUS_META = {
  enviado: {
    label: 'Enviado',
    bg: '#EAEFF6',
    color: '#2B4C7E',
    border: '#C8D6EB',
  },
  em_analise: {
    label: 'Em análise',
    bg: paletteTokens.amberSoft,
    color: paletteTokens.amber,
    border: '#EDD3A5',
  },
  aprovado: {
    label: 'Aprovado',
    bg: paletteTokens.forestSoft,
    color: paletteTokens.forestDark,
    border: '#C4E0D7',
  },
  recusado: {
    label: 'Recusado',
    bg: paletteTokens.rubySoft,
    color: paletteTokens.ruby,
    border: '#ECC2C2',
  },
  cancelado: {
    label: 'Cancelado',
    bg: paletteTokens.slateSoft,
    color: paletteTokens.slate,
    border: '#D5CBC0',
  },
};

export function labelEspecie(valor) {
  return ESPECIE_LABELS[valor] || valor || '—';
}

export function labelSexo(valor) {
  return SEXO_LABELS[valor] || valor || '—';
}

export function labelPorte(valor) {
  return PORTE_LABELS[valor] || valor || '—';
}

export function labelTipoMoradia(valor) {
  return TIPO_MORADIA_LABELS[valor] || valor || '—';
}

export function formatarData(valor) {
  if (!valor) return '—';
  // Evita deslocamento de fuso em datas puras YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    const [ano, mes, dia] = valor.split('-').map(Number);
    return new Intl.DateTimeFormat('pt-BR').format(new Date(ano, mes - 1, dia));
  }
  const dt = new Date(valor);
  if (Number.isNaN(dt.getTime())) return valor;
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(dt);
}

export function formatarDataHora(valor) {
  if (!valor) return '—';
  const dt = new Date(valor);
  if (Number.isNaN(dt.getTime())) return valor;
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(dt);
}

export function formatarTelefone(valor) {
  const digitos = String(valor || '').replace(/\D/g, '').slice(0, 11);
  if (digitos.length <= 2) return digitos;
  if (digitos.length <= 6) return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`;
  if (digitos.length <= 10) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`;
  }
  return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`;
}

export function dataHojeISO() {
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const dia = String(agora.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}
