import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { v4 as uuidv4 } from 'uuid';
import { StorageService } from '../services/StorageService';
import type {
  Credentials,
  DeliveryApp,
  DiscoveredServer,
  Order,
  RealtimeEnvelope,
  ServerSettings,
  ServerState,
} from '../types';

interface RealtimeContextType {
  apps: DeliveryApp[];
  orders: Order[];
  discoveredServers: DiscoveredServer[];
  serverSettings: ServerSettings;
  isServerRunning: boolean;
  serverInfo: { id: string; name: string; ip: string; port: number } | null;
  connectionStatus: 'disconnected' | 'connecting' | 'connected' | 'reconnecting';
  connectedServerId: string | null;
  loadAdminData: () => Promise<void>;
  addOrder: (code: string, appId: string) => Promise<void>;
  deliverOrder: (orderId: string) => Promise<void>;
  addApp: (name: string, color: string) => Promise<void>;
  updateApp: (appId: string, updates: Partial<DeliveryApp>) => Promise<void>;
  removeApp: (appId: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  startServer: () => Promise<void>;
  stopServer: () => Promise<void>;
  requestDiscovery: () => void;
  connectToServer: (serverId: string) => void;
  disconnectFromServer: () => void;
}

const RealtimeContext = createContext<RealtimeContextType | undefined>(undefined);

function getChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return null;
  }
  return new BroadcastChannel('app-entrega-realtime');
}

function getDeviceLabel() {
  if (typeof window === 'undefined') {
    return 'ADM Local';
  }
  const host = window.location.hostname || 'localhost';
  return `ADM ${host}`;
}

