import { useFormWithValidation } from "@/shared/hooks/useFormWithValidation.ts";
import type { LoginFormData } from "@/auth/types";

export function useAuthLoginFormValidation() {
    const { getFields, isFormInvalid, isFormValidAndTouched, validateForm, form, handleSubmit } =
        useFormWithValidation<LoginFormData>({
            initialValues: {
                userName: '',
                password: '',
            },
            validationSchema: {
                // Поле входа принимает и логин, и email — ограничение 20 символов (лимит логина
                // при регистрации) сюда не переносится, email длиннее
                userName: {
                    required: 'Обязательное поле',
                    minLength: { value: 3, message: 'Минимум 3 символа' },
                    maxLength: { value: 255, message: 'Максимум 255 символов' },
                },
                password: {
                    required: 'Обязательное поле',
                    minLength: { value: 6, message: 'Минимум 6 символов' },
                },
            },
        });

    const fields = getFields();

    return {
        form,
        fields,
        isFormInvalid,
        isFormValidAndTouched,
        validateForm,
        handleSubmit,
    };
}
