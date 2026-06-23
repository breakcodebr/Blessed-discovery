# App Entrega - Especificação Técnica

## 1. Visão Geral do Projeto

**Nome:** App Entrega
**Tipo:** Aplicativo Android (React Web + Capacitor)
**Resumo:** Sistema de gerenciamento de pedidos de delivery com dois modos de operação: ADM (painel administrativo com servidor WebSocket) e MONITOR (tela de exibição em tempo real).
**Usuários Alvo:** Administradores de entregadores e monitores de pedidos em tablets/dispositivos Android.

## 2. Arquitetura do Sistema

### Stack Tecnológica
- **Frontend:** React 18 + TypeScript + Vite
- **UI Framework:** Ant Design (estilo admin desktop)
- **Comunicação:** WebSocket (ws - servidor Node.js)
- **Armazenamento:** localStorage (IndexedDB para dados estruturados)
- **Empacotamento:** Capacitor (Android APK)

### Estrutura de Rede
```
[ADM App] <--WebSocket--> [Monitor Devices]
    |
    +-- WebSocket Server (mesmo dispositivo)
```

## 3. Modos de Funcionamento

### 3.1 Modo ADM (Painel de Controle)

#### Telas
1. **Login Screen**
   - Campos: usuário e senha
   - Credenciais armazenadas localmente
   - Redirecionamento para dashboard após login

2. **Dashboard**
   - Layout: Sidebar fixa + área de conteúdo principal
   - Menu lateral com navegação
   - Exibição de IP:PORTA do servidor WebSocket

#### Funcionalidades
- **Cadastro de Pedidos:** Formulário com campo código alfanumérico (validação: 5-20 caracteres, apenas letras, números e hífen)
- **Gerenciamento de Apps:** Seletor com Keeta, iFood, 99 (pré-cadastrados) + capacidade de adicionar novos
- **Lista de Pedidos Ativos:** Tabela com colunas (Código, App, Ações)
- **Botão "Entregue":** Remove pedido e sincroniza via WebSocket
- **Servidor WebSocket:** Porta 8080, transmite eventos de CRUD

### 3.2 Modo MONITOR (Tela de Exibição)

#### Telas
1. **Tela de Conexão**
   - Campos: IP do servidor e Porta
   - Botão conectar
   - Feedback de status de conexão

2. **Tela de Monitoramento**
   - Seletor de app de entrega
   - Grid de cards em tela cheia
   - Fundo com cor oficial do app selecionado

#### Funcionalidades
- Conexão a múltiplos dispositivos simultaneamente
- Atualização em tempo real ao adicionar/remover pedidos
- Adaptação automática de colunas do grid conforme tela
- Cores por app:
  - Keeta: #00D9A5 (verde)
  - iFood: #EA0011 (vermelho)
  - 99: #FFD700 (amarelo)

## 4. Design System

### Paleta de Cores
- **Primária:** #1890ff (Azul Ant Design)
- **Secundária:** #52c41a (Verde sucesso)
- **Background:** #f0f2f5 (Cinza claro)
- **Sidebar:** #001529 (Azul escuro)
- **Texto:** #262626 (Cinza escuro)
- **Bordas:** #d9d9d9

### Tipografia
- **Família:** Inter, -apple-system, sans-serif
- **Títulos:** 24px bold
- **Subtítulos:** 18px semibold
- **Corpo:** 14px regular
- **Labels:** 12px regular

### Espaçamento
- Base: 8px
- Padding cards: 16px
- Gap entre elementos: 12px
- Margem do container: 24px

### Componentes UI
- Ant Design components (Table, Form, Input, Button, Menu, Card, Select)
- Ícones: Ant Design Icons
- Layouts: Flexbox e Grid CSS

## 5. Modelo de Dados

### Credenciais (localStorage)
```typescript
{
  username: string,
  password: string (hash local)
}
```

### Apps de Entrega (localStorage)
```typescript
{
  id: string,
  name: string,
  color: string,
  createdAt: timestamp
}
```

### Pedidos (localStorage + WebSocket)
```typescript
{
  id: string,
  code: string,
  appId: string,
  createdAt: timestamp,
  status: 'active' | 'delivered'
}
```

## 6. Protocolo WebSocket

### Eventos (Server → Client)
- `INIT`: Estado inicial (apps + pedidos)
- `ORDER_ADDED`: Novo pedido cadastrado
- `ORDER_REMOVED`: Pedido marcado como entregue
- `APP_ADDED`: Novo app adicionado

### Eventos (Client → Server)
- `ADD_ORDER`: Cadastrar novo pedido
- `REMOVE_ORDER`: Marcar pedido como entregue
- `ADD_APP`: Adicionar novo app

## 7. Requisitos de Interface

### Responsividade
- Breakpoints: 768px (tablet), 1024px (desktop), 1440px (large)
- Sidebar colapsável em telas menores
- Grid de 1-4 colunas conforme largura

### Acessibilidade
- Contraste mínimo 4.5:1
- Touch targets mínimo 44x44px
- Navegação por teclado

## 8. Critérios de Aceitação

### ADM Mode
- [ ] Login com credenciais locais funciona
- [ ] Dashboard exibe IP:PORTA
- [ ] Cadastro de pedido com validação funciona
- [ ] Adicionar/visualizar apps funciona
- [ ] Lista de pedidos atualiza em tempo real
- [ ] Botão "Entregue" remove e sincroniza

### Monitor Mode
- [ ] Conexão via IP:PORTA funciona
- [ ] Lista de apps carrega do servidor
- [ ] Grid exibe pedidos do app selecionado
- [ ] Cor de fundo muda conforme app
- [ ] Atualização em tempo real funciona
- [ ] Múltiplos monitores conectados simultaneamente
