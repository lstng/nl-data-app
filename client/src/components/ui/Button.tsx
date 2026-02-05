import { ButtonHTMLAttributes, forwardRef } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    'bg-indigo-600 text-white hover:bg-indigo-700 focus:ring-indigo-500 disabled:bg-gray-400',
  secondary: 'bg-slate-600 text-white hover:bg-slate-500 focus:ring-slate-500 disabled:bg-gray-400',
  ghost: 'bg-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-200 focus:ring-indigo-500',
  danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500 disabled:bg-gray-400',
  outline:
    'bg-gray-100 text-gray-700 border border-gray-300 hover:bg-gray-200 hover:border-indigo-400 focus:ring-indigo-500',
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'px-2 py-1 text-xs',
  md: 'px-4 py-2 text-sm',
  lg: 'px-6 py-3 text-base',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', className = '', children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={`
          inline-flex items-center justify-center rounded-lg font-medium
          transition-all active:scale-95
          focus:outline-none focus:ring-2 focus:ring-offset-2
          disabled:cursor-not-allowed disabled:active:scale-100
          cursor-pointer
          ${variantStyles[variant]}
          ${sizeStyles[size]}
          ${className}
        `}
        {...props}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';

export const IconButton = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'ghost', className = '', children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={`
          p-2 rounded-lg transition-all active:scale-95
          focus:outline-none focus:ring-2
          cursor-pointer
          ${variant === 'ghost' ? 'text-gray-600 hover:text-gray-900 hover:bg-gray-200 focus:ring-indigo-500' : ''}
          ${variant === 'danger' ? 'text-slate-400 hover:text-red-400 hover:bg-slate-600 focus:ring-red-400' : ''}
          ${className}
        `}
        {...props}
      >
        {children}
      </button>
    );
  }
);

IconButton.displayName = 'IconButton';
