oimport React from 'react'
import { Routes, Route } from 'react-router-dom'
import { Box } from '@mui/material'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { SupabaseProvider } from './context/SupabaseContext'
import Navbar from './components/Navbar'
import Dashboard from './pages/Dashboard'
import CreateSurvey from './pages/CreateSurvey'
import ConductSurvey from './pages/ConductSurvey'
import Analytics from './pages/Analytics'
import Reports from './pages/Reports'
import Login from './pages/Login'

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      refetchOnWindowFocus: false,
    },
  },
})

const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <SupabaseProvider>
        <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
          <Navbar />
          <Box component="main" sx={{ flexGrow: 1, p: 3 }}>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/login" element={<Login />} />
              <Route path="/create-survey" element={<CreateSurvey />} />
              <Route path="/conduct-survey" element={<ConductSurvey />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/reports" element={<Reports />} />
            </Routes>
          </Box>
        </Box>
        <ReactQueryDevtools initialIsOpen={false} />
      </SupabaseProvider>
    </QueryClientProvider>
  )
}

export default App
