import { useFormWithValidation } from "@/shared/hooks/useFormWithValidation.ts";
import type { RegisterFormData } from "@/auth/types";

// inviteCode — код учителя из пригласительной ссылки (?code=…):
// подставляется в форму, роль автоматически становится «Ученик».
export function useAuthRegisterFormValidation(inviteCode?: string) {
    const { getFields, isFormInvalid, isFormValidAndTouched, validateForm, form, handleSubmit, watch } =
        useFormWithValidation<RegisterFormData>({
            initialValues: {
                pass: '',
                confirm: '',
                first: '',
                last: '',
                email: '',
                teacherCode: inviteCode ?? '',
                role: inviteCode ? 'STUDENT' : 'TEACHER',
            },
            validationSchema: {
                pass: {
                    required: 'Обязательное поле',
                    minLength: { value: 6, message: 'Минимум 6 символов' },
                    maxLength: { value: 64, message: 'Максимум 64 символа' },
                },
                confirm: {
                    required: 'Обязательное поле',
                    validate: (value, values) =>
                        value === values.pass || 'Пароли не совпадают',
                },
                first: {
                    required: 'Обязательное поле',
                    maxLength: { value: 50, message: 'Максимум 50 символов' },
                },
                last: {
                    required: 'Обязательное поле',
                    maxLength: { value: 50, message: 'Максимум 50 символов' },
                },
                email: {
                    required: 'Обязательное поле',
                    pattern: {
                        value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                        message: 'Некорректный формат email',
                    },
                },
                teacherCode: {
                    validate: (value, values) =>
                        values.role !== 'STUDENT' || value.trim().length > 0
                            ? true
                            : 'Ученик обязан указать код учителя',
                },
            },
        });

    const fields = getFields();

    return {
        form,
        fields,
        watch,
        isFormInvalid,
        isFormValidAndTouched,
        validateForm,
        handleSubmit,
    };
}
