import { useEffect } from 'react';

import { useCourseForm } from '@/course/hooks/useCourseForm.ts';
import type { CourseFormPopupProps } from '@/course/types';
import { useTeacherStudents } from '@/teacher/hooks';
import { studentDisplayName } from '@/shared/utils/studentDisplayName.ts';
import { BaseInputText } from '@/shared/ui-kit/BaseInputText/BaseInputText.tsx';
import { BaseModal } from '@/shared/ui-kit/BaseModal/BaseModal.tsx';
import { BaseSelectMulti } from '@/shared/ui-kit/BaseSelectMulti/BaseSelectMulti.tsx';

import styles from './CourseFormPopup.module.scss';

// Форма курса (создание/редактирование) — модалка на BaseModal: название + опциональная
// привязка учеников. Привязка догружается из /api/courses/{id} (в каталоге её нет).
export function CourseFormPopup({ course, open, onSaved, onClose }: CourseFormPopupProps) {
    const { students, isLoading: isLoadingStudents } = useTeacherStudents();
    const {
        name,
        studentIds,
        setName,
        setStudentIds,
        error,
        isSubmitting,
        submit,
        open: openForm,
    } = useCourseForm();

    // По открытию: сброс или загрузка данных курса (имя из каталога, привязка — из деталей).
    useEffect(() => {
        if (open) openForm(course);
    }, [open, course, openForm]);

    if (!open) return null;

    const handleSubmit = async () => {
        const saved = await submit();
        if (saved) onSaved();
    };

    return (
        <BaseModal
            open
            onClose={onClose}
            title={course ? 'Редактировать курс' : 'Создать курс'}
            content={
                <div className={styles.fields}>
                    <BaseInputText
                        label="Название"
                        isRequired
                        value={name}
                        maxLength={200}
                        placeholder="Название курса"
                        error={error ?? undefined}
                        disabled={isSubmitting}
                        onChange={(e) => setName(e.target.value)}
                    />
                    <BaseSelectMulti
                        label="Ученики"
                        options={students.map((student) => ({
                            value: String(student.id),
                            label: studentDisplayName(student),
                        }))}
                        value={studentIds.map(String)}
                        onChange={(ids) => setStudentIds(ids.map(Number))}
                        placeholder={isLoadingStudents ? 'Загрузка учеников…' : 'Выберите учеников'}
                        isDisabled={isSubmitting || isLoadingStudents}
                        isClearable
                        ariaLabel="Ученики курса"
                    />
                </div>
            }
            footer={
                <div className={styles.buttons}>
                    <button type="button" className={styles.cancelBtn} onClick={onClose} disabled={isSubmitting}>
                        Отмена
                    </button>
                    <button type="button" className={styles.saveBtn} onClick={handleSubmit} disabled={isSubmitting}>
                        {isSubmitting ? 'Сохранение…' : 'Сохранить'}
                    </button>
                </div>
            }
        />
    );
}
