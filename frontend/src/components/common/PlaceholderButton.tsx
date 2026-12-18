'use client';

import { Button, type ButtonProps } from '@/components/ui';
import { useToast } from '@/components/ui/Toast';
import { PLACEHOLDER_TIP } from '@/lib/constants';

/** 能力占位按钮：点击提示「该功能暂未开放」 */
export function PlaceholderButton({ children, ...rest }: ButtonProps) {
  const { toast } = useToast();
  return (
    <Button {...rest} onClick={() => toast(PLACEHOLDER_TIP, 'info')}>
      {children}
    </Button>
  );
}
