import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MEASUREMENTS_PAGE } from "@/constants/measurements";
import { cn } from "@/lib/utils";

/** The visible way into a row's detail; the row itself stays clickable. */
export default function ViewDetailButton({
  onClick,
  className,
}: {
  onClick: () => void;
  className?: string;
}) {
  return (
    <Button
      variant="outline"
      size="sm"
      className={cn("whitespace-nowrap", className)}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
    >
      {MEASUREMENTS_PAGE.viewDetail}
      <ChevronRight size={14} aria-hidden />
    </Button>
  );
}
