import { TicketCheck } from 'lucide-react';

interface AppLogoProps {
  size?: number;
  iconSize?: number;
  textSize?: string;
  className?: string;
}

const AppLogo = ({ iconSize = 6, textSize = "text-xl", className }: AppLogoProps) => {
  return (
    <div className={className ? className : "flex items-center gap-2"}>
      <TicketCheck className={`h-${iconSize} w-${iconSize} text-primary shrink-0`} />
      <span className={`${textSize} font-bold text-foreground whitespace-nowrap`}>
        LuckyDraw Manager
      </span>
    </div>
  );
};

export default AppLogo;
