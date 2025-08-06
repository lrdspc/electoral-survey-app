import React, { useState } from 'react'
import {
  Box,
  Button,
  Container,
  Typography,
  Card,
  CardContent,
  CircularProgress,
  Alert,
  Avatar,
  TextField,
  Divider,
  IconButton,
  InputAdornment,
} from '@mui/material'
import { useNavigate } from 'react-router-dom'
import { useSupabase } from '../context/SupabaseContext'
import HowToVoteIcon from '@mui/icons-material/HowToVote'
import VisibilityIcon from '@mui/icons-material/Visibility'
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff'
import { AuthError } from '@supabase/supabase-js'

type UserRole = 'admin' | 'interviewer'
type AuthMode = 'login' | 'signup' | 'demo'

interface FormData {
  email: string
  password: string
  role: UserRole
}

const Login: React.FC = () => {
  const navigate = useNavigate()
  const { supabase } = useSupabase()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [authMode, setAuthMode] = useState<AuthMode>('demo')
  const [showPassword, setShowPassword] = useState(false)
  const [formData, setFormData] = useState<FormData>({
    email: '',
    password: '',
    role: 'admin'
  })

  const handleInputChange = (field: keyof FormData) => (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    setFormData(prev => ({
      ...prev,
      [field]: event.target.value
    }))
  }

  const handleSupabaseAuth = async (isSignUp: boolean = false) => {
    if (!formData.email || !formData.password) {
      setError('Email e senha são obrigatórios')
      return
    }

    setLoading(true)
    setError('')

    try {
      let result
      
      if (isSignUp) {
        result = await supabase.auth.signUp({
          email: formData.email,
          password: formData.password,
          options: {
            data: {
              role: formData.role
            }
          }
        })
      } else {
        result = await supabase.auth.signInWithPassword({
          email: formData.email,
          password: formData.password
        })
      }

      if (result.error) {
        throw result.error
      }

      if (result.data.user) {
        // Store user role for routing
        localStorage.setItem('userRole', formData.role)
        
        // Navigate based on role
        if (formData.role === 'admin') {
          navigate('/')
        } else {
          navigate('/conduct-survey')
        }
      }
    } catch (err) {
      const authError = err as AuthError
      setError(authError.message || 'Erro de autenticação')
    } finally {
      setLoading(false)
    }
  }

  const handleDemoLogin = async (role: UserRole) => {
    setLoading(true)
    setError('')
    
    try {
      // For demo purposes, simulate authentication
      localStorage.setItem('userRole', role)
      localStorage.setItem('demoMode', 'true')
      
      // Navigate based on role
      if (role === 'admin') {
        navigate('/')
      } else {
        navigate('/conduct-survey')
      }
    } catch (err) {
      setError('Erro ao fazer login em modo demo')
    } finally {
      setLoading(false)
    }
  }

  const renderDemoMode = () => (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 3 }}>
      <Typography variant="h6" align="center" gutterBottom>
        Modo Demonstração
      </Typography>
      
      <Button
        fullWidth
        variant="contained"
        size="large"
        onClick={() => handleDemoLogin('admin')}
        disabled={loading}
        sx={{ py: 1.5 }}
      >
        {loading ? (
          <CircularProgress size={24} />
        ) : (
          'Acessar como Administrador'
        )}
      </Button>

      <Button
        fullWidth
        variant="outlined"
        size="large"
        onClick={() => handleDemoLogin('interviewer')}
        disabled={loading}
        sx={{ py: 1.5 }}
      >
        {loading ? (
          <CircularProgress size={24} />
        ) : (
          'Acessar como Entrevistador'
        )}
      </Button>

      <Divider sx={{ my: 2 }}>ou</Divider>

      <Button
        variant="text"
        onClick={() => setAuthMode('login')}
        disabled={loading}
      >
        Fazer Login com Conta Real
      </Button>
    </Box>
  )

  const renderAuthForm = () => (
    <Box component="form" sx={{ mt: 3 }}>
      <TextField
        fullWidth
        label="Email"
        type="email"
        value={formData.email}
        onChange={handleInputChange('email')}
        margin="normal"
        required
        disabled={loading}
      />
      
      <TextField
        fullWidth
        label="Senha"
        type={showPassword ? 'text' : 'password'}
        value={formData.password}
        onChange={handleInputChange('password')}
        margin="normal"
        required
        disabled={loading}
        InputProps={{
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                onClick={() => setShowPassword(!showPassword)}
                edge="end"
              >
                {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
              </IconButton>
            </InputAdornment>
          ),
        }}
      />

      <Box sx={{ display: 'flex', gap: 1, mt: 2, mb: 2 }}>
        <Button
          variant={formData.role === 'admin' ? 'contained' : 'outlined'}
          onClick={() => setFormData(prev => ({ ...prev, role: 'admin' }))}
          size="small"
          disabled={loading}
        >
          Admin
        </Button>
        <Button
          variant={formData.role === 'interviewer' ? 'contained' : 'outlined'}
          onClick={() => setFormData(prev => ({ ...prev, role: 'interviewer' }))}
          size="small"
          disabled={loading}
        >
          Entrevistador
        </Button>
      </Box>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        <Button
          fullWidth
          variant="contained"
          onClick={() => handleSupabaseAuth(false)}
          disabled={loading}
          sx={{ py: 1.5 }}
        >
          {loading ? <CircularProgress size={24} /> : 'Entrar'}
        </Button>

        {authMode === 'login' && (
          <Button
            fullWidth
            variant="outlined"
            onClick={() => handleSupabaseAuth(true)}
            disabled={loading}
          >
            Criar Conta
          </Button>
        )}

        <Button
          variant="text"
          onClick={() => setAuthMode('demo')}
          disabled={loading}
        >
          Voltar ao Modo Demo
        </Button>
      </Box>
    </Box>
  )

  return (
    <Container maxWidth="sm" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
      <Card sx={{ width: '100%', p: 2 }}>
        <CardContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mb: 3 }}>
            <Avatar sx={{ m: 1, bgcolor: 'primary.main', width: 56, height: 56 }}>
              <HowToVoteIcon sx={{ fontSize: 36 }} />
            </Avatar>
            <Typography component="h1" variant="h5" align="center" gutterBottom>
              Sistema de Pesquisas Eleitorais
            </Typography>
            <Typography variant="body1" align="center" color="textSecondary">
              {authMode === 'demo' 
                ? 'Acesse como administrador ou entrevistador'
                : 'Faça login ou crie sua conta'
              }
            </Typography>
          </Box>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          {authMode === 'demo' ? renderDemoMode() : renderAuthForm()}

          <Box sx={{ mt: 4, textAlign: 'center' }}>
            <Typography variant="body2" color="textSecondary">
              Sistema para coleta e análise de dados eleitorais
            </Typography>
          </Box>
        </CardContent>
      </Card>
    </Container>
  )
}

export default Login
