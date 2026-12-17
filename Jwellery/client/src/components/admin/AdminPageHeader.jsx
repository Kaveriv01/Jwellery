import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

/**
 * Shared breadcrumb + heading bar for consistent layout across all Tarini Admin pages.
 */
export default function AdminPageHeader({
  title,
  subtitle,
  badge,
  breadcrumbs = [],
  actions = null,
}) {
  return (
    <div className="space-y-2 pb-1">
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#777078]">
        <Link to="/admin" className="hover:text-[#24171A] transition-colors font-medium">
          Admin
        </Link>
        {breadcrumbs.map((crumb) => (
          <span key={crumb.label} className="inline-flex items-center gap-1.5 min-w-0">
            <ChevronRight size={12} className="text-[#777078]/70 shrink-0" />
            {crumb.to ? (
              <Link to={crumb.to} className="hover:text-[#24171A] transition-colors truncate">
                {crumb.label}
              </Link>
            ) : (
              <span className="text-[#24171A] font-medium truncate">{crumb.label}</span>
            )}
          </span>
        ))}
      </nav>

      {/* Title & Action Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-serif text-2xl sm:text-3xl text-[#24171A] font-normal tracking-tight">
              {title}
            </h1>
            {badge ? (
              <Badge className="bg-[#E8D7B5]/45 text-[#7A5B1F] border border-[#C69B45]/35 text-[11px] font-medium px-2.5 py-0.5 rounded-full">
                {badge}
              </Badge>
            ) : null}
          </div>
          {subtitle ? (
            <p className="text-xs sm:text-sm text-[#777078] mt-1">{subtitle}</p>
          ) : null}
        </div>

        {actions ? (
          <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
        ) : null}
      </div>
    </div>
  );
}
