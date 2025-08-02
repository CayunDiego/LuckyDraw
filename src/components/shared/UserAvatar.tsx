"use client";

import type { UserProfile } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

interface UserAvatarProps {
  user: UserProfile;
  className?: string;
}

export default function UserAvatar({ user, className }: UserAvatarProps) {
  const getInitials = (name: string | null | undefined) => {
    if (!name) return 'U';
    const names = name.split(' ');
    if (names.length === 1) return names[0][0].toUpperCase();
    return names[0][0].toUpperCase() + names[names.length - 1][0].toUpperCase();
  };

  return (
    <div className={`flex items-center space-x-3 ${className}`}>
      <Avatar className="h-10 w-10 border-2 border-primary/50">
        <AvatarImage src={user.photoURL || undefined} alt={user.displayName || 'Avatar de Usuario'} />
        <AvatarFallback className="bg-secondary text-secondary-foreground font-semibold">
          {getInitials(user.displayName)}
        </AvatarFallback>
      </Avatar>
      <div className="group-data-[collapsible=icon]:hidden">
        <p className="text-sm font-medium text-foreground truncate max-w-[150px]">{user.displayName || 'Usuario Admin'}</p>
        <p className="text-xs text-muted-foreground truncate max-w-[150px]">{user.email}</p>
      </div>
    </div>
  );
}
