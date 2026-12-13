import CloseIcon from '@mui/icons-material/Close';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import WorkspacePremiumOutlinedIcon from '@mui/icons-material/WorkspacePremiumOutlined';
import {
  Alert,
  Box,
  Button,
  Dialog,
  Grid2,
  IconButton,
  InputAdornment,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { FormEvent, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { setCredentials } from '../store/authSlice';
import { useLoginMutation, useRegisterMutation } from '../store/shopApi';
import { useAppDispatch, useAppSelector } from '../store/store';
import { closeAuthDialog, showSnackbar } from '../store/uiSlice';

const PERKS = [
  { icon: <LocalShippingOutlinedIcon />, text: 'Live shipment tracking for every order' },
  { icon: <WorkspacePremiumOutlinedIcon />, text: 'Wishlist, compare & promo codes' },
  { icon: <VerifiedUserOutlinedIcon />, text: 'Secure checkout with card or cash' },
];

export function AuthDialog() {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const open = useAppSelector((s) => s.ui.authDialogOpen);

  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [login, { isLoading: loggingIn }] = useLoginMutation();
  const [register, { isLoading: registering }] = useRegisterMutation();

  const handleClose = () => {
    dispatch(closeAuthDialog());
    setError(null);
    if (location.pathname === '/login') navigate('/', { replace: true });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const result =
        tab === 'login'
          ? await login({ email, password }).unwrap()
          : await register({
              first_name: firstName,
              last_name: lastName,
              email,
              password,
              phone: phone || undefined,
            }).unwrap();

      dispatch(setCredentials(result));
      dispatch(closeAuthDialog());
      dispatch(showSnackbar({ message: `Welcome, ${result.user.first_name}!` }));
      setPassword('');
      if (result.user.role === 'admin') navigate('/dashboard', { replace: true });
      else if (location.pathname === '/login') navigate('/', { replace: true });
    } catch (err) {
      const apiErr = err as { data?: { error?: string } };
      setError(apiErr?.data?.error ?? 'Authentication failed. Please try again.');
    }
  };

  const busy = loggingIn || registering;

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      fullScreen={fullScreen}
      maxWidth="md"
      fullWidth
      slotProps={{
        paper: { sx: { borderRadius: fullScreen ? 0 : 4, overflow: 'hidden' } },
        backdrop: { sx: { backdropFilter: 'blur(6px)' } },
      }}
    >
      <Grid2 container>
        {/* Brand panel */}
        <Grid2
          size={{ xs: 12, md: 5 }}
          sx={{
            p: { xs: 3, md: 4 },
            color: 'primary.contrastText',
            display: { xs: 'none', md: 'flex' },
            flexDirection: 'column',
            justifyContent: 'space-between',
            background: `linear-gradient(155deg, ${theme.palette.primary.dark} 0%, ${theme.palette.primary.main} 100%)`,
          }}
        >
          <Box>
            <Stack direction="row" spacing={1.25} alignItems="center" mb={4}>
              <Box
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: 2.5,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  bgcolor: alpha('#ffffff', 0.2),
                }}
              >
                <StorefrontOutlinedIcon />
              </Box>
              <Typography variant="h6" fontWeight={800}>
                NovaShop
              </Typography>
            </Stack>

            <Typography variant="h4" fontWeight={800} lineHeight={1.2} mb={1.5}>
              {tab === 'login' ? 'Welcome back!' : 'Join NovaShop'}
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.85 }} mb={3.5}>
              {tab === 'login'
                ? 'Sign in to track your orders, save favorites and checkout faster.'
                : 'Create a free account in under a minute and start shopping smarter.'}
            </Typography>

            <Stack spacing={1.75}>
              {PERKS.map((perk) => (
                <Stack key={perk.text} direction="row" spacing={1.5} alignItems="center">
                  <Box
                    sx={{
                      display: 'flex',
                      p: 0.9,
                      borderRadius: 2,
                      bgcolor: alpha('#ffffff', 0.18),
                    }}
                  >
                    {perk.icon}
                  </Box>
                  <Typography variant="body2" fontWeight={600}>
                    {perk.text}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          </Box>

          <Typography variant="caption" sx={{ opacity: 0.7, mt: 4 }}>
            Portfolio demo store — sample data only.
          </Typography>
        </Grid2>

        {/* Form panel */}
        <Grid2 size={{ xs: 12, md: 7 }} sx={{ p: { xs: 2.5, sm: 4 }, position: 'relative' }}>
          <IconButton
            onClick={handleClose}
            aria-label="Close"
            sx={{ position: 'absolute', top: 10, right: 10 }}
          >
            <CloseIcon />
          </IconButton>

          <Typography variant="h5" fontWeight={800} mb={0.5} mt={{ xs: 3, sm: 0 }}>
            {tab === 'login' ? 'Sign in to your account' : 'Create your account'}
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={2}>
            {tab === 'login' ? 'Enter your email and password.' : 'It only takes a minute.'}
          </Typography>

          <Tabs
            value={tab}
            onChange={(_e, val: 'login' | 'register') => {
              setTab(val);
              setError(null);
            }}
            variant="fullWidth"
            sx={{ mb: 2.5 }}
          >
            <Tab label="Sign In" value="login" />
            <Tab label="Register" value="register" />
          </Tabs>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit}>
            <Stack spacing={2}>
              {tab === 'register' && (
                <Stack direction="row" spacing={1.5}>
                  <TextField
                    label="First name"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    fullWidth
                  />
                  <TextField
                    label="Last name"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    fullWidth
                  />
                </Stack>
              )}

              <TextField
                label="Email"
                type="email"
                required
                autoFocus
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                fullWidth
              />

              {tab === 'register' && (
                <TextField
                  label="Phone (optional)"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  fullWidth
                />
              )}

              <TextField
                label="Password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                helperText={tab === 'register' ? 'At least 6 characters' : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                fullWidth
                slotProps={{
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          size="small"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label="Toggle password visibility"
                        >
                          {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                }}
              />

              <Button type="submit" variant="contained" size="large" disabled={busy} fullWidth>
                {tab === 'login'
                  ? busy
                    ? 'Signing in...'
                    : 'Sign In'
                  : busy
                    ? 'Creating account...'
                    : 'Create Account'}
              </Button>

              <Typography variant="body2" color="text.secondary" textAlign="center">
                {tab === 'login' ? "Don't have an account? " : 'Already registered? '}
                <Box
                  component="button"
                  type="button"
                  onClick={() => {
                    setTab(tab === 'login' ? 'register' : 'login');
                    setError(null);
                  }}
                  sx={{
                    all: 'unset',
                    cursor: 'pointer',
                    color: 'primary.main',
                    fontWeight: 700,
                    '&:hover': { textDecoration: 'underline' },
                  }}
                >
                  {tab === 'login' ? 'Create one' : 'Sign in'}
                </Box>
              </Typography>
            </Stack>
          </Box>
        </Grid2>
      </Grid2>
    </Dialog>
  );
}
