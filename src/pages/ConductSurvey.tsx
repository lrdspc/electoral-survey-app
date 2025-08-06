import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Typography,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Radio,
  RadioGroup,
  FormControlLabel,
  Slider,
  CircularProgress,
  Alert,
  Paper,
  Card,
  CardContent,
  LinearProgress,
  Stepper,
  Step,
  StepLabel,
  IconButton,
  Snackbar,
  Chip,
  Grid
} from '@mui/material';
import {
  ArrowBack,
  ArrowForward,
  Save,
  LocationOn,
  Person,
  Check,
  Warning
} from '@mui/icons-material';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSupabase } from '../context/SupabaseContext';
import { Database } from '../types/supabase';

type Survey = Database['public']['Tables']['surveys']['Row'];
type Question = Database['public']['Tables']['questions']['Row'];
type Response = Database['public']['Tables']['responses']['Insert'];

interface SurveyWithQuestions extends Survey {
  questions: Question[];
}

interface ResponseData {
  questionId: string;
  value: string | number;
}

const ConductSurvey: React.FC = () => {
  const { surveyId } = useParams<{ surveyId: string }>();
  const navigate = useNavigate();
  const { supabase } = useSupabase();
  const queryClient = useQueryClient();
  
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [responses, setResponses] = useState<Record<string, string | number>>({});
  const [interviewerInfo, setInterviewerInfo] = useState({
    name: '',
    location: '',
    notes: ''
  });
  const [notification, setNotification] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'warning' | 'info';
  }>({ open: false, message: '', severity: 'info' });

  // Fetch survey with questions
  const { data: survey, isLoading, error } = useQuery<SurveyWithQuestions>({
    queryKey: ['survey', surveyId],
    queryFn: async () => {
      if (!surveyId) throw new Error('Survey ID is required');
      
      const { data: surveyData, error: surveyError } = await supabase
        .from('surveys')
        .select('*')
        .eq('id', surveyId)
        .single();

      if (surveyError) throw surveyError;
      if (!surveyData) throw new Error('Survey not found');

      const { data: questionsData, error: questionsError } = await supabase
        .from('questions')
        .select('*')
        .eq('survey_id', surveyId)
        .order('order');

      if (questionsError) throw questionsError;

      return {
        ...surveyData,
        questions: questionsData || []
      };
    },
    enabled: !!surveyId
  });

  // Submit responses mutation
  const submitResponsesMutation = useMutation({
    mutationFn: async () => {
      if (!survey || !surveyId) throw new Error('Survey data missing');
      
      const responseData: Response = {
        survey_id: surveyId,
        interviewer_name: interviewerInfo.name,
        location: interviewerInfo.location,
        answers: responses,
        notes: interviewerInfo.notes,
        created_at: new Date().toISOString()
      };

      const { error } = await supabase
        .from('responses')
        .insert(responseData);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      setNotification({
        open: true,
        message: 'Respostas enviadas com sucesso!',
        severity: 'success'
      });
      setTimeout(() => {
        navigate('/dashboard');
      }, 2000);
    },
    onError: (error: any) => {
      setNotification({
        open: true,
        message: `Erro ao enviar respostas: ${error.message}`,
        severity: 'error'
      });
    }
  });

  const handleResponse = (questionId: string, value: string | number) => {
    setResponses({
      ...responses,
      [questionId]: value,
    });
  };

  const handleNextQuestion = () => {
    if (survey && currentQuestionIndex < survey.questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const handleSubmit = () => {
    if (!interviewerInfo.name.trim()) {
      setNotification({
        open: true,
        message: 'Nome do entrevistador é obrigatório',
        severity: 'warning'
      });
      return;
    }

    if (!survey) return;

    const answeredQuestions = Object.keys(responses).length;
    const totalQuestions = survey.questions.length;
        <Box key={question.id} mb={4}>
          <Typography variant="h6" gutterBottom>
            {index + 1}. {question.text}
          </Typography>

          {question.type === 'multiple_choice' && (
            <RadioGroup
              value={responses[question.id] || ''}
              onChange={(e) => handleResponse(question.id, e.target.value)}
            >
              {question.options.map((option, optIndex) => (
                <FormControlLabel
                  key={optIndex}
                  value={option}
                  control={<Radio />}
                  label={option}
                />
              ))}
            </RadioGroup>
          )}

          {question.type === 'scale' && (
            <Box sx={{ width: '100%' }}>
              <Typography gutterBottom>1 - Muito Discordo</Typography>
              <Slider
                value={responses[question.id] || 3}
                onChange={(e, value) => handleResponse(question.id, value)}
                min={1}
                max={5}
                marks
                valueLabelDisplay="auto"
              />
              <Typography>5 - Muito Concordo</Typography>
            </Box>
          )}

          {question.type === 'open_ended' && (
            <TextField
              fullWidth
              multiline
              rows={4}
              value={responses[question.id] || ''}
              onChange={(e) => handleResponse(question.id, e.target.value)}
              placeholder="Digite sua resposta..."
            />
          )}
        </Box>
      ))}

      <Box display="flex" justifyContent="space-between" mt={4}>
        <Button variant="outlined" onClick={() => window.history.back()}>
          Voltar
        </Button>
        <Button
          variant="contained"
          color="primary"
          onClick={handleSubmit}
          disabled={Object.keys(responses).length !== survey.questions.length}
        >
          Enviar Resposta
        </Button>
      </Box>
    </Container>
  );
};

export default ConductSurvey;
