import { useState } from 'react';
import { Link as RouterLink, Outlet, useLocation } from 'react-router-dom';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { paletteTokens } from '../theme';
import { BrandLogo } from './BrandLogo';

function getNavItems({ isAuthenticated, isAdmin }) {
  if (!isAuthenticated) {
    return {
      primary: [
        { label: 'Início', to: '/' },
        { label: 'Animais', to: '/animais' },
        { label: 'Histórias', to: '/historias' },
      ],
      actions: [
        { label: 'Entrar', to: '/entrar', variant: 'text' },
        { label: 'Criar conta', to: '/cadastro', variant: 'contained' },
      ],
    };
  }

  if (isAdmin) {
    return {
      primary: [
        { label: 'Pedidos', to: '/admin/pedidos' },
        { label: 'Animais', to: '/admin/animais' },
        { label: 'Histórias', to: '/historias' },
        { label: 'Perfil', to: '/perfil' },
      ],
      actions: [],
    };
  }

  return {
    primary: [
      { label: 'Animais', to: '/animais' },
      { label: 'Meus pedidos', to: '/meus-pedidos' },
      { label: 'Histórias', to: '/historias' },
      { label: 'Perfil', to: '/perfil' },
    ],
    actions: [],
  };
}

export function Layout() {
  const { isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const nav = getNavItems({ isAuthenticated, isAdmin });
  const mobileItems = [...nav.primary, ...nav.actions];

  const isActive = (to) => {
    if (to === '/') return location.pathname === '/';
    return location.pathname === to || location.pathname.startsWith(`${to}/`);
  };

  return (
    <Box sx={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          backgroundColor: 'rgba(250, 246, 240, 0.92)',
          backdropFilter: 'blur(10px)',
          borderBottom: `1px solid ${paletteTokens.border}`,
          color: paletteTokens.ink,
        }}
      >
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ minHeight: { xs: 64, md: 74 }, justifyContent: 'space-between', gap: 2 }}>
            <Box
              component={RouterLink}
              to="/"
              sx={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
            >
              <BrandLogo />
            </Box>

            <Stack
              direction="row"
              spacing={0.5}
              component="nav"
              aria-label="Navegação principal"
              sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center' }}
            >
              {nav.primary.map((item) => {
                const active = isActive(item.to);
                return (
                  <Button
                    key={item.to}
                    component={RouterLink}
                    to={item.to}
                    color="inherit"
                    sx={{
                      px: 2,
                      py: 1,
                      fontWeight: active ? 700 : 500,
                      color: active ? paletteTokens.terracottaDark : paletteTokens.ink,
                      backgroundColor: active ? paletteTokens.terracottaSoft : 'transparent',
                      '&:hover': {
                        backgroundColor: active ? paletteTokens.terracottaSoft : paletteTokens.surfaceWarm,
                      },
                    }}
                  >
                    {item.label}
                  </Button>
                );
              })}

              {nav.actions.length > 0 && (
                <Stack direction="row" spacing={1} sx={{ pl: 1.5, ml: 1, borderLeft: `1px solid ${paletteTokens.border}` }}>
                  {nav.actions.map((item) => (
                    <Button
                      key={item.to}
                      component={RouterLink}
                      to={item.to}
                      variant={item.variant}
                      color={item.variant === 'contained' ? 'primary' : 'inherit'}
                    >
                      {item.label}
                    </Button>
                  ))}
                </Stack>
              )}
            </Stack>

            <IconButton
              aria-label="Abrir menu"
              onClick={() => setDrawerOpen(true)}
              sx={{ display: { xs: 'inline-flex', md: 'none' }, color: paletteTokens.ink }}
            >
              <Menu size={22} />
            </IconButton>
          </Toolbar>
        </Container>
      </AppBar>

      <Drawer
        anchor="right"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        slotProps={{
          paper: {
            sx: {
              width: 280,
              backgroundColor: paletteTokens.canvas,
              p: 2,
            },
          },
        }}
      >
        <Stack
          direction="row"
          sx={{ mb: 1.5, alignItems: 'center', justifyContent: 'space-between' }}
        >
          <BrandLogo compact />
          <IconButton aria-label="Fechar menu" onClick={() => setDrawerOpen(false)}>
            <X size={20} />
          </IconButton>
        </Stack>
        <Divider sx={{ mb: 1.5 }} />
        <List disablePadding>
          {mobileItems.map((item) => {
            const active = isActive(item.to);
            return (
              <ListItemButton
                key={item.to}
                component={RouterLink}
                to={item.to}
                onClick={() => setDrawerOpen(false)}
                selected={active}
                sx={{
                  borderRadius: 2.5,
                  mb: 0.5,
                  '&.Mui-selected': {
                    backgroundColor: paletteTokens.terracottaSoft,
                    color: paletteTokens.terracottaDark,
                  },
                }}
              >
                <ListItemText
                  primary={item.label}
                  slotProps={{ primary: { fontWeight: active ? 700 : 500 } }}
                />
              </ListItemButton>
            );
          })}
        </List>
      </Drawer>

      <Box component="main" sx={{ flex: 1, py: { xs: 3.5, md: 5 } }}>
        <Outlet />
      </Box>

      <Box
        component="footer"
        sx={{
          borderTop: `1px solid ${paletteTokens.border}`,
          backgroundColor: paletteTokens.surfaceWarm,
          py: 3.5,
          mt: 'auto',
        }}
      >
        <Container maxWidth="lg">
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            sx={{
              alignItems: { xs: 'flex-start', sm: 'center' },
              justifyContent: 'space-between',
            }}
          >
            <BrandLogo compact />
            <Typography variant="body2" color="text.secondary">
              Adoção responsável transforma duas vidas — conheça nossos animais e ajude a escrever um final feliz.
            </Typography>
          </Stack>
        </Container>
      </Box>
    </Box>
  );
}
