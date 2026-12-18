import { ComingSoon } from '@/components/common/ComingSoon';

export const metadata = { title: '忘记密码' };

export default function ForgotPasswordPage() {
  return <ComingSoon title="忘记密码" description="找回密码功能即将上线，如需重置演示账号密码请联系管理员。" backHref="/login" backLabel="返回登录" />;
}
