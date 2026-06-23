import { WebSocketServer, WebSocket } from 'ws';
import { v4 as uuidv4 } from 'uuid';
import type { DeliveryApp, Order, ServerState, WSMessage } from '../types';
import { StorageService } from './StorageService';

const PORT = 8080;

interface ExtendedWebSocket extends WebSocket {
  isAlive: boolean;
}

export class WebSocketServerService {
  private wss: WebSocketServer | null = null;
  private clients: Set<ExtendedWebSocket> = new Set();
  private state: ServerState = { apps: [], orders: [] };

  async start(): Promise<{ ip: string; port: number }> {
    this.state.apps = await StorageService.getApps();
    this.state.orders = (await StorageService.getOrders()).filter(o => o.status === 'active');

    this.wss = new WebSocketServer({ port: PORT });

    this.wss.on('connection', (ws: WebSocket) => {
      const extWs = ws as ExtendedWebSocket;
      extWs.isAlive = true;

      extWs.on('pong', () => {
        extWs.isAlive = true;
      });

      this.clients.add(extWs);
      console.log('Client connected. Total clients:', this.clients.size);

      extWs.send(JSON.stringify({
        type: 'INIT',
        payload: this.state,
      }));

      extWs.on('message', async (data: Buffer) => {
        try {
          const message: WSMessage = JSON.parse(data.toString());
          await this.handleMessage(message, extWs);
        } catch (error) {
          console.error('Error handling message:', error);
        }
      });

      extWs.on('close', () => {
        this.clients.delete(extWs);
        console.log('Client disconnected. Total clients:', this.clients.size);
      });

      extWs.on('error', (error) => {
        console.error('WebSocket error:', error);
        this.clients.delete(extWs);
      });
    });

    const heartbeat = setInterval(() => {
      this.clients.forEach((ws) => {
        if (ws.isAlive === false) {
          ws.terminate();
          this.clients.delete(ws);
          return;
        }
        ws.isAlive = false;
        ws.ping();
      });
    }, 30000);

    this.wss.on('close', () => {
      clearInterval(heartbeat);
    });

    const ip = await this.getLocalIP();
    console.log(`WebSocket server started on ${ip}:${PORT}`);
    return { ip, port: PORT };
  }

  private async handleMessage(message: WSMessage, sender: ExtendedWebSocket): Promise<void> {
    switch (message.type) {
      case 'ADD_ORDER': {
        const { code, appId } = message.payload as { code: string; appId: string };
        const order: Order = {
          id: uuidv4(),
          code,
          appId,
          createdAt: Date.now(),
          status: 'active',
        };
        this.state.orders.push(order);
        await StorageService.addOrder(order);
        this.broadcast({ type: 'ORDER_ADDED', payload: order }, sender);
        break;
      }
      case 'REMOVE_ORDER': {
        const { orderId } = message.payload as { orderId: string };
        const order = this.state.orders.find(o => o.id === orderId);
        if (order) {
          order.status = 'delivered';
          await StorageService.removeOrder(orderId);
          this.broadcast({ type: 'ORDER_REMOVED', payload: { orderId } }, sender);
        }
        break;
      }
      case 'ADD_APP': {
        const { name, color } = message.payload as { name: string; color: string };
        const app: DeliveryApp = {
          id: uuidv4(),
          name,
          color,
          createdAt: Date.now(),
        };
        this.state.apps.push(app);
        await StorageService.addApp(app);
        this.broadcast({ type: 'APP_ADDED', payload: app }, sender);
        break;
      }
    }
  }

  private broadcast(message: WSMessage, exclude?: ExtendedWebSocket): void {
    const data = JSON.stringify(message);
    this.clients.forEach((client) => {
      if (client !== exclude && client.readyState === WebSocket.OPEN) {
        client.send(data);
      }
    });
  }

  private getLocalIP(): Promise<string> {
    return new Promise((resolve) => {
      const { networkInterfaces } = require('os');
      const nets = networkInterfaces();
      for (const name of Object.keys(nets)) {
        for (const net of nets[name]) {
          if (net.family === 'IPv4' && !net.internal) {
            resolve(net.address);
            return;
          }
        }
      }
      resolve('127.0.0.1');
    });
  }

  stop(): void {
    if (this.wss) {
      this.clients.forEach((client) => {
        client.close();
      });
      this.wss.close();
      this.wss = null;
      this.clients.clear();
    }
  }

  getState(): ServerState {
    return this.state;
  }
}

export const wsServer = new WebSocketServerService();
