import { AppBar, Toolbar, Typography, Button, Box } from '@mui/material'
import { Link } from 'react-router-dom'

const Navbar = () => {
  return (
    <AppBar position="static">
      <Toolbar>
        <Typography variant="h6" component={Link} to="/" sx={{ flexGrow: 1, textDecoration: 'none', color: 'inherit' }}>
          Pesquisa Eleitoral
        </Typography>
        <Box>
          <Button color="inherit" component={Link} to="/create-survey">
            Criar Pesquisa
          </Button>
          <Button color="inherit" component={Link} to="/conduct-survey">
            Realizar Pesquisa
          </Button>
          <Button color="inherit" component={Link} to="/analytics">
            Análise
          </Button>
          <Button color="inherit" component={Link} to="/reports">
            Relatórios
          </Button>
        </Box>
      </Toolbar>
    </AppBar>
  )
}

export default Navbar
