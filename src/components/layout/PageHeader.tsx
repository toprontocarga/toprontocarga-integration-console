import { PageTitle, PageDescription } from "@/components/ui/Typography";
import { cn } from "@/lib/utils";

export interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  description,
  actions,
  className = "",
}: Readonly<PageHeaderProps>) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      <div>
        <PageTitle as="h1">{title}</PageTitle>
        {description && <PageDescription className="mt-1">{description}</PageDescription>}
      </div>
      {actions && <div className="flex items-center gap-2 pt-2 sm:pt-0">{actions}</div>}
    </div>
  );
}
