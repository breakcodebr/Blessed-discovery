import { useState } from 'react';
import { Card, Form, Input, Button, Typography, App as AntApp, Alert } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { useAuth } from '../contexts/AuthContext';
import { useAppMode } from '../contexts/AppModeContext';

const { Title } = Typography;

export function Login() {
  const { login } = useAuth();
  const { setMode } = useAppMode();
  const { message } = AntApp.useApp();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onFinish = async (values: { username: string; password: string }) => {
    setLoading(true);
    setError(null);

    const success = await login(values.username, values.password);

    if (success) {
      message.success('Login realizado com sucesso!');
    } else {
      setError('Usuário ou senha incorretos');
    }

    setLoading(false);
  };

  const handleBack = () => {
    setMode('select');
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
          maxWidth: '400px',
          borderRadius: '18px',
        }}
        styles={{ body: { padding: '20px' } }}
      >
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <Title level={3} style={{ marginBottom: 0, color: '#2e2018', fontSize: 26 }}>
            Entrar
          </Title>
        </div>

        {error && (
          <Alert
            message={error}
            type="error"
            showIcon
            style={{ marginBottom: '18px', borderRadius: 14 }}
          />
        )}

        <Form
          name="login"
          onFinish={onFinish}
          layout="vertical"
          requiredMark={false}
        >
          <Form.Item
            name="username"
            rules={[
              { required: true, message: 'Por favor, insira o usuário' },
            ]}
          >
            <Input
              prefix={<UserOutlined style={{ color: '#bfbfbf' }} />}
              placeholder="Usuário"
              size="large"
              style={{ height: 54, borderRadius: 14 }}
            />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[
              { required: true, message: 'Por favor, insira a senha' },
            ]}
          >
            <Input.Password
              prefix={<LockOutlined style={{ color: '#bfbfbf' }} />}
              placeholder="Senha"
              size="large"
              style={{ height: 54, borderRadius: 14 }}
            />
          </Form.Item>

          <Form.Item style={{ marginBottom: '12px' }}>
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              block
              size="large"
              style={{ borderRadius: '14px', height: '54px' }}
            >
              Entrar
            </Button>
          </Form.Item>

          <Button type="link" onClick={handleBack} block>
            Voltar
          </Button>
        </Form>
      </Card>
    </div>
  );
}
