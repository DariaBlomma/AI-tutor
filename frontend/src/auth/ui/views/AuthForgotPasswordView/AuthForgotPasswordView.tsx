import { Link } from '@tanstack/react-router';

import { AuthLayout } from '../../layouts/AuthLayout/AuthLayout.tsx';
import { AuthForgotPasswordForm } from '../../widgets/ForgotPasswordForm/AuthForgotPasswordForm.tsx';
import { useAuthForgotPassword } from '@/auth/hooks/useAuthForgotPassword.ts';

import layoutStyles from '../../layouts/AuthLayout/AuthLayout.module.scss';
import styles from './AuthForgotPassword.module.scss';

export function AuthForgotPasswordView() {
    const { forgotPassword, isPending, serverError, isSent } = useAuthForgotPassword();

    const notice = isSent
        ? (
            <>
                Если пользователь с таким email существует,
                <br />
                инструкция отправлена на почту
            </>
        )
        : null;

    return (
        <AuthLayout
            title="Восстановление пароля"
            navLinks={
                <Link to="/auth/login" className={`${layoutStyles.navLink} ${styles.loginBtn}`}>
                    Вернуться ко входу
                </Link>
            }
            notice={notice}
            error={serverError}
        >
            <AuthForgotPasswordForm
                isPending={isPending}
                onSubmit={(data) => forgotPassword(data)}
            />
        </AuthLayout>
    );
}
