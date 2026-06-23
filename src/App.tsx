import { ConfigProvider, App as AntApp } from 'antd';
import { AppModeProvider, useAppMode } from './contexts/AppModeContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { RealtimeProvider, useRealtime } from './contexts/RealtimeContext';
import { ModeSelect } from './pages/ModeSelect';
import { Login } from './pages/Login';
import { AdmDashboard } from './pages/AdmDashboard';
import { MonitorConnection } from './pages/MonitorConnection';
import { MonitorDisplay } from './pages/MonitorDisplay';

const antdTheme = {
  token: {
    colorPrimary: '#A4432A',
    colorInfo: '#A4432A',
    colorSuccess: '#7A5C3A',
    colorWarning: '#C46B2D',
    colorError: '#7F2D20',
    colorBgBase: '#F7EFE6',
    colorTextBase: '#2E2018',
    colorBorder: '#E4D5C6',
    borderRadius: 14,
    fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  },
};

function AppContent() {
  const { mode } = useAppMode();
  const { isAuthenticated, isLoading } = useAuth();
  const { connectedServerId } = useRealtime();

  if (isLoading) {
    return (
      <div style={{
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#f7efe6',
      }}>
        Carregando...
      </div>
    );
  }

  switch (mode) {
    case 'select':
      return <ModeSelect />;

    case 'adm':
      if (!isAuthenticated) {
        return <Login />;
      }
      return <AdmDashboard />;

    case 'monitor':
      return connectedServerId ? <MonitorDisplay /> : <MonitorConnection />;

    default:
      return <ModeSelect />;
  }
}

function App() {
  return (
    <ConfigProvider theme={antdTheme}>
      <AntApp>
        <AppModeProvider>
          <AuthProvider>
            <RealtimeProvider>
              <AppContent />
            </RealtimeProvider>
          </AuthProvider>
        </AppModeProvider>
      </AntApp>
    </ConfigProvider>
  );
}

export default App;
