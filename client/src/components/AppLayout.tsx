import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import ConfirmationNumberOutlinedIcon from '@mui/icons-material/ConfirmationNumberOutlined';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import GridViewRoundedIcon from '@mui/icons-material/GridViewRounded';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import LoginIcon from '@mui/icons-material/Login';
import LogoutIcon from '@mui/icons-material/Logout';
import MenuIcon from '@mui/icons-material/Menu';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import SearchIcon from '@mui/icons-material/Search';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import {
  AppBar,
  Avatar,
  Badge,
  Box,
  Button,
  ButtonBase,
  Chip,
  ClickAwayListener,
  Container,
  Divider,
  Drawer,
  IconButton,
  InputAdornment,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  Stack,
  TextField,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { FormEvent, ReactNode, useEffect, useMemo, useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import { logout } from '../store/authSlice';
import { setCartDrawerOpen } from '../store/cartSlice';
import { shopApi, useGetCategoriesQuery, useGetProductsQuery, useSyncCartMutation } from '../store/shopApi';
import { useAppDispatch, useAppSelector } from '../store/store';
import { setAdminStorePreview } from '../store/themeSlice';
import { showSnackbar, openAuthDialog } from '../store/uiSlice';
import { CartDrawer } from './CartDrawer';
import { CategoryMenuModal } from './CategoryMenuModal';
import { ThemeCustomizerPopover } from './ThemeCustomizerPopover';
import { SiteFooter } from './SiteFooter';

const DRAWER_WIDTH = 252;
const SESSION_KEY = 'shop_cart_session_id';

function getOrCreateSessionId(): string {
  let id = localStorage.getItem(SESSION_KEY);
  if (!id) {
    id = `sess_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    localStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

export function AppLayout({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const { user } = useAppSelector((state) => state.auth);
  const { adminStorePreview } = useAppSelector((state) => state.theme);
  const cartItems = useAppSelector((state) => state.cart.items);
  const cartCount = useMemo(
    () => cartItems.reduce((sum, i) => sum + i.quantity, 0),
    [cartItems],
  );
  const wishlistCount = useAppSelector((state) => state.wishlist.ids.length);
  const compareCount = useAppSelector((state) => state.compare.ids.length);
  const [syncCart] = useSyncCartMutation();

  useEffect(() => {
    const timer = setTimeout(() => {
      syncCart({
        session_id: getOrCreateSessionId(),
        customer_id: user?.id ?? null,
        items: cartItems.map((i) => ({ product_id: i.product.id, quantity: i.quantity })),
      });
    }, 350);
    return () => clearTimeout(timer);
  }, [cartItems, user?.id, syncCart]);

  const isAdmin = user?.role === 'admin';
  const showAdminLayout = isAdmin && !adminStorePreview;

  const trimmedQuery = searchText.trim();
  const { data: liveSearchData } = useGetProductsQuery(
    { search: trimmedQuery, limit: 40 },
    { skip: showAdminLayout || trimmedQuery.length < 2 },
  );
  const { data: allCategories = [] } = useGetCategoriesQuery(undefined, {
    skip: showAdminLayout || trimmedQuery.length < 2,
  });
  const allLiveItems = liveSearchData?.items ?? [];
  const liveMatches = allLiveItems.slice(0, 6);

  // Categories that contain a matching product, plus categories whose own name matches
  const liveCategories = useMemo(() => {
    const q = trimmedQuery.toLowerCase();
    const counts = new Map<number, number>();
    for (const p of allLiveItems) {
      if (p.category_id !== null) counts.set(p.category_id, (counts.get(p.category_id) ?? 0) + 1);
    }
    return allCategories
      .map((c) => ({
        ...c,
        matchCount: counts.get(c.id) ?? 0,
        nameMatch: q.length >= 2 && c.name.toLowerCase().includes(q),
      }))
      .filter((c) => c.matchCount > 0 || c.nameMatch)
      .sort((a, b) => b.matchCount - a.matchCount)
      .slice(0, 4);
  }, [allLiveItems, allCategories, trimmedQuery]);
  const hasLiveResults = liveMatches.length > 0 || liveCategories.length > 0;

  const handleLogout = () => {
    dispatch(logout());
    dispatch(setAdminStorePreview(false));
    dispatch(shopApi.util.resetApiState());
    dispatch(showSnackbar({ message: 'Signed out successfully', severity: 'info' }));
    navigate('/');
  };

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = searchText.trim();
    navigate(q ? `/catalog?q=${encodeURIComponent(q)}` : '/catalog');
  };

  const adminNavItems = useMemo(
    () => [
      { label: 'Dashboard', path: '/dashboard', icon: <DashboardOutlinedIcon /> },
      { label: 'Demand & Live Carts', path: '/demand', icon: <TrendingUpIcon /> },
      { label: 'Orders & Payments', path: '/orders', icon: <ReceiptLongOutlinedIcon /> },
      { label: 'Manage Products', path: '/products', icon: <Inventory2OutlinedIcon /> },
      { label: 'Categories', path: '/categories', icon: <CategoryOutlinedIcon /> },
      { label: 'Promotions', path: '/promotions', icon: <LocalOfferOutlinedIcon /> },
      { label: 'Coupons', path: '/coupons', icon: <ConfirmationNumberOutlinedIcon /> },
      { label: 'Customers & Roles', path: '/customers', icon: <PeopleOutlineIcon /> },
      { label: 'Storefront View', path: '/', icon: <StorefrontOutlinedIcon /> },
    ],
    [],
  );

  if (!showAdminLayout) {
    return (
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          minHeight: '100vh',
          bgcolor: 'background.default',
          backgroundImage: (t) =>
            `radial-gradient(circle at 12% 20%, ${alpha(t.palette.primary.main, 0.1)}, transparent 32%), radial-gradient(circle at 88% 12%, ${alpha(t.palette.secondary.main, 0.08)}, transparent 30%)`,
        }}
      >
        <AppBar
          position="sticky"
          elevation={0}
          color="transparent"
          sx={{
            bgcolor: (t) => alpha(t.palette.background.paper, 0.9),
            backdropFilter: 'blur(14px)',
            borderBottom: '1px solid',
            borderColor: 'divider',
            color: 'text.primary',
          }}
        >
          <Container maxWidth="xl">
            <Toolbar disableGutters sx={{ gap: 1.5, py: 0.75, flexWrap: { xs: 'wrap', md: 'nowrap' } }}>
              <Box
                component={RouterLink}
                to="/"
                sx={{
                  textDecoration: 'none',
                  color: 'inherit',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.25,
                }}
              >
                <Box
                  sx={{
                    width: 38,
                    height: 38,
                    borderRadius: 2.5,
                    bgcolor: 'primary.main',
                    color: 'primary.contrastText',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <StorefrontOutlinedIcon fontSize="small" />
                </Box>
                <Typography variant="h6" fontWeight={800}>
                  NovaShop
                </Typography>
              </Box>

              <Button
                variant="contained"
                color="primary"
                startIcon={<GridViewRoundedIcon />}
                onClick={() => setCategoriesOpen(true)}
              >
                Catalog
              </Button>

              <ClickAwayListener onClickAway={() => setSearchFocused(false)}>
                <Box
                  component="form"
                  onSubmit={(e: FormEvent) => {
                    handleSearch(e);
                    setSearchFocused(false);
                  }}
                  sx={{
                    position: 'relative',
                    flexGrow: 1,
                    order: { xs: 5, md: 0 },
                    width: { xs: '100%', md: 'auto' },
                  }}
                >
                  <TextField
                    size="small"
                    fullWidth
                    placeholder="Instant search across 150+ products..."
                    value={searchText}
                    onFocus={() => setSearchFocused(true)}
                    onChange={(e) => {
                      setSearchText(e.target.value);
                      setSearchFocused(true);
                    }}
                    slotProps={{
                      input: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <SearchIcon fontSize="small" color="primary" />
                          </InputAdornment>
                        ),
                      },
                    }}
                  />

                  {searchFocused && trimmedQuery.length >= 2 && hasLiveResults && (
                    <Paper
                      elevation={8}
                      sx={{
                        position: 'absolute',
                        top: '100%',
                        left: 0,
                        right: 0,
                        mt: 0.75,
                        zIndex: 1300,
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 2,
                        overflow: 'hidden',
                      }}
                    >
                      <List dense disablePadding>
                        {liveCategories.length > 0 && (
                          <>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              fontWeight={800}
                              sx={{ display: 'block', px: 2, pt: 1.25, pb: 0.5 }}
                            >
                              CATEGORIES
                            </Typography>
                            <Box
                              sx={{
                                display: 'grid',
                                gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(2, 1fr)' },
                                gap: 1,
                                px: 1.5,
                                pb: 1,
                              }}
                            >
                              {liveCategories.map((cat, idx) => {
                                const accents = ['#22d3ee', '#a78bfa', '#f472b6', '#fbbf24'];
                                const accent = accents[idx % accents.length];
                                return (
                                  <ButtonBase
                                    key={`cat-${cat.id}`}
                                    onClick={() => {
                                      setSearchFocused(false);
                                      setSearchText('');
                                      navigate(
                                        cat.matchCount > 0 && !cat.nameMatch
                                          ? `/catalog?category=${cat.id}&q=${encodeURIComponent(trimmedQuery)}`
                                          : `/catalog?category=${cat.id}`,
                                      );
                                    }}
                                    sx={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 1.25,
                                      p: 1,
                                      textAlign: 'left',
                                      borderRadius: 2.5,
                                      border: '1.5px solid',
                                      borderColor: accent,
                                      bgcolor: alpha(accent, 0.1),
                                      transition: 'transform 0.15s ease, background-color 0.15s ease',
                                      '&:hover': { transform: 'translateY(-1px)', bgcolor: alpha(accent, 0.2) },
                                    }}
                                  >
                                    <Avatar
                                      variant="rounded"
                                      src={cat.sample_image ?? undefined}
                                      sx={{ width: 40, height: 40, flexShrink: 0, bgcolor: alpha(accent, 0.35) }}
                                    >
                                      <GridViewRoundedIcon fontSize="small" />
                                    </Avatar>
                                    <Box minWidth={0}>
                                      <Typography variant="body2" fontWeight={800} noWrap>
                                        {cat.name}
                                      </Typography>
                                      <Typography variant="caption" color="text.secondary" noWrap display="block">
                                        {cat.matchCount > 0
                                          ? `${cat.matchCount} matching item${cat.matchCount > 1 ? 's' : ''}`
                                          : `${cat.product_count ?? 0} products`}
                                      </Typography>
                                    </Box>
                                  </ButtonBase>
                                );
                              })}
                            </Box>
                          </>
                        )}

                        {liveMatches.length > 0 && (
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            fontWeight={800}
                            sx={{ display: 'block', px: 2, pt: 1.25, pb: 0.5 }}
                          >
                            PRODUCTS
                          </Typography>
                        )}
                        {liveMatches.map((item) => (
                          <ListItemButton
                            key={item.id}
                            onClick={() => {
                              setSearchFocused(false);
                              setSearchText('');
                              navigate(`/products/${item.id}`);
                            }}
                          >
                            <Avatar
                              variant="rounded"
                              src={item.image_url ?? undefined}
                              sx={{ width: 34, height: 34, mr: 1.5 }}
                            />
                            <ListItemText
                              primary={item.name}
                              secondary={item.category_name ?? 'Catalog'}
                              primaryTypographyProps={{ fontWeight: 600, noWrap: true }}
                            />
                            <Typography variant="subtitle2" color="primary.main" fontWeight={800}>
                              ${Number(item.price).toFixed(2)}
                            </Typography>
                          </ListItemButton>
                        ))}
                      </List>
                    </Paper>
                  )}
                </Box>
              </ClickAwayListener>

              <Button
                component={RouterLink}
                to="/promos"
                startIcon={<LocalOfferOutlinedIcon />}
                sx={{
                  color: location.pathname === '/promos' ? '#ffffff' : 'error.main',
                  bgcolor: location.pathname === '/promos' ? 'error.main' : (t) => alpha(t.palette.error.main, 0.12),
                  '&:hover': { bgcolor: 'error.main', color: '#ffffff' },
                  display: { xs: 'none', sm: 'inline-flex' },
                }}
              >
                Promotions
              </Button>

              {user && (
                <Button
                  component={RouterLink}
                  to="/my-orders"
                  color={location.pathname === '/my-orders' ? 'primary' : 'inherit'}
                  sx={{ display: { xs: 'none', md: 'inline-flex' } }}
                >
                  My orders
                </Button>
              )}

              {isAdmin && (
                <Button
                  size="small"
                  variant="outlined"
                  color="primary"
                  startIcon={<AdminPanelSettingsOutlinedIcon />}
                  onClick={() => {
                    dispatch(setAdminStorePreview(false));
                    navigate('/dashboard');
                  }}
                >
                  Admin Panel
                </Button>
              )}

              <Stack direction="row" spacing={1} alignItems="center" sx={{ ml: 'auto' }}>
                <ThemeCustomizerPopover />

                <Tooltip title="Compare Products">
                  <IconButton
                    color="primary"
                    component={RouterLink}
                    to="/compare"
                    aria-label="Compare products"
                    sx={{ bgcolor: (t) => alpha(t.palette.primary.main, 0.1) }}
                  >
                    <Badge badgeContent={compareCount} color="secondary">
                      <CompareArrowsIcon fontSize="small" />
                    </Badge>
                  </IconButton>
                </Tooltip>

                <Tooltip title="Saved Wishlist">
                  <IconButton
                    color="primary"
                    component={RouterLink}
                    to="/wishlist"
                    aria-label="Wishlist"
                    sx={{ bgcolor: (t) => alpha(t.palette.primary.main, 0.1) }}
                  >
                    <Badge badgeContent={wishlistCount} color="error">
                      <FavoriteBorderIcon fontSize="small" />
                    </Badge>
                  </IconButton>
                </Tooltip>

                <Tooltip title="Shopping Cart">
                  <IconButton
                    color="primary"
                    onClick={() => dispatch(setCartDrawerOpen(true))}
                    aria-label="Open shopping cart"
                    sx={{ bgcolor: (t) => alpha(t.palette.primary.main, 0.12) }}
                  >
                    <Badge badgeContent={cartCount} color="secondary">
                      <ShoppingCartOutlinedIcon fontSize="small" />
                    </Badge>
                  </IconButton>
                </Tooltip>

                {user ? (
                  <>
                    <Chip
                      avatar={
                        <Avatar sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 700 }}>
                          {user.first_name[0]?.toUpperCase()}
                        </Avatar>
                      }
                      label={user.first_name}
                      variant="outlined"
                      color="primary"
                      sx={{ display: { xs: 'none', sm: 'flex' } }}
                    />
                    <Tooltip title="Sign out">
                      <IconButton color="primary" onClick={handleLogout} aria-label="Sign out">
                        <LogoutIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </>
                ) : (
                  <Button
                    variant="contained"
                    color="primary"
                    startIcon={<LoginIcon />}
                    onClick={() => dispatch(openAuthDialog())}
                  >
                    Sign in
                  </Button>
                )}
              </Stack>
            </Toolbar>
          </Container>
        </AppBar>

        <Container maxWidth="xl" component="main" sx={{ flexGrow: 1, py: { xs: 3, md: 4 } }}>
          {children}
        </Container>

        <SiteFooter onOpenCatalog={() => setCategoriesOpen(true)} />

        <CategoryMenuModal open={categoriesOpen} onClose={() => setCategoriesOpen(false)} />
        <CartDrawer />
      </Box>
    );
  }

  const drawerContent = (
    <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, px: 1, py: 0.5 }}>
        <Box
          sx={{
            width: 34,
            height: 34,
            borderRadius: 2,
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <StorefrontOutlinedIcon fontSize="small" />
        </Box>
        <Box>
          <Typography variant="subtitle1" fontWeight={700} lineHeight={1.1}>
            NovaShop
          </Typography>
          <Typography variant="caption" color="primary.main" fontWeight={700}>
            Admin Console
          </Typography>
        </Box>
      </Box>

      <Divider sx={{ my: 2 }} />

      <List sx={{ flexGrow: 1 }}>
        {adminNavItems.map((item) => {
          const selected = location.pathname === item.path;
          return (
            <ListItemButton
              key={item.path}
              component={RouterLink}
              to={item.path}
              selected={selected}
              onClick={() => setMobileOpen(false)}
              sx={{
                borderRadius: 2,
                mb: 0.5,
                '&.Mui-selected': {
                  bgcolor: 'primary.main',
                  color: 'primary.contrastText',
                  '& .MuiListItemIcon-root': { color: 'primary.contrastText' },
                  '&:hover': { bgcolor: 'primary.dark' },
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 38 }}>{item.icon}</ListItemIcon>
              <ListItemText primary={item.label} primaryTypographyProps={{ fontWeight: 600 }} />
            </ListItemButton>
          );
        })}
      </List>

      {user && (
        <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: 'background.default', border: '1px solid', borderColor: 'divider' }}>
          <Typography variant="subtitle2" fontWeight={600} noWrap>
            {user.first_name} {user.last_name}
          </Typography>
          <Typography variant="caption" color="text.secondary" display="block" noWrap mb={1}>
            {user.email}
          </Typography>
          <Chip size="small" label="ADMIN" color="primary" variant="outlined" />
        </Box>
      )}
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar
        position="fixed"
        elevation={0}
        color="transparent"
        sx={{
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          ml: { md: `${DRAWER_WIDTH}px` },
          bgcolor: 'background.paper',
          color: 'text.primary',
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Toolbar sx={{ gap: 1.5 }}>
          <IconButton
            color="inherit"
            edge="start"
            onClick={() => setMobileOpen(!mobileOpen)}
            sx={{ mr: 1, display: { md: 'none' } }}
          >
            <MenuIcon />
          </IconButton>

          <Typography variant="h6" noWrap sx={{ flexGrow: 1 }}>
            {adminNavItems.find((i) => i.path === location.pathname)?.label ?? 'Admin Console'}
          </Typography>

          <Button
            size="small"
            variant="outlined"
            startIcon={<StorefrontOutlinedIcon />}
            onClick={() => {
              dispatch(setAdminStorePreview(true));
              navigate('/');
            }}
          >
            Customer View
          </Button>

          <ThemeCustomizerPopover />

          <Button size="small" variant="outlined" startIcon={<LogoutIcon />} onClick={handleLogout}>
            Sign out
          </Button>
        </Toolbar>
      </AppBar>

      <Box component="nav" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box' },
          }}
        >
          {drawerContent}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': {
              width: DRAWER_WIDTH,
              boxSizing: 'border-box',
              borderRight: '1px solid',
              borderColor: 'divider',
            },
          }}
          open
        >
          {drawerContent}
        </Drawer>
      </Box>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: { xs: 2, sm: 3 },
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          mt: 8,
        }}
      >
        {children}
      </Box>

      <CartDrawer />
    </Box>
  );
}
