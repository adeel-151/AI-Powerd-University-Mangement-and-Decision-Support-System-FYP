import { useLocation, useNavigate, Link } from 'react-router-dom';
import { ChevronRight, Home, ArrowLeft } from 'lucide-react';
import { getRouteTitle } from '../../lib/route-titles';

export default function Breadcrumbs({ portalType }) {
  const location = useLocation();
  const navigate = useNavigate();
  const pathname = location.pathname;

  // Determine root of portal
  const rootPath = `/${portalType}`;
  const isRoot = pathname === rootPath || pathname === `${rootPath}/`;

  const getPortalLabel = () => {
    switch (portalType) {
      case 'admin':
        return 'Institutional Super Admin';
      case 'dept-admin':
        return 'Department Admin';
      case 'teacher':
        return 'Faculty Portal';
      case 'student':
        return 'Student Portal';
      default:
        return 'Portal';
    }
  };

  const currentLabel = getRouteTitle(pathname);

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs">
      {/* Back button if not at portal root */}
      {!isRoot && (
        <button
          onClick={() => navigate(-1)}
          className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer mr-0.5"
          title="Go back"
          aria-label="Go back"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
        </button>
      )}

      {/* Root Portal Link */}
      <Link
        to={rootPath}
        className={`flex items-center gap-1.5 transition-colors ${
          isRoot
            ? 'font-semibold text-foreground pointer-events-none'
            : 'text-muted-foreground hover:text-foreground'
        }`}
        title={getPortalLabel()}
      >
        <Home className="w-3.5 h-3.5 shrink-0" />
        <span className="capitalize">{portalType === 'dept-admin' ? 'Dept Admin' : portalType}</span>
      </Link>

      {/* Breadcrumb Segments */}
      {!isRoot && (
        <>
          <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/60 shrink-0" />
          <span className="font-semibold text-foreground truncate max-w-[220px] sm:max-w-[340px] capitalize">
            {currentLabel}
          </span>
        </>
      )}
    </nav>
  );
}
