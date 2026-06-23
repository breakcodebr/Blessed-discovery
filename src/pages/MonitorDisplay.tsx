import { useState, useEffect, useMemo } from 'react';
import {
  Alert,
  Card,
  Select,
  Typography,
  Space,
  Empty,
  Badge,
  Button,
} from 'antd';
import { DisconnectOutlined } from '@ant-design/icons';
import { useRealtime } from '../contexts/RealtimeContext';
import type { DeliveryApp, Order } from '../types';

const { Text } = Typography;
const { Option } = Select;

export function MonitorDisplay() {
  const {
    apps,
    orders,
    connectionStatus,
    disconnectFromServer,
    requestDiscovery,
  } = useRealtime();
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);

  useEffect(() => {
    if (apps.length > 0 && !selectedAppId) {
      setSelectedAppId(apps[0].id);
    }
    if (apps.length > 0 && selectedAppId && !apps.some(app => app.id === selectedAppId)) {
      setSelectedAppId(apps[0].id);
    }
  }, [apps, selectedAppId]);

  const handleDisconnect = () => {
    disconnectFromServer();
  };

  const selectedApp = useMemo(() => {
    return apps.find(a => a.id === selectedAppId);
  }, [apps, selectedAppId]);

  const filteredOrders = useMemo(() => {
    if (!selectedAppId) return [];
    return orders.filter(o => o.appId === selectedAppId);
  }, [orders, selectedAppId]);

  const backgroundColor = selectedApp?.color || '#A4432A';

  const getGridColumns = () => {
    const width = window.innerWidth;
    if (width >= 1440) return 4;
    if (width >= 1024) return 3;
    if (width >= 768) return 2;
    return 1;
  };

  useEffect(() => {
    if (connectionStatus === 'reconnecting') {
      requestDiscovery();
    }
  }, [connectionStatus, requestDiscovery]);

  return (
    <div style={{
      minHeight: '100vh',
      background: backgroundColor,
      padding: '12px',
      transition: 'background-color 0.3s ease',
    }}>
      <div style={{
        position: 'fixed',
        top: 12,
        left: 12,
        right: 12,
        background: 'rgba(255,255,255,0.16)',
        backdropFilter: 'blur(10px)',
        padding: '10px 12px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        zIndex: 100,
        borderRadius: 16,
      }}>
        <Space size="large">
          <Select
            value={selectedAppId}
            onChange={setSelectedAppId}
            style={{ width: '180px' }}
            size="large"
          >
            {apps.map(app => (
              <Option key={app.id} value={app.id}>
                <Space>
                  <div style={{
                    width: '16px',
                    height: '16px',
                    borderRadius: '4px',
                    backgroundColor: app.color,
                  }} />
                  <Text style={{ color: '#fff' }}>{app.name}</Text>
                </Space>
              </Option>
            ))}
          </Select>

          <Badge
            status={connectionStatus === 'connected' ? 'success' : 'warning'}
            text={
              <Text style={{ color: '#fff', fontSize: 13 }}>
                {connectionStatus === 'connected' ? 'ON' : 'REC'}
              </Text>
            }
          />
        </Space>

        <Button
          type="text"
          icon={<DisconnectOutlined />}
          onClick={handleDisconnect}
          style={{ color: '#fff', borderRadius: 12 }}
        >
          Sair
        </Button>
      </div>

      <div style={{
        paddingTop: '88px',
        minHeight: 'calc(100vh - 88px)',
        display: 'flex',
        flexDirection: 'column',
      }}>
        {connectionStatus === 'reconnecting' ? (
          <Alert
            message="Reconectando"
            type="warning"
            showIcon
            style={{ marginBottom: 16, borderRadius: 14 }}
          />
        ) : null}

        {filteredOrders.length === 0 ? (
          <Empty
            description={
              <Text style={{ color: '#fff', fontSize: '18px' }}>
                Nenhum pedido para {selectedApp?.name || 'este app'}
              </Text>
            }
            style={{ marginTop: '20vh' }}
          />
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${getGridColumns()}, 1fr)`,
              gap: '14px',
              padding: '6px 0 22px',
            }}
          >
            {filteredOrders.map(order => (
              <OrderCard key={order.id} order={order} app={selectedApp} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function OrderCard({ order, app }: { order: Order; app?: DeliveryApp }) {
  return (
    <Card
      style={{
        background: '#fff',
        borderRadius: '18px',
        border: `3px solid ${app?.color || '#A4432A'}`,
        minHeight: 168,
      }}
      styles={{ body: { padding: '22px 18px' } }}
    >
      <div style={{ textAlign: 'center' }}>
        <Text
          style={{
            fontSize: 'clamp(34px, 5vw, 54px)',
            fontWeight: 'bold',
            fontFamily: 'monospace',
            letterSpacing: '3px',
            color: '#262626',
          }}
        >
          {order.code}
        </Text>
        <br />
        <Text type="secondary" style={{ fontSize: '14px' }}>
          {new Date(order.createdAt).toLocaleTimeString('pt-BR')}
        </Text>
      </div>
    </Card>
  );
}
