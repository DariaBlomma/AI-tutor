import { Link } from '@tanstack/react-router';

import { AuthLayout } from '../../layouts/AuthLayout/AuthLayout.tsx';
import { AuthSignUpForm } from '../../widgets/SignUpForm/AuthSignUpForm.tsx';
import { useAuthRegister } from '@/auth/hooks/useAuthRegister.ts';
import type { SignUpModel } from '@/auth/types/models';

import layoutStyles from '../../layouts/AuthLayout/AuthLayout.module.scss';
import styles from "./AuthSignUp.module.scss"

export function AuthSignUpView() {
    const { register, isPending, serverError } = useAuthRegister();

    const handleSubmit = (payload: SignUpModel) => register(payload);

    return (
        <AuthLayout
            title="TutorAI"
            navLinks={
                <Link to="/auth/login" className={`${layoutStyles.navLink} ${styles.loginBtn}`}>
                    Войти
                </Link>
            }
            error={serverError}
        >
            <AuthSignUpForm
                isPending={isPending}
                onSubmit={handleSubmit}
            />
        </AuthLayout>
    );
}
