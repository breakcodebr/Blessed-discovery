import { useEffect, useMemo, useState } from 'react';
import {
  App as AntApp,
  Button,
  Card,
  Empty,
  Form,
  Input,
  List,
  Modal,
  Space,
  Switch,
  Typography,
} from 'antd';
import {
  AppstoreOutlined,
  CheckCircleOutlined,
  LogoutOutlined,
  SettingOutlined,
  ShoppingOutlined,
} from '@ant-design/icons';
import { useAuth } from '../contexts/AuthContext';
import { useAppMode } from '../contexts/AppModeContext';
import type { DeliveryApp, Order } from '../types';
import { useRealtime } from '../contexts/RealtimeContext';

const { Title, Text } = Typography;
const fallbackHostName = typeof window === 'undefined' ? '127.0.0.1' : (window.location.hostname || '127.0.0.1');
const restaurantBackground = '#f7efe6';
const surfaceColor = '#fffaf4';
const accentBrown = '#8c5a36';

type TabKey = 'orders' | 'apps' | 'settings';

export function AdmDashboard() {
  const { logout } = useAuth();
  const { setMode } = useAppMode();
  const { message: antMessage } = AntApp.useApp();
  const {
    apps,
    orders,
    serverInfo,
    isServerRunning,
    serverSettings,
    connectionStatus,
    loadAdminData,
    addOrder,
    deliverOrder,
    addApp,
    updateApp,
    removeApp,
    updatePassword,
    startServer,
    stopServer,
  } = useRealtime();

  const [activeTab, setActiveTab] = useState<TabKey>('orders');
  const [loading, setLoading] = useState(true);
  const [editingApp, setEditingApp] = useState<DeliveryApp | null>(null);
  const [selectedOrderAppId, setSelectedOrderAppId] = useState<string | null>(null);

  const [orderForm] = Form.useForm();
  const [appForm] = Form.useForm();
  const [passwordForm] = Form.useForm();
  const [editForm] = Form.useForm();

  useEffect(() => {
    void (async () => {
      try {
        await loadAdminData();
      } catch {
        antMessage.error('Erro ao carregar os dados do painel');
      } finally {
        setLoading(false);
      }
    })();
  }, [antMessage, loadAdminData]);

  useEffect(() => {
    if (!selectedOrderAppId && apps.length > 0) {
      setSelectedOrderAppId(apps[0].id);
      orderForm.setFieldValue('appId', apps[0].id);
    }
  }, [apps, orderForm, selectedOrderAppId]);

  const handleAddOrder = async (values: { code: string; appId: string }) => {
    await addOrder(values.code, values.appId);
    orderForm.resetFields();
    if (selectedOrderAppId) {
      orderForm.setFieldValue('appId', selectedOrderAppId);
    }
    antMessage.success('Pedido cadastrado com sucesso!');
  };

  const handleRemoveOrder = async (orderId: string) => {
    await deliverOrder(orderId);
  };

  const handleAddApp = async (values: { name: string; color: string }) => {
    await addApp(values.name, values.color);
    appForm.resetFields();
    antMessage.success('App de entrega adicionado com sucesso!');
  };

  const handleSaveAppEdit = async (values: { name: string; color: string }) => {
    if (!editingApp) {
      return;
    }
    await updateApp(editingApp.id, {
      name: values.name.trim(),
      color: values.color,
    });
    antMessage.success('App atualizado com sucesso!');
    setEditingApp(null);
  };

  const handleRemoveApp = async (appId: string) => {
    await removeApp(appId);
    antMessage.success('App removido com sucesso!');
  };

  const handleChangePassword = async (values: { password: string; confirmPassword: string }) => {
    await updatePassword(values.password);
    passwordForm.resetFields();
    antMessage.success('Senha do ADM atualizada com sucesso!');
  };

  const handleServerToggle = async (checked: boolean) => {
    if (checked) {
      await startServer();
      antMessage.success('Servidor local iniciado');
      return;
    }
    await stopServer();
    antMessage.warning('Servidor local parado');
  };

  const handleLogout = () => {
    logout();
    setMode('select');
  };

  const activeOrders = useMemo(() => {
    return orders
      .filter(order => order.status === 'active')
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [orders]);

  const openEditModal = (app: DeliveryApp) => {
    setEditingApp(app);
    editForm.setFieldsValue({
      name: app.name,
      color: app.color,
    });
  };

  const getAppById = (appId: string) => apps.find(app => app.id === appId);

  const selectOrderApp = (appId: string) => {
    setSelectedOrderAppId(appId);
    orderForm.setFieldValue('appId', appId);
  };

  const renderOrdersTab = () => (
    <>
      <Card style={{ borderRadius: 18, marginBottom: 20, background: surfaceColor }} styles={{ body: { padding: 18 } }}>
        <Form form={orderForm} layout="vertical" onFinish={handleAddOrder}>
          <Form.Item name="appId" hidden rules={[{ required: true, message: 'Selecione um app' }]}>
            <Input />
          </Form.Item>

          <div style={{ marginBottom: 18 }}>
            <Text strong style={{ display: 'block', marginBottom: 12 }}>App</Text>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
              {apps.map(app => (
                <DeliveryAppSquare
                  key={app.id}
                  app={app}
                  active={selectedOrderAppId === app.id}
                  onClick={() => selectOrderApp(app.id)}
                />
              ))}
            </div>
          </div>

          <Form.Item
            name="code"
            label="Código"
            rules={[
              { required: true, message: 'Informe o código do pedido' },
              { min: 3, message: 'Use pelo menos 3 caracteres' },
              { max: 20, message: 'Use no máximo 20 caracteres' },
              { pattern: /^[A-Za-z0-9-]+$/, message: 'Apenas letras, números e hífen' },
            ]}
            style={{ marginBottom: 14 }}
          >
            <Input size="large" placeholder="Ex: IFD-321" style={{ height: 54, borderRadius: 14 }} />
          </Form.Item>

          <Button type="primary" htmlType="submit" block size="large" style={{ height: 54, borderRadius: 14 }}>
            Adicionar
          </Button>
        </Form>
      </Card>

      <Card style={{ borderRadius: 18, background: surfaceColor }} styles={{ body: { padding: 18 } }}>
        {activeOrders.length === 0 ? (
          <Empty description="Sem pedidos" />
        ) : (
          <List
            dataSource={activeOrders}
            renderItem={(order: Order) => {
              const app = getAppById(order.appId);
              return (
                <List.Item style={{ padding: '0 0 14px' }}>
                  <Card style={{ width: '100%', borderRadius: 16, background: '#ffffff' }} styles={{ body: { padding: 16 } }}>
                    <Space orientation="vertical" size={14} style={{ width: '100%' }}>
                      <Space style={{ justifyContent: 'space-between', width: '100%' }}>
                        <Text strong style={{ fontSize: 22, lineHeight: 1.1 }}>{order.code}</Text>
                        {app ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div
                              style={{
                                width: 16,
                                height: 16,
                                borderRadius: 5,
                                background: app.color,
                              }}
                            />
                            <Text type="secondary">{app.name}</Text>
                          </div>
                        ) : null}
                      </Space>
                      <Button
                        type="primary"
                        size="large"
                        icon={<CheckCircleOutlined />}
                        style={{ height: 50, background: accentBrown, borderColor: accentBrown, borderRadius: 14 }}
                        onClick={() => void handleRemoveOrder(order.id)}
                      >
                        Entregue
                      </Button>
                    </Space>
                  </Card>
                </List.Item>
              );
            }}
          />
        )}
      </Card>
    </>
  );

  const renderAppsTab = () => (
    <>
      <Card style={{ borderRadius: 18, marginBottom: 20, background: surfaceColor }} styles={{ body: { padding: 18 } }}>
        <Form form={appForm} layout="vertical" onFinish={handleAddApp}>
          <Form.Item
            name="name"
            label="Nome"
            rules={[
              { required: true, message: 'Informe o nome do app' },
              { min: 2, message: 'Use pelo menos 2 caracteres' },
            ]}
            style={{ marginBottom: 14 }}
          >
            <Input size="large" placeholder="Novo app" style={{ height: 54, borderRadius: 14 }} />
          </Form.Item>

          <Form.Item
            name="color"
            label="Cor"
            rules={[{ required: true, message: 'Escolha a cor do app' }]}
            style={{ marginBottom: 16 }}
          >
            <Input type="color" style={{ height: 54, padding: 6, borderRadius: 14 }} />
          </Form.Item>

          <Button type="primary" htmlType="submit" block size="large" style={{ height: 54, borderRadius: 14 }}>
            Salvar
          </Button>
        </Form>
      </Card>

      <Card style={{ borderRadius: 18, background: surfaceColor }} styles={{ body: { padding: 18 } }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 14 }}>
          {apps.map(app => (
            <div key={app.id}>
              <DeliveryAppSquare app={app} onClick={() => openEditModal(app)} />
              <Button
                size="small"
                style={{ width: '100%', marginTop: 8, borderRadius: 12 }}
                onClick={() => openEditModal(app)}
              >
                Editar
              </Button>
              <Button
                size="small"
                danger
                style={{ width: '100%', marginTop: 6, borderRadius: 12 }}
                onClick={() => void handleRemoveApp(app.id)}
              >
                Remover
              </Button>
            </div>
          ))}
        </div>
      </Card>
    </>
  );

  const renderSettingsTab = () => (
    <>
      <Card style={{ borderRadius: 18, marginBottom: 20, background: surfaceColor }} styles={{ body: { padding: 18 } }}>
        <Space orientation="vertical" size={16} style={{ width: '100%' }}>
          <Space style={{ justifyContent: 'space-between', width: '100%' }}>
            <Text strong>Servidor</Text>
            <Switch checked={isServerRunning} onChange={(checked) => void handleServerToggle(checked)} />
          </Space>
          <Card size="small" style={{ borderRadius: 14, background: '#f4e8db' }} styles={{ body: { padding: 14 } }}>
            <Space orientation="vertical" size={6}>
              <Text>{isServerRunning ? 'Ativo' : 'Parado'}</Text>
              <Text>{serverInfo?.ip ?? fallbackHostName}:{serverInfo?.port ?? serverSettings.port}</Text>
              <Text>Monitores: {connectionStatus === 'connected' ? 'conectado' : 'aguardando'}</Text>
            </Space>
          </Card>
        </Space>
      </Card>

      <Card style={{ borderRadius: 18, background: surfaceColor }} styles={{ body: { padding: 18 } }}>
        <Form form={passwordForm} layout="vertical" onFinish={handleChangePassword}>
          <Form.Item
            name="password"
            label="Nova senha"
            rules={[
              { required: true, message: 'Informe a nova senha' },
              { min: 4, message: 'Use pelo menos 4 caracteres' },
            ]}
            style={{ marginBottom: 14 }}
          >
            <Input.Password size="large" placeholder="Nova senha" style={{ height: 54, borderRadius: 14 }} />
          </Form.Item>
          <Form.Item
            name="confirmPassword"
            label="Confirmar"
            dependencies={['password']}
            rules={[
              { required: true, message: 'Confirme a nova senha' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('password') === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error('As senhas não conferem'));
                },
              }),
            ]}
            style={{ marginBottom: 16 }}
          >
            <Input.Password size="large" placeholder="Repita a senha" style={{ height: 54, borderRadius: 14 }} />
          </Form.Item>
          <Button type="primary" htmlType="submit" block size="large" style={{ height: 54, borderRadius: 14 }}>
            Salvar
          </Button>
        </Form>
      </Card>
    </>
  );

  const renderContent = () => {
    if (activeTab === 'orders') {
      return renderOrdersTab();
    }
    if (activeTab === 'apps') {
      return renderAppsTab();
    }
    return renderSettingsTab();
  };

  return (
    <div style={{ minHeight: '100vh', background: restaurantBackground, paddingBottom: 92 }}>
      <div style={{ padding: '16px 16px 0' }}>
        <Card style={{ borderRadius: 18, marginBottom: 20, background: surfaceColor }} styles={{ body: { padding: 18 } }}>
          <Space style={{ justifyContent: 'space-between', width: '100%' }}>
            <div>
              <Title level={3} style={{ margin: 0, fontSize: 24, color: '#2e2018' }}>ADM</Title>
            </div>
            <Button danger size="large" icon={<LogoutOutlined />} style={{ height: 46, borderRadius: 14 }} onClick={handleLogout}>
              Sair
            </Button>
          </Space>
        </Card>

        {loading ? <Card loading style={{ borderRadius: 20 }} /> : renderContent()}
      </div>

      <div
        style={{
          position: 'fixed',
          left: 12,
          right: 12,
          bottom: 12,
          background: '#fffaf4',
          borderRadius: 18,
          padding: 8,
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 8,
          zIndex: 20,
        }}
      >
        <BottomTabButton
          active={activeTab === 'orders'}
          icon={<ShoppingOutlined />}
          label="Pedidos"
          onClick={() => setActiveTab('orders')}
        />
        <BottomTabButton
          active={activeTab === 'apps'}
          icon={<AppstoreOutlined />}
          label="Apps"
          onClick={() => setActiveTab('apps')}
        />
        <BottomTabButton
          active={activeTab === 'settings'}
          icon={<SettingOutlined />}
          label="Config."
          onClick={() => setActiveTab('settings')}
        />
      </div>

      <Modal
        open={!!editingApp}
        title="Editar app"
        onCancel={() => setEditingApp(null)}
        footer={null}
        destroyOnHidden
      >
        <Form form={editForm} layout="vertical" onFinish={handleSaveAppEdit}>
          <Form.Item
            name="name"
            label="Nome"
            rules={[{ required: true, message: 'Informe o nome do app' }]}
            style={{ marginBottom: 14 }}
          >
            <Input size="large" style={{ height: 52, borderRadius: 14 }} />
          </Form.Item>
          <Form.Item
            name="color"
            label="Cor"
            rules={[{ required: true, message: 'Escolha a cor do app' }]}
            style={{ marginBottom: 16 }}
          >
            <Input type="color" style={{ height: 52, padding: 6, borderRadius: 14 }} />
          </Form.Item>
          <Button type="primary" htmlType="submit" block size="large" style={{ height: 52, borderRadius: 14 }}>
            Salvar
          </Button>
        </Form>
      </Modal>
    </div>
  );
}