function getHostName() {
  if (typeof window === 'undefined') {
    return '127.0.0.1';
  }
  return window.location.hostname || '127.0.0.1';
}

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const channelRef = useRef<BroadcastChannel | null>(null);
  const instanceIdRef = useRef(uuidv4());
  const serverIdRef = useRef<string | null>(null);
  const announceTimerRef = useRef<number | null>(null);

  const [apps, setApps] = useState<DeliveryApp[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [serverSettings, setServerSettings] = useState<ServerSettings>({ enabled: true, port: 8080 });
  const [isServerRunning, setIsServerRunning] = useState(false);
  const [discoveredServers, setDiscoveredServers] = useState<DiscoveredServer[]>([]);
  const [connectedServerId, setConnectedServerId] = useState<string | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<'disconnected' | 'connecting' | 'connected' | 'reconnecting'>('disconnected');

  const serverInfo = useMemo(() => {
    if (!serverIdRef.current) {
      return null;
    }
    return {
      id: serverIdRef.current,
      name: getDeviceLabel(),
      ip: getHostName(),
      port: serverSettings.port,
    };
  }, [serverSettings.port, isServerRunning]);

  const postMessage = useCallback((message: RealtimeEnvelope) => {
    channelRef.current?.postMessage(message);
  }, []);

  const announceServer = useCallback(() => {
    if (!isServerRunning || !serverIdRef.current) {
      return;
    }
    postMessage({
      type: 'SERVER_ANNOUNCE',
      serverId: serverIdRef.current,
      payload: {
        id: serverIdRef.current,
        name: getDeviceLabel(),
        ip: getHostName(),
        port: serverSettings.port,
        status: 'online',
        lastSeen: Date.now(),
      },
    });
  }, [isServerRunning, postMessage, serverSettings.port]);

  const broadcastState = useCallback((nextApps: DeliveryApp[], nextOrders: Order[]) => {
    if (!isServerRunning || !serverIdRef.current) {
      return;
    }
    postMessage({
      type: 'STATE_SYNC',
      serverId: serverIdRef.current,
      payload: {
        apps: nextApps,
        orders: nextOrders.filter(order => order.status === 'active'),
      } satisfies ServerState,
    });
  }, [isServerRunning, postMessage]);

  const loadAdminData = useCallback(async () => {
    const [storedApps, storedOrders, storedSettings] = await Promise.all([
      StorageService.getApps(),
      StorageService.getOrders(),
      StorageService.getServerSettings(),
    ]);
    setApps(storedApps);
    setOrders(storedOrders.filter(order => order.status === 'active'));
    setServerSettings(storedSettings);
    if (storedSettings.enabled) {
      if (!serverIdRef.current) {
        serverIdRef.current = uuidv4();
      }
      setIsServerRunning(true);
    }
  }, []);

  const requestDiscovery = useCallback(() => {
    postMessage({
      type: 'DISCOVERY_REQUEST',
      payload: { requesterId: instanceIdRef.current },
    });
  }, [postMessage]);

  const startServer = useCallback(async () => {
    const nextSettings = { ...serverSettings, enabled: true };
    await StorageService.setServerSettings(nextSettings);
    setServerSettings(nextSettings);
    if (!serverIdRef.current) {
      serverIdRef.current = uuidv4();
    }
    setIsServerRunning(true);
    announceServer();
    broadcastState(apps, orders);
  }, [announceServer, apps, broadcastState, orders, serverSettings]);

  const stopServer = useCallback(async () => {
    const nextSettings = { ...serverSettings, enabled: false };
    await StorageService.setServerSettings(nextSettings);
    setServerSettings(nextSettings);
    if (serverIdRef.current) {
      postMessage({
        type: 'SERVER_STOPPED',
        serverId: serverIdRef.current,
      });
    }
    setIsServerRunning(false);
  }, [postMessage, serverSettings]);

  const addOrder = useCallback(async (code: string, appId: string) => {
    const nextOrder: Order = {
      id: uuidv4(),
      code: code.trim().toUpperCase(),
      appId,
      createdAt: Date.now(),
      status: 'active',
    };
    const updatedOrders = [...orders, nextOrder];
    await StorageService.setOrders(updatedOrders);
    setOrders(updatedOrders);
    broadcastState(apps, updatedOrders);
    if (serverIdRef.current) {
      postMessage({
        type: 'ORDER_ADDED',
        serverId: serverIdRef.current,
        payload: nextOrder,
      });
    }
  }, [apps, broadcastState, orders, postMessage]);

  const deliverOrder = useCallback(async (orderId: string) => {
    const updatedOrders = orders.filter(order => order.id !== orderId);
    await StorageService.setOrders(updatedOrders);
    setOrders(updatedOrders);
    broadcastState(apps, updatedOrders);
    if (serverIdRef.current) {
      postMessage({
        type: 'ORDER_REMOVED',
        serverId: serverIdRef.current,
        payload: { orderId },
      });
    }
  }, [apps, broadcastState, orders, postMessage]);

  const addApp = useCallback(async (name: string, color: string) => {
    const nextApp: DeliveryApp = {
      id: uuidv4(),
      name: name.trim(),
      color,
      createdAt: Date.now(),
    };
    const updatedApps = await StorageService.addApp(nextApp);
    setApps(updatedApps);
    broadcastState(updatedApps, orders);
    if (serverIdRef.current) {
      postMessage({
        type: 'APP_ADDED',
        serverId: serverIdRef.current,
        payload: nextApp,
      });
    }
  }, [broadcastState, orders, postMessage]);

  const updateApp = useCallback(async (appId: string, updates: Partial<DeliveryApp>) => {
    const updatedApps = await StorageService.updateApp(appId, updates);
    setApps(updatedApps);
    broadcastState(updatedApps, orders);
    if (serverIdRef.current) {
      const updatedApp = updatedApps.find(app => app.id === appId);
      if (updatedApp) {
        postMessage({
          type: 'APP_UPDATED',
          serverId: serverIdRef.current,
          payload: updatedApp,
        });
      }
    }
  }, [broadcastState, orders, postMessage]);

  const removeApp = useCallback(async (appId: string) => {
    const updatedApps = await StorageService.removeApp(appId);
    const updatedOrders = orders.filter(order => order.appId !== appId);
    await StorageService.setOrders(updatedOrders);
    setApps(updatedApps);
    setOrders(updatedOrders);
    broadcastState(updatedApps, updatedOrders);
    if (serverIdRef.current) {
      postMessage({
        type: 'APP_REMOVED',
        serverId: serverIdRef.current,
        payload: { appId },
      });
    }
  }, [broadcastState, orders, postMessage]);

  const updatePassword = useCallback(async (password: string) => {
    const credentials = await StorageService.getCredentials();
    const nextCredentials: Credentials = {
      ...credentials,
      password,
    };
    await StorageService.setCredentials(nextCredentials);
  }, []);

  const connectToServer = useCallback((serverId: string) => {
    setConnectedServerId(serverId);
    setConnectionStatus('connecting');
    requestDiscovery();
  }, [requestDiscovery]);

  const disconnectFromServer = useCallback(() => {
    setConnectedServerId(null);
    setConnectionStatus('disconnected');
    setApps([]);
    setOrders([]);
  }, []);

  useEffect(() => {
    channelRef.current = getChannel();
    const channel = channelRef.current;
    if (!channel) {
      return undefined;
    }

    const onMessage = (event: MessageEvent<RealtimeEnvelope>) => {
      const message = event.data;
      switch (message.type) {
        case 'DISCOVERY_REQUEST': {
          announceServer();
          if (isServerRunning) {
            broadcastState(apps, orders);
          }
          break;
        }
        case 'SERVER_ANNOUNCE': {
          const payload = message.payload as DiscoveredServer;
          setDiscoveredServers(prev => {
            const withoutCurrent = prev.filter(server => server.id !== payload.id);
            return [...withoutCurrent, payload].sort((a, b) => b.lastSeen - a.lastSeen);
          });
          if (connectedServerId === payload.id) {
            setConnectionStatus('connected');
          }
          break;
        }
        case 'SERVER_STOPPED': {
          const stoppedServerId = message.serverId;
          setDiscoveredServers(prev => prev.filter(server => server.id !== stoppedServerId));
          if (connectedServerId === stoppedServerId) {
            setConnectionStatus('reconnecting');
          }
          break;
        }
        case 'STATE_SYNC': {
          if (!connectedServerId || connectedServerId !== message.serverId) {
            break;
          }
          const payload = message.payload as ServerState;
          setApps(payload.apps);
          setOrders(payload.orders);
          setConnectionStatus('connected');
          break;
        }
        case 'ORDER_ADDED': {
          if (!connectedServerId || connectedServerId !== message.serverId) {
            break;
          }
          const payload = message.payload as Order;
          setOrders(prev => [...prev.filter(order => order.id !== payload.id), payload]);
          break;
        }
        case 'ORDER_REMOVED': {
          if (!connectedServerId || connectedServerId !== message.serverId) {
            break;
          }
          const payload = message.payload as { orderId: string };
          setOrders(prev => prev.filter(order => order.id !== payload.orderId));
          break;
        }
        case 'APP_ADDED':
        case 'APP_UPDATED': {
          if (!connectedServerId || connectedServerId !== message.serverId) {
            break;
          }
          const payload = message.payload as DeliveryApp;
          setApps(prev => [...prev.filter(app => app.id !== payload.id), payload]);
          break;
        }
        case 'APP_REMOVED': {
          if (!connectedServerId || connectedServerId !== message.serverId) {
            break;
          }
          const payload = message.payload as { appId: string };
          setApps(prev => prev.filter(app => app.id !== payload.appId));
          setOrders(prev => prev.filter(order => order.appId !== payload.appId));
          break;
        }
      }
    };

    channel.addEventListener('message', onMessage);
    requestDiscovery();

    return () => {
      channel.removeEventListener('message', onMessage);
      channel.close();
      channelRef.current = null;
    };
  }, [announceServer, apps, broadcastState, connectedServerId, isServerRunning, orders, requestDiscovery]);

  useEffect(() => {
    if (!isServerRunning) {
      if (announceTimerRef.current) {
        window.clearInterval(announceTimerRef.current);
        announceTimerRef.current = null;
      }
      return undefined;
    }

    announceServer();
    announceTimerRef.current = window.setInterval(() => {
      announceServer();
    }, 2500);

    return () => {
      if (announceTimerRef.current) {
        window.clearInterval(announceTimerRef.current);
        announceTimerRef.current = null;
      }
    };
  }, [announceServer, isServerRunning]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      const now = Date.now();
      setDiscoveredServers(prev => prev
        .map(server => ({
          ...server,
          status: (now - server.lastSeen < 7000 ? 'online' : 'offline') as 'online' | 'offline',
        }))
        .filter(server => now - server.lastSeen < 30000));
    }, 2000);

    return () => {
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (!connectedServerId) {
      return;
    }
    const currentServer = discoveredServers.find(server => server.id === connectedServerId);
    if (!currentServer) {
      setConnectionStatus('reconnecting');
      return;
    }
    setConnectionStatus(currentServer.status === 'online' ? 'connected' : 'reconnecting');
  }, [connectedServerId, discoveredServers]);

  const value = useMemo(() => ({
    apps,
    orders,
    discoveredServers,
    serverSettings,
    isServerRunning,
    serverInfo,
    connectionStatus,
    connectedServerId,
    loadAdminData,
    addOrder,
    deliverOrder,
    addApp,
    updateApp,
    removeApp,
    updatePassword,
    startServer,
    stopServer,
    requestDiscovery,
    connectToServer,
    disconnectFromServer,
  }), [
    addApp,
    addOrder,
    apps,
    connectedServerId,
    connectToServer,
    connectionStatus,
    deliverOrder,
    discoveredServers,
    disconnectFromServer,
    isServerRunning,
    loadAdminData,
    orders,
    removeApp,
    requestDiscovery,
    serverInfo,
    serverSettings,
    startServer,
    stopServer,
    updateApp,
    updatePassword,
  ]);

  return (
    <RealtimeContext.Provider value={value}>
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtime() {
  const context = useContext(RealtimeContext);
  if (!context) {
    throw new Error('useRealtime must be used within RealtimeProvider');
  }
  return context;
}
