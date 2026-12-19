import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Check, Clock, Search, Send, X } from 'lucide-react';
import { paletteTokens } from '../theme';
import { formatarDataHora } from '../utils/format';

export function PedidoTimeline({ pedido }) {
  const { status, criado_em, analisado_em, finalizado_em } = pedido;

  const foiAnalisado = Boolean(analisado_em) || status === 'em_analise' || status === 'aprovado';
  const finalizado = status === 'aprovado' || status === 'recusado' || status === 'cancelado';

  const etapaFinal =
    status === 'aprovado'
      ? {
          titulo: 'Aprovado',
          descricao: 'Adoção aprovada pelo abrigo.',
          cor: paletteTokens.forest,
          bg: paletteTokens.forestSoft,
          icone: Check,
        }
      : status === 'recusado'
        ? {
            titulo: 'Recusado',
            descricao: 'Pedido encerrado pelo abrigo.',
            cor: paletteTokens.ruby,
            bg: paletteTokens.rubySoft,
            icone: X,
          }
        : status === 'cancelado'
          ? {
              titulo: 'Cancelado',
              descricao: 'Pedido cancelado pelo adotante.',
              cor: paletteTokens.slate,
              bg: paletteTokens.slateSoft,
              icone: X,
            }
          : {
              titulo: 'Decisão final',
              descricao: 'Aguardando conclusão da análise.',
              cor: paletteTokens.inkMuted,
              bg: paletteTokens.surfaceWarm,
              icone: Clock,
            };

  const etapas = [
    {
      chave: 'enviado',
      titulo: 'Pedido enviado',
      descricao: 'Candidatura registrada no abrigo.',
      data: criado_em,
      concluida: true,
      atual: status === 'enviado',
      cor: paletteTokens.forest,
      bg: paletteTokens.forestSoft,
      icone: Send,
    },
    {
      chave: 'em_analise',
      titulo: 'Em análise',
      descricao: foiAnalisado
        ? 'A equipe do abrigo iniciou a avaliação.'
        : finalizado
          ? 'Encerrado antes da etapa de análise.'
          : 'Aguardando o abrigo iniciar a análise.',
      data: analisado_em,
      concluida: foiAnalisado,
      atual: status === 'em_analise',
      cor: status === 'em_analise' ? paletteTokens.amber : paletteTokens.forest,
      bg: status === 'em_analise' ? paletteTokens.amberSoft : paletteTokens.forestSoft,
      icone: Search,
    },
    {
      chave: 'final',
      titulo: etapaFinal.titulo,
      descricao: etapaFinal.descricao,
      data: finalizado ? finalizado_em : null,
      concluida: finalizado,
      atual: finalizado,
      cor: etapaFinal.cor,
      bg: etapaFinal.bg,
      icone: etapaFinal.icone,
    },
  ];

  return (
    <Stack spacing={0}>
      {etapas.map((etapa, index) => {
        const Icone = etapa.icone;
        const ultima = index === etapas.length - 1;
        const ativo = etapa.concluida || etapa.atual;

        return (
          <Box key={etapa.chave} sx={{ display: 'flex', gap: 2 }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <Box
                sx={{
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: ativo ? etapa.bg : paletteTokens.surfaceWarm,
                  color: ativo ? etapa.cor : paletteTokens.inkMuted,
                  border: `1.5px solid ${ativo ? etapa.cor : paletteTokens.borderStrong}`,
                  flexShrink: 0,
                }}
              >
                <Icone size={16} />
              </Box>
              {!ultima && (
                <Box
                  sx={{
                    width: 2,
                    flex: 1,
                    minHeight: 28,
                    my: 0.5,
                    backgroundColor: etapa.concluida ? paletteTokens.borderStrong : paletteTokens.border,
                  }}
                />
              )}
            </Box>

            <Box sx={{ pb: ultima ? 0 : 2.5, pt: 0.25 }}>
              <Typography
                variant="subtitle2"
                sx={{
                  fontWeight: 700,
                  color: ativo ? paletteTokens.ink : paletteTokens.inkMuted,
                }}
              >
                {etapa.titulo}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {etapa.descricao}
              </Typography>
              {etapa.data && (
                <Typography
                  variant="caption"
                  color="text.secondary"
                  className="tabular-nums"
                  sx={{ display: 'block', mt: 0.25 }}
                >
                  {formatarDataHora(etapa.data)}
                </Typography>
              )}
            </Box>
          </Box>
        );
      })}
    </Stack>
  );
}
