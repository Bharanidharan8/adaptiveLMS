import { Badge } from '@/components/ui/Badge';
import { ROLE_DEFINITIONS } from '@/lib/constants';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/types';

interface RoleBadgeProps {
  role: UserRole;
  short?: boolean;
  className?: string;
}

export function RoleBadge({ role, short = false, className }: RoleBadgeProps) {
  const def = ROLE_DEFINITIONS[role];
  return (
    <Badge variant="custom" className={cn(def.badgeClass, className)}>
      {short ? def.shortLabel : def.label}
    </Badge>
  );
}
