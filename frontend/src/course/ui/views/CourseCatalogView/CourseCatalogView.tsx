import { AuthService } from '@/auth/services/AuthService.ts';
import { COURSE_SECTION_TABS } from '@/course/data';
import { useCoursesPage } from '@/course/hooks/useCoursesPage.ts';
import { CourseCard } from '@/course/ui/base/CourseCard/CourseCard.tsx';
import { CourseFormPopup } from '@/course/ui/widgets/CourseFormPopup/CourseFormPopup.tsx';
import { BaseConfirmModal } from '@/shared/ui-kit/BaseConfirmModal/BaseConfirmModal.tsx';
import { Loader } from '@/shared/ui-kit/Loader/Loader.tsx';
import { SectionTabs } from '@/shared/widgets/SectionTabs/SectionTabs.tsx';

import styles from './CourseCatalogView.module.scss';

// Каталог курсов общий: карточки курсов видят все учителя, правка/удаление — только
// владелец курса (админ может любой). Ученику каталог приходит уже отфильтрованным бэком.
export function CourseCatalogView() {
    const {
        courses,
        isLoading,
        error,
        formCourse,
        isFormOpen,
        deletingCourse,
        openCreateForm,
        openEditForm,
        closeForm,
        requestDelete,
        cancelDelete,
        handleFormSaved,
        confirmDelete,
        isDeleting,
    } = useCoursesPage();
    const isTeacher = AuthService.hasTeacherAccess();

    return (
        <div className={styles.page}>
            {isTeacher && <SectionTabs items={COURSE_SECTION_TABS} />}
            {/* Заголовка «Курсы» нет — страницу открывают табы; остаётся только кнопка создания. */}
            {isTeacher && (
                <div className={styles.header}>
                    <button type="button" className={styles.createBtn} onClick={openCreateForm}>
                        Создать курс
                    </button>
                </div>
            )}
            {error && <p className={styles.empty}>{error}</p>}
            {isLoading && <Loader />}
            {!isLoading && courses.length === 0 && !error && (
                <p className={styles.empty}>Пока нет курсов.</p>
            )}
            <div className={styles.courses}>
                {courses.map((course) => (
                    <CourseCard
                        key={course.id}
                        course={course}
                        canManage={isTeacher && AuthService.canManageResource(course.teacherId)}
                        onEdit={() => openEditForm(course)}
                        onDelete={() => requestDelete(course)}
                    />
                ))}
            </div>
            {isTeacher && isFormOpen && (
                <CourseFormPopup
                    course={formCourse}
                    open={isFormOpen}
                    onSaved={handleFormSaved}
                    onClose={closeForm}
                />
            )}
            <BaseConfirmModal
                open={deletingCourse !== null}
                title="Удалить курс"
                text={`Удалить курс «${deletingCourse?.name ?? ''}»? Уроки курса станут недоступны ученикам.`}
                confirmLabel={isDeleting ? 'Удаление…' : 'Удалить'}
                cancelLabel="Отмена"
                onConfirm={confirmDelete}
                onCancel={cancelDelete}
            />
        </div>
    );
}
