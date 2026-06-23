import { useEffect } from 'react';
import { Alert, Button, Card, Empty, List, Space, Tag, Typography } from 'antd';
import { ArrowLeftOutlined, ReloadOutlined, WifiOutlined } from '@ant-design/icons';
import { useAppMode } from '../contexts/AppModeContext';
import { useRealtime } from '../contexts/RealtimeContext';

const { Title, Text } = Typography;

export function MonitorConnection() {
  const { setMode } = useAppMode();
  const {
    discoveredServers,
    connectionStatus,
    requestDiscovery,
    connectToServer,
  } = useRealtime();

  const handleBack = () => {
    setMode('select');
  };

  useEffect(() => {
    requestDiscovery();
    const interval = window.setInterval(() => {
      requestDiscovery();
    }, 4000);
    return () => {
      window.clearInterval(interval);
    };
  }, [requestDiscovery]);

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#f7efe6',
      padding: '16px',
    }}>
      <Card
        style={{
          width: '100%',
          maxWidth: '420px',
          borderRadius: '18px',
        }}
        styles={{ body: { padding: '20px' } }}
      >
        <div style={{ textAlign: 'center', marginBottom: '18px' }}>
          <WifiOutlined style={{ fontSize: '40px', color: '#A4432A', marginBottom: '12px' }} />
          <Title level={3} style={{ marginBottom: 0, color: '#2e2018', fontSize: 26 }}>
            Monitores
          </Title>
        </div>

        {connectionStatus === 'reconnecting' && (
          <Alert
            message="Reconectando..."
            type="warning"
            showIcon
            style={{ marginBottom: '16px', borderRadius: 14 }}
          />
        )}

        <Button
          icon={<ReloadOutlined />}
          onClick={requestDiscovery}
          block
          size="large"
          style={{ height: 52, marginBottom: 16, borderRadius: 14 }}
        >
          Atualizar
        </Button>

        {discoveredServers.length === 0 ? (
          <Empty description="Sem ADM encontrado" />
        ) : (
          <List
            dataSource={discoveredServers}
            renderItem={(server) => (
              <List.Item style={{ paddingInline: 0, paddingBlock: 0, marginBottom: 12 }}>
                <Card style={{ width: '100%', borderRadius: 16 }} styles={{ body: { padding: 16 } }}>
                  <Space orientation="vertical" size={12} style={{ width: '100%' }}>
                    <Space style={{ justifyContent: 'space-between', width: '100%' }}>
                      <div>
                        <Text strong style={{ fontSize: 18 }}>{server.name}</Text>
                        <br />
                        <Text type="secondary">{server.ip}:{server.port}</Text>
                      </div>
                      <Tag color={server.status === 'online' ? 'volcano' : 'default'}>
                        {server.status === 'online' ? 'ON' : 'OFF'}
                      </Tag>
                    </Space>

                    <Button
                      type="primary"
                      size="large"
                      block
                      style={{ height: 50, borderRadius: 14 }}
                      disabled={server.status !== 'online'}
                      onClick={() => connectToServer(server.id)}
                    >
                      Conectar
                    </Button>
                  </Space>
                </Card>
              </List.Item>
            )}
          />
        )}

        <Button type="link" onClick={handleBack} block style={{ marginTop: 6 }}>
          <ArrowLeftOutlined /> Voltar
        </Button>
      </Card>
    </div>
  );
}
