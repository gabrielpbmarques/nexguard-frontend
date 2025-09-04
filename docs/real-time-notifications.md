# Plano de Tarefas — Notificações em Tempo Real (security_force)

## Objetivo
- Entregar alertas em tempo real para usuários com role `security_force`.
- Destacar alertas críticos e garantir redundância via WebSocket e Push.

## Definições
- Crítico: `type` em {`urgente`, `crime-in-progress`}.
- Eventos WS backend: `new-alert`, `alert-status-updated`.

## Backend
- [ ] Autenticação no WS: validar JWT no handshake e identificar `role`.
- [ ] Segmentação por salas: adicionar `security_force` à sala específica no `handleConnection`.
- [ ] Payload dos eventos: incluir `type`, `severity`, `city`, `created_at`.
- [ ] Emissão segmentada: enviar críticos para `security_force` e gerais se aplicável.
- [ ] Push crítico: endpoint/serviço para disparar push imediato aos `security_force` registrados.
- [ ] Configuração CORS/namespace: revisar `config.websocket`.

## Frontend (App Expo)
- [ ] Cliente WebSocket com `socket.io-client`.
- [ ] Conexão condicionada à role: conectar apenas se `user.role === 'security_force'`.
- [ ] Autenticação WS: enviar token JWT no `auth` do handshake.
- [ ] Listeners: `new-alert`, `alert-status-updated`.
- [ ] Filtro de criticidade: priorizar `urgente` e `crime-in-progress`.
- [ ] Atualizar tela `app/security-alerts.tsx`: inserção em tempo real e ordenação preservada.
- [ ] Notificação local para críticos via `notificationService.sendLocalNotification`.
- [ ] Reconexão/backoff: tolerância a perda de conexão.
- [ ] Fallback polling: se WS indisponível, revalidar lista periodicamente.

## Push Notifications
- [ ] Garantir registro de device: `NotificationService.registerForPushNotifications()` após login.
- [ ] Backend: mapear devices de `security_force` e enviar push para críticos.
- [ ] Deep link: abrir `/alert/[id]` ao tocar na notificação.

## UI/UX
- [ ] Badge/indicador “Novo” em cards recebidos em tempo real.
- [ ] Sinalização de crítico: ênfase visual no `AlertCard` e CTA de ação.
- [ ] Chip de status: amarelo (aberto), azul (em atendimento), verde (encerrado) — já aplicado.

## Testes
- [ ] Unit Backend: autenticação WS, salas, payload, emissão segmentada.
- [ ] Unit Frontend: reducers/listeners, inserção/ordenação, reconexão.
- [ ] Integração: fluxo end-to-end do alerta crítico até o device.
- [ ] Teste de regressão: status update refletindo em tempo real.

## Observabilidade
- [ ] Métricas: conexões ativas WS, eventos enviados/entregues, tempo até entrega.
- [ ] Logs de erro: handshake inválido, desconexões, falhas de push.

## Rollout
- [ ] Feature flag para WS em produção.
- [ ] Gradual: habilitar para subset de `security_force`.
- [ ] Plano de fallback: somente push se WS instável.

## Riscos e Mitigações
- Intermitência WS: reconexão e fallback polling.
- Battery/network: conectar só com `security_force` e em foreground; avaliar background se necessário.
- Volume alto: debouncing de notificações locais e agregação por janela de tempo.

## Entregáveis
- Cliente WS no app com filtros e notificações locais para críticos.
- Gateway WS segmentado por role e payload enriquecido.
- Serviço de push crítico para `security_force`.
- Testes e métricas básicas.
