import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect } from 'react'
import { useAuthStore } from './lib/store'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Casinos from './pages/Casinos'
import Machines from './pages/Machines'
import Leituristas from './pages/Leituristas'
import ReadingsNew from './pages/ReadingsNew'
import Batches from './pages/Batches'
import MachineDetails from './pages/MachineDetails'
import Retention from './pages/Retention'
import PrivateRoute from './components/PrivateRoute'
import Layout from './components/Layout'

function App() {
  console.log('App component rendering...');
  const { initialize } = useAuthStore()

  useEffect(() => {
    initialize()
  }, [initialize])

  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route element={<PrivateRoute />}>
          <Route element={<Layout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/casinos" element={<Casinos />} />
            <Route path="/machines" element={<Machines />} />
            {/* Placeholders for future routes */}
            <Route path="/leituristas" element={<Leituristas />} /> {/* Changed to Leituristas component */}
            <Route path="/readings/new" element={<ReadingsNew />} />
            <Route path="/readings/history" element={<Batches />} />
            <Route path="/machines/:id" element={<MachineDetails />} />
            <Route path="/retention" element={<Retention />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
