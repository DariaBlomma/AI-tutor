import { Link } from '@tanstack/react-router';

import { AuthLayout } from '../../layouts/AuthLayout/AuthLayout.tsx';
import { AuthLoginForm } from '../../widgets/LoginForm/AuthLoginForm.tsx';
import { useAuthLogin } from '@/auth/hooks/useAuthLogin.ts';

import layoutStyles from '../../layouts/AuthLayout/AuthLayout.module.scss';

export function AuthLoginView() {
    const { login, isPending, serverError } = useAuthLogin();

    return (
        <AuthLayout
            title="TutorAI"
            navLinks={
                <>
                    <Link to="/auth/sign-up" className={layoutStyles.navLink}>
                        Регистрация
                    </Link>

                    <Link to="/auth/forgot-password" className={layoutStyles.navLink}>
                        Забыли пароль?
                    </Link>
                </>
            }
            error={serverError}
        >
            <AuthLoginForm
                isPending={isPending}
                onSubmit={(data) => login(data)}
            />
        </AuthLayout>
    );
}
