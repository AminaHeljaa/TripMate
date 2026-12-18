import type { User } from '../types/models';
import { getInitials } from '../utils/formatters';

interface AvatarStackProps {
  members: User[];
  maxVisible?: number;
  size?: 'sm' | 'md';
}

export function AvatarStack({ members, maxVisible = 4, size = 'md' }: AvatarStackProps) {
  const visible = members.slice(0, maxVisible);
  const overflow = members.length - visible.length;
  const sizeClass = size === 'sm' ? 'h-7 w-7 text-[11px]' : 'h-8 w-8 text-xs';

  return (
    <div className="flex items-center">
      <div className="flex -space-x-2">
        {visible.map((member) =>
          member.avatar_url ? (
            <img
              key={member.id}
              src={member.avatar_url}
              alt={`${member.first_name} ${member.last_name}`}
              title={`${member.first_name} ${member.last_name}`}
              referrerPolicy="no-referrer"
              className={`${sizeClass} rounded-full border-2 border-[#FFFDF9] object-cover shadow-xs dark:border-[#102A43]`}
            />
          ) : (
            <div
              key={member.id}
              title={`${member.first_name} ${member.last_name}`}
              style={{ backgroundColor: member.avatar_color || '#0FA3A3' }}
              className={`${sizeClass} inline-flex items-center justify-center rounded-full border-2 border-[#FFFDF9] font-bold text-white shadow-xs dark:border-[#102A43]`}
            >
              {getInitials(member.first_name, member.last_name)}
            </div>
          ),
        )}
        {overflow > 0 && (
          <div
            className={`${sizeClass} inline-flex items-center justify-center rounded-full border-2 border-[#FFFDF9] bg-[#FFF6E9] font-bold text-[#102A43] tabular-nums dark:border-[#102A43] dark:bg-[#0B1E30] dark:text-[#FFF6E9]`}
          >
            +{overflow}
          </div>
        )}
      </div>
      <span className="ml-2.5 text-xs font-semibold text-[#102A43]/70 tabular-nums dark:text-[#FFF6E9]/75">
        {members.length} {members.length === 1 ? 'član' : members.length < 5 ? 'člana' : 'članova'}
      </span>
    </div>
  );
}
