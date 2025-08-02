# 🔗 Integração com Backend - Nexguard

## 📋 Configuração da API

### URL do Backend
- **Desenvolvimento**: `http://localhost:3000/api`
- **Configuração**: Arquivo `.env` na raiz do projeto
- **Prefixo**: Todos os endpoints são prefixados com `/api`

### Endpoints Utilizados

#### 🔐 Autenticação
- `POST /api/auth/login` - Login do usuário
- `POST /api/sign-up` - Registro de novo usuário
- `GET /api/verify-email?token=` - Verificação de email

#### 🚨 Alertas
- `POST /api/alert` - Criar novo alerta
- `GET /api/alert` - Listar alertas (com filtros opcionais)

#### 📍 Localização
- `PUT /api/user/location` - Atualizar localização do usuário

#### 🏢 Estabelecimentos
- `POST /api/establishments` - Registrar estabelecimento
- `GET /api/establishments` - Listar estabelecimentos

#### 📱 Dispositivos
- `POST /api/user/device` - Registrar dispositivo
- `POST /api/user/devices/push-token` - Registrar token de push notification
- `DELETE /api/user/devices/{deviceId}/push-token` - Remover token de push notification

## 🛠 Configuração para Desenvolvimento

### 1. Variáveis de Ambiente
Crie o arquivo `.env` na raiz do projeto:
```env
EXPO_PUBLIC_API_BASE_URL=http://localhost:3000/api
EXPO_PUBLIC_ENV=development
```

### 2. Configurações de Rede
O `app.json` já está configurado para permitir conexões HTTP em desenvolvimento:
- **iOS**: `NSAppTransportSecurity` configurado
- **Android**: `usesCleartextTraffic: true`

### 3. Logs de Debug
Em modo de desenvolvimento, o app exibe logs detalhados:
- 🔗 URL base da API
- 🚀 Requisições HTTP (método + endpoint)
- 📝 Corpo das requisições
- ✅ Respostas da API
- ❌ Erros de requisição

## 🔍 Testando a Integração

### 1. Verificar Conexão
Ao iniciar o app, verifique no console:
```
🔗 API Base URL: http://localhost:3000/api
```

### 2. Testar Login
1. Acesse a tela de login
2. Insira credenciais válidas
3. Verifique os logs no console:
```
🚀 POST http://localhost:3000/api/auth/login
📝 Request Body: { email: "...", password: "..." }
✅ Response 200: { status: 200, message: "...", data: { token: "...", user: {...} } }
```

### 3. Testar Criação de Alerta
1. Acesse "Criar Alerta"
2. Preencha os dados
3. Envie o alerta
4. Verifique os logs:
```
🚀 POST http://localhost:3000/api/alert
📝 Request Body: { latitude: ..., longitude: ..., alertDetails: {...} }
✅ Response 201: { status: 201, message: "Alerta criado com sucesso" }
```

## 🚨 Troubleshooting

### Erro de Conexão
- Verifique se o backend está rodando em `localhost:3000`
- Confirme se o `.env` está configurado corretamente
- Para iOS Simulator, use `http://localhost:3000`
- Para dispositivo físico, use o IP da máquina (ex: `https://fish-amazed-fly.ngrok-free.app/api`)

### Erro de CORS
Se houver erro de CORS, configure o backend para aceitar requisições do frontend:
```javascript
// No backend (Express.js)
app.use(cors({
  origin: ['http://localhost:8081', 'exp://192.168.1.100:8081'],
  credentials: true
}));
```

### Erro de Certificado SSL
Em desenvolvimento, as configurações já permitem HTTP. Para produção, use HTTPS.

## 📱 Testando em Diferentes Ambientes

### Expo Go (Simulador)
- URL: `http://localhost:3000`
- Funciona automaticamente

### Dispositivo Físico
1. Descubra o IP da sua máquina:
   ```bash
   ipconfig getifaddr en0  # macOS
   ```
2. Atualize o `.env`:
   ```env
   EXPO_PUBLIC_API_BASE_URL=http://192.168.15.5:3000/api
   ```
3. Reinicie o Expo

### Build de Produção
- Configure a URL de produção no `.env`
- Use HTTPS para APIs em produção
- Configure certificados SSL adequados
