import React from 'react';

interface RabbitLogoProps {
  size?: number;
  isThinking?: boolean;
  className?: string;
}

export const RabbitLogo: React.FC<RabbitLogoProps> = ({
  size = 26,
  isThinking = false,
  className = '',
}) => {
  return (
    <img
      src="/rabbit-logo.png"
      alt="Rabbit AI"
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      draggable={false}
      style={{ width: size, height: size }}
      className={`shrink-0 object-contain select-none bg-transparent dark:brightness-110 ${
        isThinking ? 'rabbit-galaxy-anim' : 'transition-transform duration-300'
      } ${className}`}
    />
  );
};

interface BrandPerspectiveHeaderProps {
  isThinking?: boolean;
  compact?: boolean;
  isOwner?: boolean;
}

export const BrandPerspectiveHeader: React.FC<BrandPerspectiveHeaderProps> = ({
  isThinking = false,
  compact = false,
  isOwner = false,
}) => {
  return (
    <div className="flex items-center gap-2 select-none shrink-0">
      <RabbitLogo size={compact ? 22 : 25} isThinking={isThinking} />

      <div className="flex flex-col leading-none">
        <div className="flex items-center gap-1">
          <span className="font-display font-semibold text-[14px] sm:text-[15px] leading-[1.15] tracking-tight text-neutral-900 dark:text-neutral-50 whitespace-nowrap">
            Rabbit AI
          </span>
          {isOwner && (
            <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold tracking-wide text-teal-600 dark:text-teal-300 whitespace-nowrap">
              <span className="opacity-50 text-neutral-400 dark:text-neutral-500">|</span>
              <span>Owner</span>
            </span>
          )}
        </div>
        <span className="text-[10px] font-medium leading-[1.15] tracking-wide text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
          ZynxOS 3
        </span>
      </div>
    </div>
  );
};
