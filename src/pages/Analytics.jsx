import React, { useState, useEffect } from 'react';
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
} from '@mui/material';
import { Bar, Line, Pie } from 'react-chartjs-2';
import { useFirebase } from '../context/FirebaseContext';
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
} from 'chart.js';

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
);

const Analytics = () => {
  const { firebase } = useFirebase();
  const [activeTab, setActiveTab] = useState(0);
  const [surveys, setSurveys] = useState([]);
  const [selectedSurvey, setSelectedSurvey] = useState(null);
  const [responses, setResponses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchSurveys = async () => {
      try {
        const surveysRef = firebase.firestore().collection('surveys');
        const snapshot = await surveysRef.get();
        const surveysData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setSurveys(surveysData);
      } catch (err) {
        setError('Erro ao carregar pesquisas');
      }
    };

    fetchSurveys();
  }, [firebase]);

  useEffect(() => {
    if (selectedSurvey) {
      fetchResponses();
    }
  }, [selectedSurvey, firebase]);

  const fetchResponses = async () => {
    try {
      setLoading(true);
      const responsesRef = firebase.firestore()
        .collection('responses')
        .where('surveyId', '==', selectedSurvey.id);
      const snapshot = await responsesRef.get();
      const responsesData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setResponses(responsesData);
    } catch (err) {
      setError('Erro ao carregar respostas');
    } finally {
      setLoading(false);
    }
  };

  const generateCharts = () => {
    if (!selectedSurvey || !responses.length) return null;

    const charts = selectedSurvey.questions.map((question, index) => {
      switch (question.type) {
        case 'multiple_choice':
          const options = question.options;
          const counts = options.map(option => {
            const count = responses.filter(r => r.responses[question.id] === option).length;
            return { option, count };
          });
          return (
            <Grid item xs={12} md={6} key={index}>
              <Paper sx={{ p: 2, mb: 2 }}>
                <Typography variant="h6" gutterBottom>
                  {question.text}
                </Typography>
                <Pie
                  data={{
                    labels: counts.map(c => c.option),
                    datasets: [{
                      data: counts.map(c => c.count),
                      backgroundColor: [
                        '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF'
                      ]
                    }]
                  }}
                  options={{
                    responsive: true,
                    plugins: {
                      legend: {
                        position: 'top',
                      },
                      title: {
                        display: true,
                        text: 'Distribuição de Respostas'
                      }
                    }
                  }}
                />
              </Paper>
            </Grid>
          );

        case 'scale':
          const scaleCounts = Array(5).fill(0);
          responses.forEach(r => {
            const value = r.responses[question.id];
            if (value) scaleCounts[value - 1]++;
          });
          return (
            <Grid item xs={12} md={6} key={index}>
              <Paper sx={{ p: 2, mb: 2 }}>
                <Typography variant="h6" gutterBottom>
                  {question.text}
                </Typography>
                <Bar
                  data={{
                    labels: ['1', '2', '3', '4', '5'],
                    datasets: [{
                      label: 'Respostas',
                      data: scaleCounts,
                      backgroundColor: '#36A2EB',
                      borderColor: '#36A2EB',
                      borderWidth: 1
                    }]
                  }}
                  options={{
                    responsive: true,
                    scales: {
                      y: {
                        beginAtZero: true
                      }
                    }
                  }}
                />
              </Paper>
            </Grid>
          );

        case 'open_ended':
          const openResponses = responses
            .filter(r => r.responses[question.id])
            .map(r => r.responses[question.id]);
          return (
            <Grid item xs={12} key={index}>
              <Paper sx={{ p: 2, mb: 2 }}>
                <Typography variant="h6" gutterBottom>
                  {question.text}
                </Typography>
                <Typography variant="body1">
                  Total de respostas: {openResponses.length}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  Exemplos de respostas:
                </Typography>
                <Box sx={{ maxHeight: '300px', overflow: 'auto' }}>
                  <ul>
                    {openResponses.slice(0, 5).map((response, idx) => (
                      <li key={idx}>
                        {response}
                      </li>
                    ))}
                  </ul>
                </Box>
              </Paper>
            </Grid>
          );

        default:
          return null;
      }
    });

    return charts;
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="50vh">
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box p={3}>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4 }}>
      <Paper sx={{ p: 3 }}>
        <Typography variant="h4" gutterBottom>
          Análise de Pesquisas
        </Typography>

        <Tabs value={activeTab} onChange={(e, newValue) => setActiveTab(newValue)}>
          <Tab label="Todas as Pesquisas" />
          <Tab label="Análise de Mandato" />
          <Tab label="Tendências" />
        </Tabs>

        {activeTab === 0 && (
          <Box sx={{ mt: 3 }}>
            <Typography variant="h6" gutterBottom>
              Selecione uma pesquisa para análise:
            </Typography>
            <Grid container spacing={2}>
              {surveys.map(survey => (
                <Grid item xs={12} sm={6} md={4} key={survey.id}>
                  <Paper
                    sx={{
                      p: 2,
                      cursor: 'pointer',
                      '&:hover': { bgcolor: 'action.hover' },
                      ...(selectedSurvey?.id === survey.id && {
                        bgcolor: 'primary.light',
                        color: 'primary.contrastText'
                      })
                    }}
                    onClick={() => setSelectedSurvey(survey)}
                  >
                    <Typography variant="h6" gutterBottom>
                      {survey.title}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      {survey.description}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      Total de respostas: {responses.length}
                    </Typography>
                  </Paper>
                </Grid>
              ))}
            </Grid>

            {selectedSurvey && (
              <Box sx={{ mt: 4 }}>
                <Grid container spacing={3}>
                  {generateCharts()}
                </Grid>
              </Box>
            )}
          </Box>
        )}

        {activeTab === 1 && (
          <Box sx={{ mt: 3 }}>
            <Typography variant="h6" gutterBottom>
              Análise de Mandato
            </Typography>
            {/* Add mandate analysis specific components here */}
          </Box>
        )}

        {activeTab === 2 && (
          <Box sx={{ mt: 3 }}>
            <Typography variant="h6" gutterBottom>
              Tendências
            </Typography>
            {/* Add trends analysis components here */}
          </Box>
        )}
      </Paper>
    </Container>
  );
};

export default Analytics;