function BottomTabButton({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <Button
      type={active ? 'primary' : 'text'}
      icon={icon}
      size="large"
      onClick={onClick}
      style={{ height: 54, borderRadius: 14, fontWeight: 600 }}
    >
      {label}
    </Button>
  );
}

function DeliveryAppSquare({
  app,
  active = false,
  onClick,
}: {
  app: DeliveryApp;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        width: '100%',
        border: active ? '2px solid #2e2018' : '1px solid rgba(108,74,48,0.12)',
        background: '#fffaf4',
        borderRadius: 16,
        padding: 8,
        cursor: 'pointer',
      }}
    >
      <div
        style={{
          width: '100%',
          aspectRatio: '1 / 1',
          minHeight: 84,
          background: app.color,
          borderRadius: 14,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 8,
        }}
      >
        <span
          style={{
            color: getContrastColor(app.color),
            fontSize: 14,
            fontWeight: 700,
            textAlign: 'center',
            lineHeight: 1.2,
          }}
        >
          {app.name}
        </span>
      </div>
    </button>
  );
}

function getContrastColor(hex: string) {
  const clean = hex.replace('#', '');
  const normalized = clean.length === 3
    ? clean.split('').map((char) => char + char).join('')
    : clean;
  const r = parseInt(normalized.slice(0, 2), 16);
  const g = parseInt(normalized.slice(2, 4), 16);
  const b = parseInt(normalized.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#111111' : '#ffffff';
}
