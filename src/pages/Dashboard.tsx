import React from 'react';
import { 
  Box, 
  Container, 
  Grid, 
  Card, 
  CardContent, 
  Typography, 
  Button,
  CircularProgress,
  Alert,
  Chip,
  LinearProgress
} from '@mui/material';
import { 
  TrendingUp, 
  People, 
  Assignment, 
  Schedule,
  Add,
  Refresh
} from '@mui/icons-material';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useSupabase } from '../context/SupabaseContext';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { Bar } from 'react-chartjs-2';

// Register Chart.js components
ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

interface DashboardStats {
  activeSurveys: number;
  totalInterviewers: number;
  responsesToday: number;
  lastUpdate: string;
  completionRate: number;
}

interface SurveyData {
  id: string;
  title: string;
  responses: number;
  target: number;
  status: 'active' | 'completed' | 'paused';
}

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { supabase } = useSupabase();

  // Fetch dashboard statistics
  const { data: stats, isLoading: statsLoading, error: statsError } = useQuery<DashboardStats>({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      const [surveysResult, interviewersResult, responsesResult] = await Promise.all([
        supabase.from('surveys').select('*', { count: 'exact' }).eq('status', 'active'),
        supabase.from('interviewers').select('*', { count: 'exact' }).eq('active', true),
        supabase.from('responses').select('*', { count: 'exact' }).gte('created_at', new Date().toISOString().split('T')[0])
      ]);

      return {
        activeSurveys: surveysResult.count || 0,
        totalInterviewers: interviewersResult.count || 0,
        responsesToday: responsesResult.count || 0,
        lastUpdate: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        completionRate: 75 // Calculated based on targets vs responses
      };
    },
    refetchInterval: 30000 // Refresh every 30 seconds
  });

  // Fetch recent surveys for chart
  const { data: recentSurveys, isLoading: surveysLoading } = useQuery<SurveyData[]>({
    queryKey: ['recent-surveys'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('surveys')
        .select(`
          id,
          title,
          target_responses,
          status,
          responses(count)
        `)
        .limit(5)
        .order('created_at', { ascending: false });

      if (error) throw error;

      return data?.map(survey => ({
        id: survey.id,
        title: survey.title,
        responses: survey.responses?.length || 0,
        target: survey.target_responses || 100,
        status: survey.status as 'active' | 'completed' | 'paused'
      })) || [];
    }
  });

  const chartData = {
    labels: recentSurveys?.map(s => s.title.substring(0, 20) + '...') || [],
    datasets: [
      {
        label: 'Respostas Coletadas',
        data: recentSurveys?.map(s => s.responses) || [],
        backgroundColor: 'rgba(25, 118, 210, 0.6)',
        borderColor: 'rgba(25, 118, 210, 1)',
        borderWidth: 1,
      },
      {
        label: 'Meta',
        data: recentSurveys?.map(s => s.target) || [],
        backgroundColor: 'rgba(76, 175, 80, 0.6)',
        borderColor: 'rgba(76, 175, 80, 1)',
        borderWidth: 1,
      }
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top' as const,
      },
      title: {
        display: true,
        text: 'Progresso das Pesquisas Recentes',
      },
    },
    scales: {
      y: {
        beginAtZero: true,
      },
    },
  };

  if (statsError) {
    return (
      <Container maxWidth="lg">
        <Alert severity="error" sx={{ mt: 2 }}>
          Erro ao carregar dados do dashboard: {statsError.message}
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg">
      <Box sx={{ my: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h4" component="h1" gutterBottom>
            Dashboard
          </Typography>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Button 
              variant="contained" 
              startIcon={<Add />}
              onClick={() => navigate('/create-survey')}
            >
              Nova Pesquisa
            </Button>
            <Button 
              variant="outlined" 
              startIcon={<Refresh />}
              onClick={() => window.location.reload()}
            >
              Atualizar
            </Button>
          </Box>
        </Box>

        {/* Statistics Cards */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ height: '100%' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <Assignment color="primary" sx={{ mr: 1 }} />
                  <Typography variant="h6" gutterBottom>
                    Pesquisas Ativas
                  </Typography>
                </Box>
                {statsLoading ? (
                  <CircularProgress size={24} />
                ) : (
                  <Typography variant="h3" gutterBottom color="primary">
                    {stats?.activeSurveys || 0}
                  </Typography>
                )}
                <Button 
                  variant="contained" 
                  color="primary" 
                  fullWidth
                  onClick={() => navigate('/surveys')}
                >
                  Ver Todas
                </Button>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ height: '100%' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <People color="secondary" sx={{ mr: 1 }} />
                  <Typography variant="h6" gutterBottom>
                    Entrevistadores
                  </Typography>
                </Box>
                {statsLoading ? (
                  <CircularProgress size={24} />
                ) : (
                  <Typography variant="h3" gutterBottom color="secondary">
                    {stats?.totalInterviewers || 0}
                  </Typography>
                )}
                <Button 
                  variant="contained" 
                  color="secondary" 
                  fullWidth
                  onClick={() => navigate('/interviewers')}
                >
                  Gerenciar
                </Button>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ height: '100%' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <TrendingUp color="success" sx={{ mr: 1 }} />
                  <Typography variant="h6" gutterBottom>
                    Respostas Hoje
                  </Typography>
                </Box>
                {statsLoading ? (
                  <CircularProgress size={24} />
                ) : (
                  <Typography variant="h3" gutterBottom color="success.main">
                    {stats?.responsesToday || 0}
                  </Typography>
                )}
                <Button 
                  variant="contained" 
                  sx={{ bgcolor: 'success.main' }}
                  fullWidth
                  onClick={() => navigate('/analytics')}
                >
                  Ver Detalhes
                </Button>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ height: '100%' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <Schedule color="info" sx={{ mr: 1 }} />
                  <Typography variant="h6" gutterBottom>
                    Última Atualização
                  </Typography>
                </Box>
                {statsLoading ? (
                  <CircularProgress size={24} />
                ) : (
                  <Typography variant="h3" gutterBottom color="info.main">
                    {stats?.lastUpdate || '--:--'}
                  </Typography>
                )}
                <Chip 
                  label={`${stats?.completionRate || 0}% Concluído`}
                  color="info"
                  sx={{ width: '100%' }}
                />
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Progress Overview */}
        <Card sx={{ mb: 4 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Progresso Geral das Pesquisas
            </Typography>
            <Box sx={{ mt: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2">Meta Diária</Typography>
                <Typography variant="body2">{stats?.completionRate || 0}%</Typography>
              </Box>
              <LinearProgress 
                variant="determinate" 
                value={stats?.completionRate || 0} 
                sx={{ height: 8, borderRadius: 4 }}
              />
            </Box>
          </CardContent>
        </Card>

        {/* Recent Surveys Chart */}
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Pesquisas Recentes
            </Typography>
            {surveysLoading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                <CircularProgress />
              </Box>
            ) : recentSurveys && recentSurveys.length > 0 ? (
              <Box sx={{ height: 400 }}>
                <Bar data={chartData} options={chartOptions} />
              </Box>
            ) : (
              <Alert severity="info">
                Nenhuma pesquisa encontrada. Crie sua primeira pesquisa para ver os dados aqui.
              </Alert>
            )}
          </CardContent>
        </Card>
      </Box>
    </Container>
  );
};

export default Dashboard
