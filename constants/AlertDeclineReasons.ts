import { AlertDeclineReason } from '@/types/api';

export const alertDeclineReasonLabels: Record<AlertDeclineReason, string> = {
  [AlertDeclineReason.FORA_DE_AREA]: 'Fora da área de atuação',
  [AlertDeclineReason.EM_OUTRA_OCORRENCIA]: 'Em atendimento a outra ocorrência',
  [AlertDeclineReason.INDISPONIVEL]: 'Indisponível no momento',
  [AlertDeclineReason.FALTA_DE_RECURSOS]: 'Falta de recursos/efetivo',
  [AlertDeclineReason.INFORMACAO_INSUFICIENTE]: 'Informação insuficiente',
  [AlertDeclineReason.OUTRO]: 'Outro motivo',
};
