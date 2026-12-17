import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Link } from '@/lib/router-compat';
import { format, addDays, startOfDay } from 'date-fns';
import { cn } from '@/lib/utils';
import type { ScheduledTask } from '@/hooks/useSmartScheduler';

interface WeeklyCalendarWidgetProps { tasksByDate: Map<string, ScheduledTask[]> }

export function WeeklyCalendarWidget({ tasksByDate }: WeeklyCalendarWidgetProps) {
  const today = startOfDay(new Date());
  const days = Array.from({ length: 7 }, (_, index) => addDays(today, index));
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
        <CardTitle>This week</CardTitle>
        <Button asChild variant="ghost" size="sm"><Link to="/calendar">View all</Link></Button>
      </CardHeader>
      <CardContent>
        <div className="divide-y divide-border md:divide-y-0 md:grid md:grid-cols-7 md:gap-2">
          {days.map((date, index) => {
            const dateKey = date.toISOString().slice(0, 10);
            const tasks = tasksByDate.get(dateKey) || [];
            return (
              <div key={dateKey} className="grid grid-cols-[64px_minmax(0,1fr)] gap-3 py-3 md:block md:py-0 md:pr-2 md:border-r md:border-border md:last:border-0">
                <div className={cn('md:mb-3', index === 0 ? 'text-primary' : 'text-muted-foreground')}>
                  <p className="text-xs font-medium">{index === 0 ? 'Today' : format(date, 'EEE')}</p>
                  <p className="text-2xl font-semibold tabular-nums">{format(date, 'd')}</p>
                </div>
                <div className="min-w-0 space-y-1">
                  {tasks.length === 0 ? <p className="py-2 text-xs text-muted-foreground">No tasks</p> : tasks.slice(0, 3).map(task => (
                    <Link key={task.id} to={task.link} className="block min-h-11 rounded-md px-1 py-2 text-xs leading-4 hover:bg-muted/50 active:bg-muted" title={task.title}>
                      <span className="line-clamp-2">{task.title}</span>
                    </Link>
                  ))}
                  {tasks.length > 3 && <Link to="/calendar" className="block min-h-11 px-1 py-2 text-xs text-primary">+{tasks.length - 3} more</Link>}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
