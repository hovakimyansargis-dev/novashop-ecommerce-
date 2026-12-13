import { useEffect } from 'react';
import { openAuthDialog } from '../store/uiSlice';
import { useAppDispatch } from '../store/store';
import { StorefrontPage } from './StorefrontPage';

/** /login simply opens the sign-in modal on top of the storefront. */
export function LoginPage() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    dispatch(openAuthDialog());
  }, [dispatch]);

  return <StorefrontPage />;
}
