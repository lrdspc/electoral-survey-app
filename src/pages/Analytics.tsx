import React, { useState } from 'react'
import {
  Box,
  Container,
  Typography,
  Grid,
  Paper,
  Tabs,
  Tab,
  CircularProgress,
  Alert,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Card,
  CardContent,
  Chip,
} from '@mui/material'
import { Bar, Line, Pie, Doughnut } from 'react-chartjs-2'
import { useQuery } from '@tanstack/react-query'
import { useSupabase } from '../context/SupabaseContext'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Legend,
  Title,
  Tooltip,
  Filler,
} from 'chart.js'

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Legend,
  Title,
  Tooltip,
  Filler
)

// Types
interface Survey {
  id: string
  title: string
  description: string
  questions: Question[]
  created_at: string
  status: 'draft' | 'active' | 'closed'
}

interface Question {
  id: string
  text: string
  type: 'multiple_choice' | 'scale' | 'yes_no' | 'open_ended'
  options?: string[]
  required: boolean
}

interface Response {
  id: string
  survey_id: string
  responses: Record<string, any>
  interviewer_info: {
    name: string
    location: string
  }
  created_at: string
}

interface ChartData {
  labels: string[]
  datasets: Array<{
    label?: string
    data: number[]
    backgroundColor: string | string[]
    borderColor?: string | string[]
    borderWidth?: number
  }>
}

