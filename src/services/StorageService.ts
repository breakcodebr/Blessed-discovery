import localforage from 'localforage';
import type { Credentials, DeliveryApp, Order, ServerSettings } from '../types';
import { DEFAULT_APPS, DEFAULT_CREDENTIALS, DEFAULT_SERVER_SETTINGS } from '../types';

const storage = localforage.createInstance({
  name: 'AppEntrega',
  storeName: 'app_entrega_data',
});

export const StorageService = {
  async getCredentials(): Promise<Credentials> {
    const creds = await storage.getItem<Credentials>('credentials');
    if (!creds) {
      await storage.setItem('credentials', DEFAULT_CREDENTIALS);
      return DEFAULT_CREDENTIALS;
    }
    if (creds.username === 'admin' && creds.password === 'admin123') {
      await storage.setItem('credentials', DEFAULT_CREDENTIALS);
      return DEFAULT_CREDENTIALS;
    }
    return creds;
  },

  async setCredentials(credentials: Credentials): Promise<void> {
    await storage.setItem('credentials', credentials);
  },

  async getApps(): Promise<DeliveryApp[]> {
    const apps = await storage.getItem<DeliveryApp[]>('apps');
    if (!apps || apps.length === 0) {
      await storage.setItem('apps', DEFAULT_APPS);
      return DEFAULT_APPS;
    }
    const mergedApps = [
      ...DEFAULT_APPS.filter(defaultApp => !apps.some(app => app.id === defaultApp.id)),
      ...apps,
    ];
    await storage.setItem('apps', mergedApps);
    return mergedApps;
  },

  async setApps(apps: DeliveryApp[]): Promise<void> {
    await storage.setItem('apps', apps);
  },

  async addApp(app: DeliveryApp): Promise<DeliveryApp[]> {
    const apps = await this.getApps();
    const updatedApps = [...apps, app];
    await storage.setItem('apps', updatedApps);
    return updatedApps;
  },

  async updateApp(appId: string, updates: Partial<DeliveryApp>): Promise<DeliveryApp[]> {
    const apps = await this.getApps();
    const updatedApps = apps.map(app => (
      app.id === appId ? { ...app, ...updates } : app
    ));
    await storage.setItem('apps', updatedApps);
    return updatedApps;
  },

  async removeApp(appId: string): Promise<DeliveryApp[]> {
    const apps = await this.getApps();
    const updatedApps = apps.filter(app => app.id !== appId);
    await storage.setItem('apps', updatedApps);
    return updatedApps;
  },

  async getOrders(): Promise<Order[]> {
    const orders = await storage.getItem<Order[]>('orders');
    return orders || [];
  },

  async setOrders(orders: Order[]): Promise<void> {
    await storage.setItem('orders', orders);
  },

  async addOrder(order: Order): Promise<Order[]> {
    const orders = await this.getOrders();
    const updatedOrders = [...orders, order];
    await storage.setItem('orders', updatedOrders);
    return updatedOrders;
  },

  async removeOrder(orderId: string): Promise<Order[]> {
    const orders = await this.getOrders();
    const updatedOrders = orders.filter(o => o.id !== orderId);
    await storage.setItem('orders', updatedOrders);
    return updatedOrders;
  },

  async getServerSettings(): Promise<ServerSettings> {
    const settings = await storage.getItem<ServerSettings>('serverSettings');
    if (!settings) {
      await storage.setItem('serverSettings', DEFAULT_SERVER_SETTINGS);
      return DEFAULT_SERVER_SETTINGS;
    }
    return settings;
  },

  async setServerSettings(settings: ServerSettings): Promise<void> {
    await storage.setItem('serverSettings', settings);
  },

  async clearAll(): Promise<void> {
    await storage.clear();
  },
};
