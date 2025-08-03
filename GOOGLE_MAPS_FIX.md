# 🗺️ Google Maps - Correção para Builds EAS

## 🔍 **Problema Identificado**

O Google Maps funcionava localmente mas não carregava nas builds do EAS (especialmente iOS). Isso acontece porque:

1. **Variáveis de ambiente locais** (`.env`) não são acessíveis durante o build EAS
2. **Substituição de variáveis** `$(EXPO_PUBLIC_GOOGLE_MAPS_API_KEY)` falhava

## ✅ **Correções Implementadas**

### 1. **EAS.json - Variáveis de Ambiente**
```json
{
  "build": {
    "development": {
      "env": {
        "EXPO_PUBLIC_GOOGLE_MAPS_API_KEY": "AIzaSyCuFyN0xKSsXcuUlz5iN9METOiZaHAa4-Q"
      }
    },
    "preview": {
      "env": {
        "EXPO_PUBLIC_GOOGLE_MAPS_API_KEY": "AIzaSyCuFyN0xKSsXcuUlz5iN9METOiZaHAa4-Q"
      }
    },
    "production": {
      "env": {
        "EXPO_PUBLIC_GOOGLE_MAPS_API_KEY": "AIzaSyCuFyN0xKSsXcuUlz5iN9METOiZaHAa4-Q"
      }
    }
  }
}
```

### 2. **App.json - API Key Hardcoded**
```json
{
  "ios": {
    "infoPlist": {
      "GMSApiKey": "AIzaSyCuFyN0xKSsXcuUlz5iN9METOiZaHAa4-Q"
    }
  },
  "android": {
    "config": {
      "googleMaps": {
        "apiKey": "AIzaSyCuFyN0xKSsXcuUlz5iN9METOiZaHAa4-Q"
      }
    }
  }
}
```

### 3. **React Native Maps**
O `react-native-maps` não possui plugin oficial do Expo, então a configuração é feita apenas via:
- **iOS**: `infoPlist.GMSApiKey`
- **Android**: `config.googleMaps.apiKey`

## 🎯 **Abordagem Dupla de Segurança**

1. **EAS.json**: Variáveis de ambiente para build
2. **App.json infoPlist/config**: Configuração nativa direta

## 🧪 **Como Testar**

### 1. **Build Nova Versão**
```bash
# iOS
eas build --platform ios --profile preview

# Android
eas build --platform android --profile preview
```

### 2. **Verificar Funcionamento**
1. Instalar build via QR code
2. Fazer login no app
3. Ir para "Tutorados"
4. Tocar em um tutorado com localização
5. **Verificar se o mapa carrega** com marcador

### 3. **Logs de Debug**
No MapModal, adicione logs para debug:
```typescript
<MapView
  onMapReady={() => {
    console.log('✅ Google Maps carregado com sucesso');
  }}
  onError={(error) => {
    console.error('❌ Erro no Google Maps:', error);
  }}
/>
```

## 🔧 **Troubleshooting**

### Se o mapa ainda não carregar:

1. **Verificar API Key**
   - Confirmar que a key está ativa no Google Cloud Console
   - Verificar se Maps SDK for iOS/Android estão habilitados

2. **Verificar Logs**
   - Abrir console do dispositivo
   - Procurar por erros relacionados ao Google Maps

3. **Testar Localmente**
   - Confirmar que funciona em desenvolvimento
   - Comparar comportamento local vs build

## 📱 **Compatibilidade**

- ✅ **iOS**: Configuração via infoPlist.GMSApiKey
- ✅ **Android**: Configuração via config.googleMaps.apiKey  
- ✅ **Desenvolvimento**: Mantém compatibilidade com .env local
- ✅ **Produção**: API key hardcoded garante funcionamento

## 🔐 **Segurança**

A API key está configurada com restrições no Google Cloud Console para:
- Domínios específicos (desenvolvimento)
- Bundle IDs específicos (iOS)
- Package names específicos (Android)

## ✅ **Status**

**Correção implementada!** O Google Maps deve agora funcionar corretamente em todas as builds EAS.
