import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Paper,
  Grid,
  Alert,
  Snackbar,
  CircularProgress,
  IconButton,
  Divider,
  Chip
} from '@mui/material';
import {
  Add,
  Delete,
  Save,
  Preview,
  ArrowBack
} from '@mui/icons-material';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useSupabase } from '../context/SupabaseContext';

type QuestionType = 'multiple_choice' | 'scale' | 'open' | 'yes_no';
type SurveyType = 'eleitoral' | 'mandato' | 'opiniao';

interface Question {
  text: string;
  type: QuestionType;
  options: string[];
  required: boolean;
}

interface SurveyData {
  title: string;
  description: string;
  type: SurveyType;
  target_responses: number;
  questions: Question[];
  active: boolean;
}

const CreateSurvey: React.FC = () => {
  const navigate = useNavigate();
  const { supabase } = useSupabase();
  const queryClient = useQueryClient();
  
  const [surveyData, setSurveyData] = useState<SurveyData>({
    title: '',
    description: '',
    type: 'eleitoral',
    target_responses: 100,
    questions: [{
      text: '',
      type: 'multiple_choice',
      options: [''],
      required: true
    }],
    active: true
  });

  const [notification, setNotification] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'info';
  }>({ open: false, message: '', severity: 'info' });

  // Mutation for creating survey
  const createSurveyMutation = useMutation({
    mutationFn: async (data: SurveyData) => {
      // First, create the survey
      const { data: survey, error: surveyError } = await supabase
        .from('surveys')
        .insert({
          title: data.title,
          description: data.description,
          type: data.type,
          target_responses: data.target_responses,
          status: data.active ? 'active' : 'draft',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single();

      if (surveyError) throw surveyError;

      // Then, create the questions
      const questionsToInsert = data.questions.map((question, index) => ({
        survey_id: survey.id,
        text: question.text,
        type: question.type,
        options: question.options.filter(opt => opt.trim() !== ''),
        required: question.required,
        order: index + 1
      }));

      const { error: questionsError } = await supabase
        .from('questions')
        .insert(questionsToInsert);

      if (questionsError) throw questionsError;

      return survey;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      queryClient.invalidateQueries({ queryKey: ['recent-surveys'] });
      
      setNotification({
        open: true,
        message: `Pesquisa "${data.title}" criada com sucesso!`,
        severity: 'success'
      });
      
      setTimeout(() => {
        navigate('/dashboard');
      }, 2000);
    },
    onError: (error: any) => {
      setNotification({
        open: true,
        message: `Erro ao criar pesquisa: ${error.message}`,
        severity: 'error'
      });
    }
  });

  const handleInputChange = (field: keyof SurveyData, value: any) => {
    setSurveyData({
      ...surveyData,
      [field]: value
    });
  };

  const addQuestion = () => {
    setSurveyData({
      ...surveyData,
      questions: [
        ...surveyData.questions, 
        { 
          text: '', 
          type: 'multiple_choice', 
          options: [''], 
          required: true 
        }
      ]
    });
  };

  const removeQuestion = (index: number) => {
    if (surveyData.questions.length > 1) {
      const questions = [...surveyData.questions];
      questions.splice(index, 1);
      setSurveyData({ ...surveyData, questions });
    }
  };

  const updateQuestion = (index: number, field: keyof Question, value: any) => {
    const questions = [...surveyData.questions];
    questions[index] = { ...questions[index], [field]: value };
    setSurveyData({ ...surveyData, questions });
  };

  const addOption = (questionIndex: number) => {
    const questions = [...surveyData.questions];
    questions[questionIndex].options.push('');
    setSurveyData({ ...surveyData, questions });
  };

  const removeOption = (questionIndex: number, optionIndex: number) => {
    const questions = [...surveyData.questions];
    if (questions[questionIndex].options.length > 1) {
      questions[questionIndex].options.splice(optionIndex, 1);
      setSurveyData({ ...surveyData, questions });
    }
  };

  const updateOption = (questionIndex: number, optionIndex: number, value: string) => {
    const questions = [...surveyData.questions];
    questions[questionIndex].options[optionIndex] = value;
    setSurveyData({ ...surveyData, questions });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Basic validation
    if (!surveyData.title.trim()) {
      setNotification({
        open: true,
        message: 'Título da pesquisa é obrigatório',
        severity: 'error'
      });
      return;
    }

    const hasEmptyQuestions = surveyData.questions.some(q => !q.text.trim());
    if (hasEmptyQuestions) {
      setNotification({
        open: true,
        message: 'Todas as perguntas devem ter texto',
        severity: 'error'
      });
      return;
    }

    const hasEmptyOptions = surveyData.questions.some(q => 
      q.type === 'multiple_choice' && q.options.some(opt => !opt.trim())
    );
    if (hasEmptyOptions) {
      setNotification({
        open: true,
        message: 'Todas as opções de múltipla escolha devem ser preenchidas',
        severity: 'error'
      });
      return;
    }

    createSurveyMutation.mutate(surveyData);
  };

  const getQuestionTypeLabel = (type: QuestionType): string => {
    const labels: Record<QuestionType, string> = {
      multiple_choice: 'Múltipla Escolha',
      scale: 'Escala de 1 a 10',
      open: 'Resposta Aberta',
      yes_no: 'Sim/Não'
    };
    return labels[type];
  };

  return (
    <Container maxWidth="lg">
      <Box sx={{ my: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
          <IconButton 
            onClick={() => navigate('/dashboard')} 
            sx={{ mr: 2 }}
          >
            <ArrowBack />
          </IconButton>
          <Typography variant="h4" component="h1">
            Criar Nova Pesquisa
          </Typography>
        </Box>

        <Paper sx={{ p: 4 }}>
          <form onSubmit={handleSubmit}>
            <Grid container spacing={3}>
              {/* Basic Survey Information */}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom sx={{ color: 'primary.main' }}>
                  Informações Básicas
                </Typography>
                <Divider sx={{ mb: 2 }} />
              </Grid>
              
              <Grid item xs={12} md={8}>
                <TextField
                  fullWidth
                  label="Título da Pesquisa"
                  value={surveyData.title}
                  onChange={(e) => handleInputChange('title', e.target.value)}
                  required
                  helperText="Dê um nome claro e descritivo para sua pesquisa"
                />
              </Grid>
              
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  type="number"
                  label="Meta de Respostas"
                  value={surveyData.target_responses}
                  onChange={(e) => handleInputChange('target_responses', parseInt(e.target.value) || 100)}
                  inputProps={{ min: 1 }}
                  helperText="Quantas respostas você espera coletar"
                />
              </Grid>
              
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  multiline
                  rows={3}
                  label="Descrição"
                  value={surveyData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  helperText="Descreva o objetivo da pesquisa (opcional)"
                />
              </Grid>
              
              <Grid item xs={12} md={6}>
                <FormControl fullWidth>
                  <InputLabel>Tipo de Pesquisa</InputLabel>
                  <Select
                    value={surveyData.type}
                    onChange={(e) => handleInputChange('type', e.target.value as SurveyType)}
                    label="Tipo de Pesquisa"
                  >
                    <MenuItem value="eleitoral">Eleitoral</MenuItem>
                    <MenuItem value="mandato">Análise de Mandato</MenuItem>
                    <MenuItem value="opiniao">Opinião Pública</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              {/* Questions Section */}
              <Grid item xs={12} sx={{ mt: 3 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="h6" sx={{ color: 'primary.main' }}>
                    Perguntas ({surveyData.questions.length})
                  </Typography>
                  <Button
                    variant="outlined"
                    startIcon={<Add />}
                    onClick={addQuestion}
                  >
                    Adicionar Pergunta
                  </Button>
                </Box>
                <Divider sx={{ mt: 1, mb: 2 }} />
              </Grid>

              {surveyData.questions.map((question, index) => (
                <Grid item xs={12} key={index}>
                  <Paper sx={{ p: 3, position: 'relative', border: 1, borderColor: 'divider' }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                      <Chip 
                        label={`Pergunta ${index + 1}`} 
                        color="primary" 
                        variant="outlined" 
                      />
                      {surveyData.questions.length > 1 && (
                        <IconButton
                          onClick={() => removeQuestion(index)}
                          color="error"
                          size="small"
                        >
                          <Delete />
                        </IconButton>
                      )}
                    </Box>
                    
                    <Grid container spacing={2}>
                      <Grid item xs={12} md={8}>
                        <TextField
                          fullWidth
                          label="Texto da Pergunta"
                          value={question.text}
                          onChange={(e) => updateQuestion(index, 'text', e.target.value)}
                          required
                          multiline
                          rows={2}
                        />
                      </Grid>
                      
                      <Grid item xs={12} md={4}>
                        <FormControl fullWidth>
                          <InputLabel>Tipo de Resposta</InputLabel>
                          <Select
                            value={question.type}
                            onChange={(e) => updateQuestion(index, 'type', e.target.value as QuestionType)}
                            label="Tipo de Resposta"
                          >
                            <MenuItem value="multiple_choice">Múltipla Escolha</MenuItem>
                            <MenuItem value="scale">Escala de 1 a 10</MenuItem>
                            <MenuItem value="yes_no">Sim/Não</MenuItem>
                            <MenuItem value="open">Resposta Aberta</MenuItem>
                          </Select>
                        </FormControl>
                      </Grid>
                      
                      {question.type === 'multiple_choice' && (
                        <Grid item xs={12}>
                          <Box sx={{ mt: 1 }}>
                            <Typography variant="body2" sx={{ mb: 2, fontWeight: 500 }}>
                              Opções de Resposta:
                            </Typography>
                            {question.options.map((option, optIndex) => (
                              <Box key={optIndex} sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                                <TextField
                                  fullWidth
                                  label={`Opção ${optIndex + 1}`}
                                  value={option}
                                  onChange={(e) => updateOption(index, optIndex, e.target.value)}
                                  size="small"
                                />
                                {question.options.length > 1 && (
                                  <IconButton
                                    onClick={() => removeOption(index, optIndex)}
                                    color="error"
                                    size="small"
                                    sx={{ ml: 1 }}
                                  >
                                    <Delete />
                                  </IconButton>
                                )}
                              </Box>
                            ))}
                            <Button
                              variant="text"
                              startIcon={<Add />}
                              onClick={() => addOption(index)}
                              size="small"
                              sx={{ mt: 1 }}
                            >
                              Adicionar Opção
                            </Button>
                          </Box>
                        </Grid>
                      )}
                      
                      {question.type === 'scale' && (
                        <Grid item xs={12}>
                          <Alert severity="info" sx={{ mt: 1 }}>
                            Esta pergunta permitirá respostas em escala de 1 a 10
                          </Alert>
                        </Grid>
                      )}
                      
                      {question.type === 'yes_no' && (
                        <Grid item xs={12}>
                          <Alert severity="info" sx={{ mt: 1 }}>
                            Esta pergunta terá opções "Sim" e "Não" automaticamente
                          </Alert>
                        </Grid>
                      )}
                      
                      {question.type === 'open' && (
                        <Grid item xs={12}>
                          <Alert severity="info" sx={{ mt: 1 }}>
                            Esta pergunta permitirá respostas abertas de texto
                          </Alert>
                        </Grid>
                      )}
                    </Grid>
                  </Paper>
                </Grid>
              ))}

              {/* Action Buttons */}
              <Grid item xs={12} sx={{ mt: 4 }}>
                <Divider sx={{ mb: 3 }} />
                <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
                  <Button
                    variant="outlined"
                    onClick={() => navigate('/dashboard')}
                    disabled={createSurveyMutation.isPending}
                  >
                    Cancelar
                  </Button>
                  <Button
                    variant="outlined"
                    startIcon={<Save />}
                    onClick={() => {
                      setSurveyData({ ...surveyData, active: false });
                      setTimeout(() => handleSubmit({ preventDefault: () => {} } as React.FormEvent), 100);
                    }}
                    disabled={createSurveyMutation.isPending}
                  >
                    Salvar Rascunho
                  </Button>
                  <Button
                    variant="contained"
                    color="primary"
                    type="submit"
                    startIcon={createSurveyMutation.isPending ? <CircularProgress size={20} /> : <Preview />}
                    disabled={createSurveyMutation.isPending}
                  >
                    {createSurveyMutation.isPending ? 'Criando...' : 'Criar e Ativar Pesquisa'}
                  </Button>
                </Box>
              </Grid>
            </Grid>
          </form>
        </Paper>
      </Box>
      
      {/* Notification Snackbar */}
      <Snackbar
        open={notification.open}
        autoHideDuration={6000}
        onClose={() => setNotification({ ...notification, open: false })}
      >
        <Alert 
          onClose={() => setNotification({ ...notification, open: false })} 
          severity={notification.severity}
          sx={{ width: '100%' }}
        >
          {notification.message}
        </Alert>
      </Snackbar>
    </Container>
  );
}

export default CreateSurvey
