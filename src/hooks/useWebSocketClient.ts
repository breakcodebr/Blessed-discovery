import { useState, useEffect, useCallback, useRef } from 'react';
import type { DeliveryApp, Order, ServerState, WSMessage } from '../types';

interface UseWebSocketClientReturn {
  isConnected: boolean;
  isConnecting: boolean;
  error: string | null;
  apps: DeliveryApp[];
  orders: Order[];
  connect: (ip: string, port: number) => void;
  disconnect: () => void;
}

export function useWebSocketClient(): UseWebSocketClientReturn {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [apps, setApps] = useState<DeliveryApp[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const connect = useCallback((ip: string, port: number) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      return;
    }

    setIsConnecting(true);
    setError(null);

    const ws = new WebSocket(`ws://${ip}:${port}`);
    wsRef.current = ws;

    ws.onopen = () => {
      setIsConnected(true);
      setIsConnecting(false);
      setError(null);
    };

    ws.onmessage = (event) => {
      try {
        const message: WSMessage = JSON.parse(event.data);
        handleMessage(message);
      } catch (e) {
        console.error('Failed to parse message:', e);
      }
    };

    ws.onerror = () => {
      setError('Erro de conexão com o servidor');
      setIsConnected(false);
      setIsConnecting(false);
    };

    ws.onclose = () => {
      setIsConnected(false);
      setIsConnecting(false);
      wsRef.current = null;

      reconnectTimeoutRef.current = setTimeout(() => {
        if (wsRef.current === null || wsRef.current.readyState === WebSocket.CLOSED) {
          connect(ip, port);
        }
      }, 3000);
    };
  }, []);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setIsConnected(false);
    setIsConnecting(false);
  }, []);

  const handleMessage = useCallback((message: WSMessage) => {
    switch (message.type) {
      case 'INIT': {
        const state = message.payload as ServerState;
        setApps(state.apps);
        setOrders(state.orders.filter(o => o.status === 'active'));
        break;
      }
      case 'ORDER_ADDED': {
        const order = message.payload as Order;
        if (order.status === 'active') {
          setOrders(prev => [...prev, order]);
        }
        break;
      }
      case 'ORDER_REMOVED': {
        const { orderId } = message.payload as { orderId: string };
        setOrders(prev => prev.filter(o => o.id !== orderId));
        break;
      }
      case 'APP_ADDED': {
        const app = message.payload as DeliveryApp;
        setApps(prev => [...prev, app]);
        break;
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    isConnected,
    isConnecting,
    error,
    apps,
    orders,
    connect,
    disconnect,
  };
}
