import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { routes } from '@/routes';
import { supabase } from '@/db/supabase';
import { loadPermissions, canAccessPath, type PermissionMap } from '@/lib/permissions';
import type { UserRole } from '@/types';

interface RouteGuardProps {
  children: React.ReactNode;
}

const SYSTEM_PUBLIC_ROUTES = ['/login', '/403', '/404'];
const routePublicPaths = routes.filter(r => r.public).map(r => r.path);
const PUBLIC_ROUTES = [...SYSTEM_PUBLIC_ROUTES, ...routePublicPaths];

function matchPublicRoute(path: string, patterns: string[]) {
  return patterns.some(pattern => {
    if (pattern.includes('*')) {
      const regex = new RegExp('^' + pattern.replace('*', '.*') + '$');
      return regex.test(path);
    }
    return path === pattern;
  });
}

export function RouteGuard({ children }: RouteGuardProps) {
  const { user, profile, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [permMap, setPermMap] = useState<PermissionMap>({});
  const [permsLoaded, setPermsLoaded] = useState(false);

  // Carrega permissões uma vez após o auth estar pronto
  useEffect(() => {
    if (loading) return;
    if (!user) { setPermsLoaded(true); return; }
    loadPermissions(supabase).then(map => {
      setPermMap(map);
      setPermsLoaded(true);
    });
  }, [loading, user]);

  useEffect(() => {
    if (loading || !permsLoaded) return;

    const isPublic = matchPublicRoute(location.pathname, PUBLIC_ROUTES);
    if (!user && !isPublic) {
      navigate('/login', { state: { from: location.pathname }, replace: true });
      return;
    }

    // Verificar permissão de acesso à rota (admin sempre pode)
    if (user && profile && profile.role !== 'admin' && !isPublic) {
      const allowed = canAccessPath(profile.role as UserRole, location.pathname, permMap);
      if (!allowed) {
        navigate('/dashboard', { replace: true });
      }
    }
  }, [user, profile, loading, permsLoaded, location.pathname, navigate, permMap]);

  if (loading || !permsLoaded) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return <>{children}</>;
}