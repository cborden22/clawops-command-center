import { Lead, LeadPriority } from '@/hooks/useLeadsDB';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, User, Phone, Calendar, Flame, Sun, Snowflake, Building2 } from 'lucide-react';
import { format, isToday, isTomorrow, isPast } from 'date-fns';
import { cn } from '@/lib/utils';

interface LeadCardProps {
  lead: Lead;
  onClick: () => void;
  isDragging?: boolean | undefined;
}

const priorityConfig: Record<LeadPriority, { icon: React.ComponentType<{ className?: string | undefined }>; label: string; className: string }> = {
  hot: { icon: Flame, label: 'Hot', className: 'bg-destructive/20 text-destructive border-destructive/30' },
  warm: { icon: Sun, label: 'Warm', className: 'bg-warning/20 text-warning border-warning/30' },
  cold: { icon: Snowflake, label: 'Cold', className: 'bg-info/20 text-info border-info/30' },
};

export function LeadCard({ lead, onClick, isDragging }: LeadCardProps) {
  const priority = lead.priority || 'warm';
  const PriorityIcon = priorityConfig[priority].icon;

  const getFollowUpStatus = () => {
    if (!lead.next_follow_up) return null;
    const date = new Date(lead.next_follow_up);
    
    if (isPast(date) && !isToday(date)) {
      return { label: `Overdue · ${format(date, 'MMM d')}`, className: 'text-destructive font-medium' };
    }
    if (isToday(date)) {
      return { label: 'Today', className: 'text-warning' };
    }
    if (isTomorrow(date)) {
      return { label: 'Tomorrow', className: 'text-muted-foreground' };
    }
    return { label: format(date, 'MMM d'), className: 'text-muted-foreground' };
  };

  const followUpStatus = getFollowUpStatus();

  return (
    <Card
      onClick={onClick}
      className={cn(
        'cursor-pointer transition-colors hover:bg-muted/30 active:bg-muted/50',
        isDragging && 'opacity-50'
      )}
    >
      <CardContent className="p-3 space-y-2">
        {/* Header: Name + Priority */}
        <div className="space-y-1.5">
          <Badge variant="outline" className={cn('text-[11px] h-5 px-1.5', priorityConfig[priority].className)}>
            <PriorityIcon className="h-3 w-3 mr-1" />
            {priorityConfig[priority].label}
          </Badge>
          <div className="flex items-start gap-2 min-w-0">
            <Building2 className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
            <span className="font-medium text-sm leading-snug line-clamp-2 break-words">{lead.business_name}</span>
          </div>
        </div>

        {/* Contact Info */}
        {lead.contact_name && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <User className="h-3 w-3" />
            <span className="truncate">{lead.contact_name}</span>
          </div>
        )}

        {/* Address */}
        {lead.address && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <MapPin className="h-3 w-3" />
            <span className="truncate">{lead.address}</span>
          </div>
        )}

        {/* Bottom Row: Machines estimate + Follow-up */}
        <div className="flex items-center justify-between pt-1 border-t border-border/30">
          {lead.estimated_machines && (
            <span className="text-xs text-muted-foreground">
              Est. {lead.estimated_machines} machine{lead.estimated_machines !== 1 ? 's' : ''}
            </span>
          )}
          {!lead.estimated_machines && <span />}
          
          {followUpStatus && (
            <div className={cn('flex items-center gap-1 text-xs', followUpStatus.className)}>
              <Calendar className="h-3 w-3" />
              <span>{followUpStatus.label.startsWith('Overdue') ? followUpStatus.label : `Follow up ${followUpStatus.label.toLowerCase().replace(/^([a-z]{3}) /, (m) => m.charAt(0).toUpperCase() + m.slice(1))}`}</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
