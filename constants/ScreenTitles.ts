/**
 * Títulos de header em pt-BR, indexados pelo nome da rota do Expo Router.
 *
 * O header (`SafeHeader`) nunca deve exibir o nome cru da rota — ao adicionar
 * uma tela nova, registre aqui o título legível dela (ou passe `title` direto
 * no `SafeHeader` quando o texto for dinâmico).
 */
export const screenTitles: Record<string, string> = {
  '(tabs)': 'Início',
  'alert/[id]': 'Detalhes do alerta',
  'create-alert': 'Novo alerta',
  'my-alerts': 'Meus alertas',
  'privacy-policy': 'Política de privacidade',
  'received-invites': 'Convites recebidos',
  register: 'Criar conta',
  'terms-of-use': 'Termos de uso',
  tutorados: 'Tutorados',
  tutors: 'Meus tutores',
  '+not-found': 'Página não encontrada',
};

/** Retorna o título em pt-BR da rota, ou string vazia se não houver mapeamento. */
export function getScreenTitle(routeName?: string): string {
  if (!routeName) return '';
  return screenTitles[routeName] ?? '';
}
