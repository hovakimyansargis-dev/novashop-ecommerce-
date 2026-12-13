import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import PrivacyTipOutlinedIcon from '@mui/icons-material/PrivacyTipOutlined';
import ReplayOutlinedIcon from '@mui/icons-material/ReplayOutlined';
import SupportAgentOutlinedIcon from '@mui/icons-material/SupportAgentOutlined';
import {
  Box,
  Breadcrumbs,
  Button,
  Card,
  Chip,
  Grid2,
  Link,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { ReactNode } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';

interface InfoTopic {
  title: string;
  intro: string;
  icon: ReactNode;
  sections: Array<{ heading: string; text: string }>;
}

const TOPICS: Record<string, InfoTopic> = {
  delivery: {
    title: 'Delivery',
    intro: 'Fast, tracked delivery on every order.',
    icon: <LocalShippingOutlinedIcon />,
    sections: [
      { heading: 'Delivery time', text: 'Orders are packed within 24 hours and usually arrive in 1–3 business days.' },
      { heading: 'Shipping cost', text: 'Shipping is free for orders over $75. Smaller orders have a flat courier fee shown at checkout.' },
      { heading: 'Live tracking', text: 'Every order gets a tracking code (NV-2026-XXXXX). Follow each courier checkpoint on the My Orders page.' },
    ],
  },
  payment: {
    title: 'Payment Methods',
    intro: 'Choose what is most convenient for you.',
    icon: <PaymentsOutlinedIcon />,
    sections: [
      { heading: 'Pay by card', text: 'Pay online at checkout and your order is confirmed instantly.' },
      { heading: 'Cash on delivery', text: 'Prefer to pay when the courier arrives? Select Cash on Delivery in the cart.' },
      { heading: 'Promo codes', text: 'Enter a promo code in the cart before placing the order to apply the discount.' },
    ],
  },
  returns: {
    title: 'Returns & Refunds',
    intro: 'Changed your mind? No problem.',
    icon: <ReplayOutlinedIcon />,
    sections: [
      { heading: '14-day returns', text: 'Unused items in original packaging can be returned within 14 days of delivery.' },
      { heading: 'Cancel an order', text: 'Orders that are not yet shipped can be cancelled from My Orders — stock is restored automatically.' },
      { heading: 'Refunds', text: 'Approved refunds are returned using the original payment method.' },
    ],
  },
  faq: {
    title: 'FAQ',
    intro: 'Quick answers to common questions.',
    icon: <HelpOutlineIcon />,
    sections: [
      { heading: 'How do I track my order?', text: 'Sign in and open My Orders — each order shows a live shipment timeline.' },
      { heading: 'Why does a product say "Only X left"?', text: 'We only show remaining quantity when fewer than 5 items are in stock.' },
      { heading: 'Can I compare products?', text: 'Yes — use the compare icon on product cards (up to 4) and open the Compare page.' },
    ],
  },
  about: {
    title: 'About NovaShop',
    intro: 'A full-stack e-commerce portfolio project.',
    icon: <InfoOutlinedIcon />,
    sections: [
      { heading: 'What is it?', text: 'NovaShop is a demo store built with React, Redux Toolkit, Material UI, Node.js, Express and MySQL.' },
      { heading: 'Features', text: 'Catalog filters, reviews, wishlist, compare, promo codes, live order tracking and a full admin console.' },
      { heading: 'Sample data', text: 'All products, prices and promotions are sample data for demonstration only.' },
    ],
  },
  contact: {
    title: 'Contact Us',
    intro: 'We are happy to help.',
    icon: <SupportAgentOutlinedIcon />,
    sections: [
      { heading: 'Email', text: 'support@novashop.example' },
      { heading: 'Phone', text: '+374 00 000 000 (Mon–Sat, 9:00–20:00)' },
      { heading: 'Address', text: 'Yerevan, Armenia (demo address)' },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    intro: 'Your data stays yours.',
    icon: <PrivacyTipOutlinedIcon />,
    sections: [
      { heading: 'What we store', text: 'Account details, orders and reviews needed to run the store.' },
      { heading: 'Passwords', text: 'Passwords are hashed with bcrypt and never stored in plain text.' },
      { heading: 'Demo project', text: 'This is a portfolio demo — do not enter real personal or payment information.' },
    ],
  },
};

export function InfoPage() {
  const { topic } = useParams();
  const navigate = useNavigate();
  const data = topic ? TOPICS[topic] : undefined;

  if (!data) {
    return (
      <Box>
        <Typography variant="h5" mb={2}>
          Page not found
        </Typography>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/')}>
          Back to store
        </Button>
      </Box>
    );
  }

  return (
    <Box>
      <Breadcrumbs sx={{ mb: 2 }}>
        <Link component={RouterLink} to="/" underline="hover" color="text.secondary">
          Home
        </Link>
        <Typography color="primary.main" fontWeight={600}>
          {data.title}
        </Typography>
      </Breadcrumbs>

      {/* Hero header — same style as the storefront hero */}
      <Box
        sx={{
          borderRadius: 3.5,
          p: { xs: 3, sm: 4 },
          mb: 3.5,
          border: '1px solid',
          borderColor: 'divider',
          background: (t) =>
            t.palette.mode === 'dark'
              ? `linear-gradient(145deg, ${t.palette.background.paper} 0%, ${alpha(t.palette.primary.main, 0.16)} 100%)`
              : `linear-gradient(135deg, ${alpha(t.palette.primary.main, 0.12)} 0%, ${t.palette.background.paper} 100%)`,
          boxShadow: (t) =>
            t.palette.mode === 'dark'
              ? '0 20px 50px rgba(0, 0, 0, 0.35)'
              : '0 14px 34px rgba(15, 23, 42, 0.08)',
        }}
      >
        <Stack direction="row" spacing={2.5} alignItems="center">
          <Box
            sx={{
              display: 'flex',
              p: 1.75,
              borderRadius: 3,
              color: 'primary.contrastText',
              bgcolor: 'primary.main',
              '& svg': { fontSize: 34 },
            }}
          >
            {data.icon}
          </Box>
          <Box>
            <Chip size="small" color="primary" variant="outlined" label="HELP CENTER" sx={{ mb: 1 }} />
            <Typography variant="h3" sx={{ fontSize: { xs: '1.7rem', md: '2.3rem' }, fontWeight: 800 }}>
              {data.title}
            </Typography>
            <Typography variant="body1" color="text.secondary">
              {data.intro}
            </Typography>
          </Box>
        </Stack>
      </Box>

      <Grid2 container spacing={3}>
        {/* Topic navigation */}
        <Grid2 size={{ xs: 12, md: 3.5 }}>
          <Card sx={{ p: 1.25, position: { md: 'sticky' }, top: { md: 90 } }}>
            <Typography
              variant="caption"
              color="text.secondary"
              fontWeight={800}
              sx={{ display: 'block', px: 1.5, pt: 1, pb: 0.5, letterSpacing: '0.04em' }}
            >
              ALL TOPICS
            </Typography>
            <List dense disablePadding>
              {Object.entries(TOPICS).map(([key, t]) => (
                <ListItemButton
                  key={key}
                  component={RouterLink}
                  to={`/info/${key}`}
                  selected={key === topic}
                  sx={{
                    borderRadius: 2,
                    mb: 0.25,
                    '&.Mui-selected': {
                      bgcolor: 'primary.main',
                      color: 'primary.contrastText',
                      '& .MuiListItemIcon-root': { color: 'primary.contrastText' },
                      '&:hover': { bgcolor: 'primary.dark' },
                    },
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 36 }}>{t.icon}</ListItemIcon>
                  <ListItemText primary={t.title} primaryTypographyProps={{ fontWeight: 600 }} />
                </ListItemButton>
              ))}
            </List>
          </Card>
        </Grid2>

        {/* Content */}
        <Grid2 size={{ xs: 12, md: 8.5 }}>
          <Stack spacing={2}>
            {data.sections.map((s, i) => (
              <Card
                key={s.heading}
                sx={{
                  p: 2.5,
                  display: 'flex',
                  gap: 2,
                  '&:hover': { borderColor: 'primary.main' },
                }}
              >
                <Box
                  sx={{
                    width: 38,
                    height: 38,
                    flexShrink: 0,
                    borderRadius: 2.5,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    color: 'primary.main',
                    bgcolor: (t) => alpha(t.palette.primary.main, 0.14),
                  }}
                >
                  {i + 1}
                </Box>
                <Box>
                  <Typography variant="subtitle1" fontWeight={800} mb={0.5}>
                    {s.heading}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" lineHeight={1.75}>
                    {s.text}
                  </Typography>
                </Box>
              </Card>
            ))}

            <Card
              sx={{
                p: 2.5,
                borderColor: 'primary.main',
                bgcolor: (t) => alpha(t.palette.primary.main, 0.07),
              }}
            >
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                justifyContent="space-between"
                alignItems={{ sm: 'center' }}
                spacing={1.5}
              >
                <Box>
                  <Typography variant="subtitle1" fontWeight={800}>
                    Still need help?
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Our team replies Mon–Sat, 9:00–20:00.
                  </Typography>
                </Box>
                <Stack direction="row" spacing={1.25}>
                  <Button variant="outlined" component={RouterLink} to="/info/contact">
                    Contact Us
                  </Button>
                  <Button variant="contained" component={RouterLink} to="/catalog">
                    Continue Shopping
                  </Button>
                </Stack>
              </Stack>
            </Card>
          </Stack>
        </Grid2>
      </Grid2>
    </Box>
  );
}
