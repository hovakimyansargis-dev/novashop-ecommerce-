import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CloseIcon from '@mui/icons-material/Close';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import WhatshotOutlinedIcon from '@mui/icons-material/WhatshotOutlined';
import {
  Avatar,
  Box,
  Button,
  ButtonBase,
  Card,
  CardActionArea,
  CardContent,
  CardMedia,
  Chip,
  Dialog,
  DialogContent,
  DialogTitle,
  Grid2,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGetCategoriesQuery, useGetProductsQuery } from '../store/shopApi';

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=500&q=80';

interface Props {
  open: boolean;
  onClose: () => void;
}

export function CategoryMenuModal({ open, onClose }: Props) {
  const navigate = useNavigate();
  const { data: categories = [] } = useGetCategoriesQuery();
  const { data: productsData } = useGetProductsQuery({ limit: 250 }, { skip: !open });
  const [hoveredCatId, setHoveredCatId] = useState<number | null>(null);

  const activeCategory = useMemo(
    () => categories.find((c) => c.id === hoveredCatId) ?? null,
    [categories, hoveredCatId],
  );

  const previewProducts = useMemo(() => {
    if (!hoveredCatId) return [];
    return (productsData?.items ?? [])
      .filter((p) => p.category_id === hoveredCatId)
      .sort((a, b) => Number(b.sold_count ?? 0) - Number(a.sold_count ?? 0))
      .slice(0, 6);
  }, [productsData, hoveredCatId]);

  const go = (path: string) => {
    onClose();
    navigate(path);
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth scroll="paper">
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', py: 1.75 }}>
        <Box>
          <Typography variant="h6" component="span" fontWeight={800}>
            Store Catalog
          </Typography>
          <Typography variant="caption" color="text.secondary" display="block">
            {categories.length} departments • Hover or select a department to preview top items
          </Typography>
        </Box>
        <IconButton onClick={onClose} aria-label="Close">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers sx={{ p: 0 }}>
        <Grid2 container sx={{ minHeight: 460 }}>
          {/* Left Department Rail with Thumbnail Images */}
          <Grid2
            size={{ xs: 12, md: 4 }}
            sx={{
              borderRight: { md: '1px solid' },
              borderColor: { md: 'divider' },
              maxHeight: { md: 520 },
              overflowY: 'auto',
              p: 1.25,
            }}
          >
            <List dense disablePadding>
              <ListItemButton
                selected={hoveredCatId === null}
                onMouseEnter={() => setHoveredCatId(null)}
                onClick={() => go('/catalog')}
                sx={{ borderRadius: 2, mb: 0.5, py: 1 }}
              >
                <ListItemText
                  primary="All Departments Overview"
                  secondary="Browse visual cards for every category"
                  primaryTypographyProps={{ fontWeight: 700 }}
                />
              </ListItemButton>

              {categories.map((cat) => (
                <ListItemButton
                  key={cat.id}
                  selected={hoveredCatId === cat.id}
                  onMouseEnter={() => setHoveredCatId(cat.id)}
                  onClick={() => go(`/catalog?category=${cat.id}`)}
                  sx={{ borderRadius: 2, mb: 0.5, py: 0.75, gap: 1.25 }}
                >
                  <Avatar
                    variant="rounded"
                    src={cat.sample_image || FALLBACK_IMG}
                    alt={cat.name}
                    sx={{ width: 38, height: 38 }}
                  />
                  <ListItemText
                    primary={cat.name}
                    secondary={
                      cat.min_price
                        ? `${cat.product_count ?? 0} items • from $${Number(cat.min_price).toFixed(0)}`
                        : `${cat.product_count ?? 0} items`
                    }
                    primaryTypographyProps={{ fontWeight: 600, noWrap: true }}
                  />
                </ListItemButton>
              ))}
            </List>
          </Grid2>

          {/* Right Visual Preview Pane */}
          <Grid2 size={{ xs: 12, md: 8 }} sx={{ p: 2.5, maxHeight: { md: 520 }, overflowY: 'auto' }}>
            {activeCategory ? (
              <Box>
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  justifyContent="space-between"
                  alignItems={{ sm: 'center' }}
                  spacing={1.5}
                  mb={2}
                >
                  <Box>
                    <Typography variant="h5" fontWeight={800}>
                      {activeCategory.name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {activeCategory.product_count ?? previewProducts.length} products available
                    </Typography>
                  </Box>
                  <Button
                    variant="contained"
                    endIcon={<ArrowForwardIcon />}
                    onClick={() => go(`/catalog?category=${activeCategory.id}`)}
                  >
                    Open {activeCategory.name}
                  </Button>
                </Stack>

                {/* Marketplace Quick Filter Shortcuts */}
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap mb={2.5}>
                  <Chip
                    icon={<WhatshotOutlinedIcon sx={{ fontSize: 16 }} />}
                    label="Best Sellers"
                    clickable
                    onClick={() => go(`/catalog?category=${activeCategory.id}&sort=popular:desc`)}
                  />
                  <Chip
                    icon={<StarRoundedIcon sx={{ fontSize: 16, color: '#f59e0b' }} />}
                    label="Top Rated (4★+)"
                    clickable
                    onClick={() => go(`/catalog?category=${activeCategory.id}&rating=4`)}
                  />
                  <Chip
                    icon={<LocalOfferOutlinedIcon sx={{ fontSize: 15 }} />}
                    label="On Sale"
                    clickable
                    onClick={() => go(`/catalog?category=${activeCategory.id}&sale=1`)}
                  />
                  <Chip
                    label="Under $75"
                    clickable
                    onClick={() => go(`/catalog?category=${activeCategory.id}&max=75`)}
                  />
                </Stack>

                <Grid2 container spacing={2}>
                  {previewProducts.map((p) => (
                    <Grid2 key={p.id} size={{ xs: 6, sm: 4 }}>
                      <Card>
                        <CardActionArea onClick={() => go(`/products/${p.id}`)}>
                          <CardMedia
                            component="img"
                            height="120"
                            image={p.image_url || FALLBACK_IMG}
                            alt={p.name}
                            sx={{ objectFit: 'cover' }}
                          />
                          <CardContent sx={{ p: 1.5 }}>
                            <Typography variant="body2" fontWeight={700} noWrap gutterBottom>
                              {p.name}
                            </Typography>
                            <Stack direction="row" justifyContent="space-between" alignItems="center">
                              <Typography variant="subtitle2" color="primary.main" fontWeight={800}>
                                ${Number(p.price).toFixed(2)}
                              </Typography>
                              {Number(p.avg_rating ?? 0) > 0 && (
                                <Stack direction="row" spacing={0.25} alignItems="center">
                                  <StarRoundedIcon sx={{ fontSize: 14, color: '#f59e0b' }} />
                                  <Typography variant="caption" fontWeight={700}>
                                    {Number(p.avg_rating).toFixed(1)}
                                  </Typography>
                                </Stack>
                              )}
                            </Stack>
                          </CardContent>
                        </CardActionArea>
                      </Card>
                    </Grid2>
                  ))}
                </Grid2>
              </Box>
            ) : (
              <Box>
                <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
                  <Typography variant="subtitle1" fontWeight={800}>
                    Visual Department Directory
                  </Typography>
                  <Button size="small" endIcon={<ArrowForwardIcon />} onClick={() => go('/catalog')}>
                    View All 150+ Products
                  </Button>
                </Stack>

                <Grid2 container spacing={1.75}>
                  {categories.map((cat) => (
                    <Grid2 key={cat.id} size={{ xs: 6, sm: 4 }}>
                      <ButtonBase
                        onClick={() => go(`/catalog?category=${cat.id}`)}
                        sx={{
                          width: '100%',
                          height: 118,
                          borderRadius: 2.5,
                          overflow: 'hidden',
                          position: 'relative',
                          textAlign: 'left',
                          border: '1px solid',
                          borderColor: 'divider',
                          '&:hover img': { transform: 'scale(1.07)' },
                        }}
                      >
                        <Box
                          component="img"
                          src={cat.sample_image || FALLBACK_IMG}
                          alt={cat.name}
                          sx={{
                            position: 'absolute',
                            inset: 0,
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            transition: 'transform 0.25s ease',
                          }}
                        />
                        <Box
                          sx={{
                            position: 'absolute',
                            inset: 0,
                            background:
                              'linear-gradient(180deg, rgba(6,19,31,0.18) 0%, rgba(6,19,31,0.88) 100%)',
                          }}
                        />
                        <Box sx={{ position: 'relative', p: 1.5, alignSelf: 'flex-end', width: '100%' }}>
                          <Typography variant="subtitle2" fontWeight={800} color="#ffffff" lineHeight={1.2}>
                            {cat.name}
                          </Typography>
                          <Typography variant="caption" sx={{ color: alpha('#ffffff', 0.8) }}>
                            {cat.product_count ?? 0} items
                            {cat.min_price ? ` • From $${Number(cat.min_price).toFixed(0)}` : ''}
                          </Typography>
                        </Box>
                      </ButtonBase>
                    </Grid2>
                  ))}
                </Grid2>
              </Box>
            )}
          </Grid2>
        </Grid2>
      </DialogContent>
    </Dialog>
  );
}
