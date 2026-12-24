import { Link, useSearch } from '@tanstack/react-router';

import { AuthLayout } from '../../layouts/AuthLayout/AuthLayout.tsx';
import { AuthResetPasswordForm } from '../../widgets/ResetPasswordForm/AuthResetPasswordForm.tsx';
import { useAuthResetPassword } from '@/auth/hooks/useAuthResetPassword.ts';

import layoutStyles from '../../layouts/AuthLayout/AuthLayout.module.scss';

export function AuthResetPasswordView() {
    const search = useSearch({ from: '/auth/reset-password' }) as { token?: string };
    // token из query-параметра URL письма; при его отсутствии показываем ошибку
    const token = search?.token || '';
    const { resetPassword, isPending, serverError } = useAuthResetPassword(token);

    if (!token) {
        return (
            <AuthLayout
                title="Сброс пароля"
                notice={
                    <p className={`${layoutStyles.infoText} ${layoutStyles.infoTextError}`}>
                        Ссылка недействительна: отсутствует токен восстановления.<br />
                        Запросите восстановление пароля заново.
                    </p>
                }
                navLinks={
                    <Link to="/auth/forgot-password" className={layoutStyles.navLink}>
                        Восстановить пароль
                    </Link>
                }
            >
                {null}
            </AuthLayout>
        );
    }

    return (
        <AuthLayout
            title="Сброс пароля"
            navLinks={
                <Link to="/auth/login" className={layoutStyles.navLink}>
                    Вернуться ко входу
                </Link>
            }
            error={serverError}
        >
            <AuthResetPasswordForm
                isPending={isPending}
                onSubmit={(data) => resetPassword(data)}
            />
        </AuthLayout>
    );
}