const Analytics: React.FC = () => {
  const { supabase } = useSupabase()
  const [activeTab, setActiveTab] = useState(0)
  const [selectedSurveyId, setSelectedSurveyId] = useState<string>('')

  // Fetch surveys
  const { data: surveys = [], isLoading: surveysLoading, error: surveysError } = useQuery({
    queryKey: ['surveys'],
    queryFn: async (): Promise<Survey[]> => {
      const { data, error } = await supabase
        .from('surveys')
        .select('*')
        .order('created_at', { ascending: false })
      
      if (error) throw error
      return data || []
    }
  })

  // Fetch responses for selected survey
  const { data: responses = [], isLoading: responsesLoading } = useQuery({
    queryKey: ['responses', selectedSurveyId],
    queryFn: async (): Promise<Response[]> => {
      if (!selectedSurveyId) return []
      
      const { data, error } = await supabase
        .from('responses')
        .select('*')
        .eq('survey_id', selectedSurveyId)
        .order('created_at', { ascending: false })
      
      if (error) throw error
      return data || []
    },
    enabled: !!selectedSurveyId
  })

  const selectedSurvey = surveys.find(s => s.id === selectedSurveyId)

  // Generate analytics data for charts
  const generateChartData = (question: Question): ChartData | null => {
    if (!responses.length) return null

    switch (question.type) {
      case 'multiple_choice':
        const options = question.options || []
        const counts = options.map(option => {
          const count = responses.filter(r => r.responses[question.id] === option).length
          return count
        })
        
        return {
          labels: options,
          datasets: [{
            data: counts,
            backgroundColor: [
              '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF',
              '#FF9F40', '#FF6384', '#C9CBCF', '#4BC0C0', '#FF6384'
            ]
          }]
        }

      case 'scale':
        const scaleCounts = Array(5).fill(0)
        responses.forEach(r => {
          const value = r.responses[question.id]
          if (value && value >= 1 && value <= 5) {
            scaleCounts[value - 1]++
          }
        })
        
        return {
          labels: ['1', '2', '3', '4', '5'],
          datasets: [{
            label: 'Número de Respostas',
            data: scaleCounts,
            backgroundColor: '#36A2EB',
            borderColor: '#36A2EB',
            borderWidth: 1
          }]
        }

      case 'yes_no':
        const yesCount = responses.filter(r => r.responses[question.id] === 'sim').length
        const noCount = responses.filter(r => r.responses[question.id] === 'não').length
        
        return {
          labels: ['Sim', 'Não'],
          datasets: [{
            data: [yesCount, noCount],
            backgroundColor: ['#4CAF50', '#F44336']
          }]
        }

      default:
        return null
    }
  }

  // Generate charts for each question
  const generateCharts = () => {
    if (!selectedSurvey || !responses.length) return null

    return selectedSurvey.questions.map((question, index) => {
      const chartData = generateChartData(question)
      
      if (!chartData) {
        // Handle open-ended questions
        if (question.type === 'open_ended') {
          const openResponses = responses
            .filter(r => r.responses[question.id])
            .map(r => r.responses[question.id])
          
          return (
            <Grid item xs={12} key={index}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    {question.text}
                  </Typography>
                  <Typography variant="body1" color="primary" gutterBottom>
                    Total de respostas: {openResponses.length}
                  </Typography>
                  <Typography variant="body2" color="textSecondary" gutterBottom>
                    Exemplos de respostas:
                  </Typography>
                  <Box sx={{ maxHeight: 300, overflow: 'auto' }}>
                    {openResponses.slice(0, 10).map((response, idx) => (
                      <Chip
                        key={idx}
                        label={response}
                        variant="outlined"
                        size="small"
                        sx={{ m: 0.5 }}
                      />
                    ))}
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          )
        }
        return null
      }

      return (
        <Grid item xs={12} md={6} key={index}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                {question.text}
              </Typography>
              <Box sx={{ height: 300 }}>
                {question.type === 'scale' ? (
                  <Bar
                    data={chartData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      scales: {
                        y: {
                          beginAtZero: true,
                          ticks: {
                            stepSize: 1
                          }
                        }
                      },
                      plugins: {
                        legend: {
                          display: false
                        },
                        title: {
                          display: true,
                          text: 'Distribuição por Escala'
                        }
                      }
                    }}
                  />
                ) : (
                  <Doughnut
                    data={chartData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: {
                        legend: {
                          position: 'bottom' as const,
                        },
                        title: {
                          display: true,
                          text: 'Distribuição de Respostas'
                        }
                      }
                    }}
                  />
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      )
    })
  }

  // Summary statistics
  const getSummaryStats = () => {
    if (!selectedSurvey || !responses.length) return null

    const totalResponses = responses.length
    const questionsCount = selectedSurvey.questions.length
    const avgResponseTime = responses.reduce((acc, r) => {
      const created = new Date(r.created_at)
      return acc + created.getTime()
    }, 0) / responses.length

    return {
      totalResponses,
      questionsCount,
      lastResponse: responses[0]?.created_at || '',
      locations: [...new Set(responses.map(r => r.interviewer_info.location))],
    }
  }

  const summaryStats = getSummaryStats()

  if (surveysError) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4 }}>
        <Alert severity="error">
          Erro ao carregar pesquisas: {surveysError.message}
        </Alert>
      </Container>
    )
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Paper sx={{ p: 3 }}>
        <Typography variant="h4" gutterBottom color="primary">
          📊 Análise de Pesquisas
        </Typography>

        <Tabs 
          value={activeTab} 
          onChange={(e, newValue) => setActiveTab(newValue)}
          sx={{ mb: 3 }}
        >
          <Tab label="Dashboard Geral" />
          <Tab label="Análise por Pesquisa" />
          <Tab label="Tendências" />
        </Tabs>

        {/* Tab 0: Dashboard Geral */}
        {activeTab === 0 && (
          <Box>
            <Grid container spacing={3}>
              <Grid item xs={12} sm={6} md={3}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" color="primary">
                      Total de Pesquisas
                    </Typography>
                    <Typography variant="h3">
                      {surveys.length}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              
              <Grid item xs={12} sm={6} md={3}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" color="secondary">
                      Pesquisas Ativas
                    </Typography>
                    <Typography variant="h3">
                      {surveys.filter(s => s.status === 'active').length}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} sm={6} md={3}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" color="success.main">
                      Total de Respostas
                    </Typography>
                    <Typography variant="h3">
                      {responses.length}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} sm={6} md={3}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" color="warning.main">
                      Rascunhos
                    </Typography>
                    <Typography variant="h3">
                      {surveys.filter(s => s.status === 'draft').length}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>

            <Box sx={{ mt: 4 }}>
              <Typography variant="h6" gutterBottom>
                Pesquisas Recentes
              </Typography>
              <Grid container spacing={2}>
                {surveys.slice(0, 3).map(survey => (
                  <Grid item xs={12} md={4} key={survey.id}>
                    <Card>
                      <CardContent>
                        <Typography variant="h6" gutterBottom>
                          {survey.title}
                        </Typography>
                        <Typography variant="body2" color="textSecondary" gutterBottom>
                          {survey.description}
                        </Typography>
                        <Chip 
                          label={survey.status} 
                          color={survey.status === 'active' ? 'success' : 'default'}
                          size="small"
                        />
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </Box>
          </Box>
        )}

        {/* Tab 1: Análise por Pesquisa */}
        {activeTab === 1 && (
          <Box>
            <FormControl fullWidth sx={{ mb: 3 }}>
              <InputLabel>Selecione uma pesquisa</InputLabel>
              <Select
                value={selectedSurveyId}
                onChange={(e) => setSelectedSurveyId(e.target.value)}
                label="Selecione uma pesquisa"
              >
                {surveys.map(survey => (
                  <MenuItem key={survey.id} value={survey.id}>
                    {survey.title}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {selectedSurvey && summaryStats && (
              <>
                <Grid container spacing={2} sx={{ mb: 4 }}>
                  <Grid item xs={12} sm={6} md={3}>
                    <Card>
                      <CardContent>
                        <Typography variant="h6">Total de Respostas</Typography>
                        <Typography variant="h4" color="primary">
                          {summaryStats.totalResponses}
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                  
                  <Grid item xs={12} sm={6} md={3}>
                    <Card>
                      <CardContent>
                        <Typography variant="h6">Perguntas</Typography>
                        <Typography variant="h4" color="secondary">
                          {summaryStats.questionsCount}
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>

                  <Grid item xs={12} sm={6} md={3}>
                    <Card>
                      <CardContent>
                        <Typography variant="h6">Localizações</Typography>
                        <Typography variant="h4" color="success.main">
                          {summaryStats.locations.length}
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>

                  <Grid item xs={12} sm={6} md={3}>
                    <Card>
                      <CardContent>
                        <Typography variant="h6">Status</Typography>
                        <Chip 
                          label={selectedSurvey.status}
                          color={selectedSurvey.status === 'active' ? 'success' : 'default'}
                        />
                      </CardContent>
                    </Card>
                  </Grid>
                </Grid>

                {responsesLoading ? (
                  <Box display="flex" justifyContent="center" py={4}>
                    <CircularProgress />
                  </Box>
                ) : (
                  <Grid container spacing={3}>
                    {generateCharts()}
                  </Grid>
                )}
              </>
            )}
          </Box>
        )}

        {/* Tab 2: Tendências */}
        {activeTab === 2 && (
          <Box>
            <Typography variant="h6" gutterBottom>
              📈 Análise de Tendências
            </Typography>
            <Alert severity="info">
              Esta seção mostrará tendências temporais e análises avançadas quando houver mais dados históricos.
            </Alert>
            
            <Grid container spacing={3} sx={{ mt: 2 }}>
              <Grid item xs={12}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Funcionalidades Futuras
                    </Typography>
                    <ul>
                      <li>Gráficos de tendência temporal</li>
                      <li>Comparação entre pesquisas</li>
                      <li>Análise de sentimento (para respostas abertas)</li>
                      <li>Relatórios automatizados</li>
                      <li>Exportação de dados</li>
                    </ul>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </Box>
        )}
      </Paper>
    </Container>
  )
}

export default Analytics
