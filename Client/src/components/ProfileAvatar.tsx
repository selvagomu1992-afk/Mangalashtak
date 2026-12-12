import type { Gender } from '../types/matrimony';

interface ProfileAvatarProps {
  name: string;
  gender: Gender;
  avatarUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
}

function getInitials(name: string) {
  const parts = name
    .replace(/^(Dr\.|Er\.|Adv\.|CA)\s+/i, '')
    .trim()
    .split(/\s+/);
  if (parts.length === 0) return 'M';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function ProfileAvatar({
  name,
  gender,
  avatarUrl,
  size = 'md',
}: ProfileAvatarProps) {
  const sizeClasses = {
    sm: 'w-12 h-12 text-sm',
    md: 'w-16 h-16 text-lg',
    lg: 'w-24 h-24 text-2xl',
  }[size];

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className={`${sizeClasses} rounded-2xl object-cover border-2 border-[#E8DFD1] shadow-sm shrink-0`}
      />
    );
  }

  const gradient =
    gender === 'Bride'
      ? 'bg-gradient-to-br from-[#8E1F28] to-[#D97706]'
      : 'bg-gradient-to-br from-[#2B3A67] to-[#7A1C24]';

  return (
    <div
      className={`${sizeClasses} ${gradient} rounded-2xl flex items-center justify-center text-white font-display font-bold shadow-sm border-2 border-amber-200/50 shrink-0`}
    >
      {getInitials(name)}
    </div>
  );
}
