import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import { AtendimentosProvider } from './context/AtendimentosContext'
import AtendimentosPage from './pages/AtendimentosPage'
import DashboardPage from './pages/DashboardPage'

export default function App() {
  return (
    <AtendimentosProvider>
      <Routes>
        <Route path="/" element={<AppLayout />}>
          <Route index element={<Navigate to="/atendimentos" replace />} />
          <Route path="atendimentos" element={<AtendimentosPage />} />
          <Route path="dashboard" element={<DashboardPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/atendimentos" replace />} />
      </Routes>
    </AtendimentosProvider>
  )
}
