import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import CreditCardIcon from '@mui/icons-material/CreditCard';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import GitHubIcon from '@mui/icons-material/GitHub';
import LocalAtmIcon from '@mui/icons-material/LocalAtm';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import PhoneInTalkOutlinedIcon from '@mui/icons-material/PhoneInTalkOutlined';
import ReplayOutlinedIcon from '@mui/icons-material/ReplayOutlined';
import SendIcon from '@mui/icons-material/Send';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import SupportAgentOutlinedIcon from '@mui/icons-material/SupportAgentOutlined';
import {
  Box,
  Button,
  Chip,
  Container,
  Divider,
  Grid2,
  IconButton,
  Link,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { FormEvent, ReactNode, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { useGetCategoriesQuery } from '../store/shopApi';
import { useAppDispatch, useAppSelector } from '../store/store';
import { openAuthDialog, showSnackbar } from '../store/uiSlice';

function FooterHeading({ children }: { children: ReactNode }) {
  return (
    <Typography
      variant="subtitle2"
      fontWeight={800}
      color="primary.main"
      sx={{ letterSpacing: '0.04em', mb: 1.75 }}
    >
      {children}
    </Typography>
  );
}

function FooterLink({ to, children, onClick }: { to?: string; children: ReactNode; onClick?: () => void }) {
  return (
    <Link
      component={to ? RouterLink : 'button'}
      to={to}
      type={to ? undefined : 'button'}
      onClick={onClick}
      underline="none"
      sx={{
        all: to ? undefined : 'unset',
        cursor: 'pointer',
        display: 'block',
        textAlign: 'left',
        color: 'text.secondary',
        fontSize: '0.875rem',
        py: 0.45,
        transition: 'color 0.15s ease, transform 0.15s ease',
        '&:hover': { color: 'primary.main', transform: 'translateX(3px)' },
      }}
    >
      {children}
    </Link>
  );
}

export function SiteFooter({ onOpenCatalog }: { onOpenCatalog: () => void }) {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const { data: categories = [] } = useGetCategoriesQuery();
  const [email, setEmail] = useState('');

  const handleSubscribe = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    dispatch(showSnackbar({ message: `Thanks! ${email.trim()} is subscribed to deals & news.` }));
    setEmail('');
  };

  const topCategories = categories.slice(0, 7);

  return (
    <Box
      component="footer"
      sx={{
        mt: 8,
        bgcolor: 'background.paper',
        borderTop: '1px solid',
        borderColor: 'divider',
      }}
    >
      {/* Trust strip */}
      <Box
        sx={{
          borderBottom: '1px solid',
          borderColor: 'divider',
          bgcolor: (t) => alpha(t.palette.primary.main, 0.05),
        }}
      >
        <Container maxWidth="xl">
          <Grid2 container spacing={2} sx={{ py: 2.5 }}>
            {[
              { icon: <LocalShippingOutlinedIcon />, title: 'Free Express Shipping', text: 'On orders over $75' },
              { icon: <ReplayOutlinedIcon />, title: '14-Day Returns', text: 'Hassle-free refunds' },
              { icon: <LockOutlinedIcon />, title: 'Secure Payments', text: 'Card or cash on delivery' },
              { icon: <SupportAgentOutlinedIcon />, title: 'Friendly Support', text: 'Mon–Sat, 9:00–20:00' },
            ].map((item) => (
              <Grid2 key={item.title} size={{ xs: 12, sm: 6, md: 3 }}>
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <Box
                    sx={{
                      display: 'flex',
                      p: 1.1,
                      borderRadius: 2.5,
                      color: 'primary.main',
                      bgcolor: (t) => alpha(t.palette.primary.main, 0.14),
                    }}
                  >
                    {item.icon}
                  </Box>
                  <Box>
                    <Typography variant="subtitle2" fontWeight={800}>
                      {item.title}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {item.text}
                    </Typography>
                  </Box>
                </Stack>
              </Grid2>
            ))}
          </Grid2>
        </Container>
      </Box>

      <Container maxWidth="xl">
        <Grid2 container spacing={4} sx={{ py: 5 }}>
          {/* Brand + newsletter */}
          <Grid2 size={{ xs: 12, md: 4 }}>
            <Stack direction="row" spacing={1.25} alignItems="center" mb={1.5}>
              <Box
                sx={{
                  width: 38,
                  height: 38,
                  borderRadius: 2.5,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  bgcolor: 'primary.main',
                  color: 'primary.contrastText',
                }}
              >
                <StorefrontOutlinedIcon fontSize="small" />
              </Box>
              <Typography variant="h6" fontWeight={800}>
                NovaShop
              </Typography>
            </Stack>
            <Typography variant="body2" color="text.secondary" mb={2.5} maxWidth={360}>
              Electronics, fashion, home and outdoor gear in one place — with live order tracking,
              honest reviews and weekly deals.
            </Typography>

            <Typography variant="subtitle2" fontWeight={800} mb={1}>
              Get deals in your inbox
            </Typography>
            <Box component="form" onSubmit={handleSubscribe} sx={{ maxWidth: 380 }}>
              <Stack direction="row" spacing={1}>
                <TextField
                  size="small"
                  type="email"
                  placeholder="your@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  fullWidth
                  required
                />
                <Button type="submit" variant="contained" endIcon={<SendIcon fontSize="small" />}>
                  Join
                </Button>
              </Stack>
            </Box>

            <Stack spacing={0.9} mt={2.5} color="text.secondary">
              <Stack direction="row" spacing={1} alignItems="center">
                <EmailOutlinedIcon sx={{ fontSize: 18 }} color="primary" />
                <Typography variant="body2">support@novashop.example</Typography>
              </Stack>
              <Stack direction="row" spacing={1} alignItems="center">
                <PhoneInTalkOutlinedIcon sx={{ fontSize: 18 }} color="primary" />
                <Typography variant="body2">+374 00 000 000</Typography>
              </Stack>
            </Stack>
          </Grid2>

          {/* Shop */}
          <Grid2 size={{ xs: 6, sm: 4, md: 2 }}>
            <FooterHeading>SHOP</FooterHeading>
            <FooterLink onClick={onOpenCatalog}>All Departments</FooterLink>
            <FooterLink to="/catalog">Full Catalog</FooterLink>
            <FooterLink to="/catalog?sort=popular:desc">Best Sellers</FooterLink>
            <FooterLink to="/catalog?rating=4">Top Rated</FooterLink>
            <FooterLink to="/catalog?sale=1">On Sale</FooterLink>
            <FooterLink to="/promos">Promotions</FooterLink>
          </Grid2>

          {/* Popular categories */}
          <Grid2 size={{ xs: 6, sm: 4, md: 2 }}>
            <FooterHeading>POPULAR CATEGORIES</FooterHeading>
            {topCategories.map((cat) => (
              <FooterLink key={cat.id} to={`/catalog?category=${cat.id}`}>
                {cat.name}
              </FooterLink>
            ))}
          </Grid2>

          {/* Account */}
          <Grid2 size={{ xs: 6, sm: 4, md: 2 }}>
            <FooterHeading>MY ACCOUNT</FooterHeading>
            {user ? (
              <FooterLink to="/my-orders">My Orders &amp; Tracking</FooterLink>
            ) : (
              <FooterLink onClick={() => dispatch(openAuthDialog())}>Sign in / Register</FooterLink>
            )}
            <FooterLink to="/wishlist">Wishlist</FooterLink>
            <FooterLink to="/compare">Compare Products</FooterLink>
            <FooterLink to="/info/faq">FAQ</FooterLink>
          </Grid2>

          {/* Help */}
          <Grid2 size={{ xs: 6, sm: 4, md: 2 }}>
            <FooterHeading>HELP &amp; INFO</FooterHeading>
            <FooterLink to="/info/delivery">Delivery</FooterLink>
            <FooterLink to="/info/payment">Payment Methods</FooterLink>
            <FooterLink to="/info/returns">Returns &amp; Refunds</FooterLink>
            <FooterLink to="/info/about">About NovaShop</FooterLink>
            <FooterLink to="/info/contact">Contact Us</FooterLink>
            <FooterLink to="/info/privacy">Privacy Policy</FooterLink>
          </Grid2>
        </Grid2>

        <Divider />

        <Stack
          direction={{ xs: 'column', md: 'row' }}
          justifyContent="space-between"
          alignItems={{ md: 'center' }}
          spacing={2}
          sx={{ py: 2.5 }}
        >
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography variant="caption" color="text.secondary" fontWeight={700} mr={0.5}>
              WE ACCEPT
            </Typography>
            <Chip size="small" variant="outlined" icon={<CreditCardIcon />} label="Card" />
            <Chip size="small" variant="outlined" icon={<LocalAtmIcon />} label="Cash on Delivery" />
          </Stack>

          <Typography variant="caption" color="text.secondary">
            © {new Date().getFullYear()} NovaShop. Portfolio project — products and promotions are sample data.
          </Typography>

          <Stack direction="row" spacing={0.5} alignItems="center">
            <Tooltip title="Source on GitHub">
              <IconButton
                size="small"
                component="a"
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
              >
                <GitHubIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Button
              size="small"
              variant="outlined"
              startIcon={<ArrowUpwardIcon fontSize="small" />}
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            >
              Back to top
            </Button>
          </Stack>
        </Stack>
      </Container>
    </Box>
  );
}
