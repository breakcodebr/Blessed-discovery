import { Card, Button, Typography, Space } from 'antd';
import { SettingOutlined, MonitorOutlined } from '@ant-design/icons';
import { useAppMode } from '../contexts/AppModeContext';

const { Title } = Typography;

export function ModeSelect() {
  const { setMode } = useAppMode();

  const handleSelectMode = (mode: 'adm' | 'monitor') => {
    setMode(mode);
  };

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
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <Title level={2} style={{ marginBottom: 0, color: '#2e2018', fontSize: 28 }}>
            App Entrega
          </Title>
        </div>

        <Space orientation="vertical" style={{ width: '100%' }} size={14}>
          <Button
            size="large"
            icon={<SettingOutlined style={{ fontSize: '24px' }} />}
            onClick={() => handleSelectMode('adm')}
            style={{
              height: '72px',
              fontSize: '18px',
              borderRadius: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '12px',
            }}
            block
          >
            Modo Administrador
          </Button>

          <Button
            size="large"
            icon={<MonitorOutlined style={{ fontSize: '24px' }} />}
            onClick={() => handleSelectMode('monitor')}
            style={{
              height: '72px',
              fontSize: '18px',
              borderRadius: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '12px',
            }}
            block
          >
            Modo Monitor
          </Button>
        </Space>
      </Card>
    </div>
  );
}
