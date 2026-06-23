export interface DeliveryApp {
  id: string;
  name: string;
  color: string;
  createdAt: number;
  isDefault?: boolean;
}

export interface Order {
  id: string;
  code: string;
  appId: string;
  createdAt: number;
  status: 'active' | 'delivered';
}

export interface Credentials {
  username: string;
  password: string;
}

export interface ServerSettings {
  enabled: boolean;
  port: number;
}

export interface ServerState {
  apps: DeliveryApp[];
  orders: Order[];
}

export interface DiscoveredServer {
  id: string;
  name: string;
  ip: string;
  port: number;
  status: 'online' | 'offline';
  lastSeen: number;
}

export interface RealtimeEnvelope {
  type:
    | 'DISCOVERY_REQUEST'
    | 'SERVER_ANNOUNCE'
    | 'SERVER_STOPPED'
    | 'STATE_SYNC'
    | 'ORDER_ADDED'
    | 'ORDER_REMOVED'
    | 'APP_ADDED'
    | 'APP_UPDATED'
    | 'APP_REMOVED';
  serverId?: string;
  payload?: unknown;
}

export interface WSMessage {
  type:
    | 'INIT'
    | 'ORDER_ADDED'
    | 'ORDER_REMOVED'
    | 'APP_ADDED'
    | 'ADD_ORDER'
    | 'REMOVE_ORDER'
    | 'ADD_APP';
  payload: unknown;
}

export const DEFAULT_APPS: DeliveryApp[] = [
  { id: 'keeta', name: 'Keeta', color: '#00D9A5', createdAt: Date.now(), isDefault: true },
  { id: 'ifood', name: 'iFood', color: '#EA0011', createdAt: Date.now(), isDefault: true },
  { id: '99', name: '99', color: '#FFD700', createdAt: Date.now(), isDefault: true },
];

export const DEFAULT_CREDENTIALS: Credentials = {
  username: 'admin',
  password: 'admin',
};

export const DEFAULT_SERVER_SETTINGS: ServerSettings = {
  enabled: true,
  port: 8080,
};
