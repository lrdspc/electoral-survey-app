import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  CardActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
} from '@mui/material';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

const Reports = () => {
  const [reports, setReports] = useState([
    { id: 1, title: 'Pesquisa Eleitoral - Janeiro 2025', date: '2025-01-15', type: 'eleitoral', status: 'Concluído' },
    { id: 2, title: 'Avaliação de Mandato - Prefeitura', date: '2025-02-20', type: 'mandato', status: 'Concluído' },
    { id: 3, title: 'Pesquisa de Opinião Pública', date: '2025-03-10', type: 'opiniao', status: 'Em Andamento' },
  ]);
  
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  
  const handleGenerateReport = () => {
    // Logic to generate a new report
    alert('Relatório gerado com sucesso!');
  };
  
  const handleViewReport = (report) => {
    setSelectedReport(report);
    setOpenDialog(true);
  };
  
  const handleExportPDF = () => {
    const doc = new jsPDF();
    doc.text(`Relatório: ${selectedReport.title}`, 10, 10);
    doc.text(`Data: ${selectedReport.date}`, 10, 20);
    doc.text(`Tipo: ${selectedReport.type}`, 10, 30);
    doc.text(`Status: ${selectedReport.status}`, 10, 40);
    doc.save(`${selectedReport.title}.pdf`);
  };
  
  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedReport(null);
  };
  
  return (
    <Container maxWidth="lg" sx={{ mt: 4 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">Relatórios</Typography>
        <Button variant="contained" color="primary" onClick={handleGenerateReport}>
          Gerar Novo Relatório
        </Button>
      </Box>
      
      <Grid container spacing={3}>
        {reports.map((report) => (
          <Grid item xs={12} sm={6} md={4} key={report.id}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  {report.title}
                </Typography>
                <Typography color="textSecondary" gutterBottom>
                  Data: {report.date}
                </Typography>
                <Typography color="textSecondary" gutterBottom>
                  Tipo: {report.type}
                </Typography>
                <Typography color="textSecondary">
                  Status: {report.status}
                </Typography>
              </CardContent>
              <CardActions>
                <Button size="small" onClick={() => handleViewReport(report)}>
                  Visualizar
                </Button>
                <Button size="small" color="primary">
                  Exportar
                </Button>
              </CardActions>
            </Card>
          </Grid>
        ))}
      </Grid>
      
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="md" fullWidth>
        <DialogTitle>{selectedReport?.title}</DialogTitle>
        <DialogContent>
          {selectedReport && (
            <Box>
              <Typography variant="h6" gutterBottom>
                Detalhes do Relatório
              </Typography>
              <TableContainer component={Paper}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Propriedade</TableCell>
                      <TableCell>Valor</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    <TableRow>
                      <TableCell>Data</TableCell>
                      <TableCell>{selectedReport.date}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>Tipo</TableCell>
                      <TableCell>{selectedReport.type}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>Status</TableCell>
                      <TableCell>{selectedReport.status}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>Total de Respostas</TableCell>
                      <TableCell>1,250</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>Taxa de Resposta</TableCell>
                      <TableCell>78%</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
              
              <Box mt={3}>
                <Typography variant="h6" gutterBottom>
                  Resumo
                </Typography>
                <Typography paragraph>
                  Este relatório apresenta os resultados da pesquisa eleitoral realizada em janeiro de 2025. 
                  Foram coletadas 1.250 respostas válidas em um período de 15 dias. A margem de erro é de ±2.8% 
                  com um nível de confiança de 95%.
                </Typography>
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Fechar</Button>
          <Button onClick={handleExportPDF} variant="contained" color="primary">
            Exportar PDF
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Reports;
