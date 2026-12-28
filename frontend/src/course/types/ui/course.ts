// Пропсы UI курса (каталог, карточка, форма, страница курса).

import type { CourseCatalogCourse } from '@/course/types/models';

/** Пропсы карточки курса в каталоге. */
export interface CourseCardProps {
    course: CourseCatalogCourse;
    /** Действия владельца (учитель): карандаш и удаление. Без них карточка — просто ссылка. */
    canManage?: boolean;
    /** Открыть форму редактирования курса. */
    onEdit?: () => void;
    /** Открыть подтверждение удаления курса. */
    onDelete?: () => void;
}

/** Пропсы формы курса (создание/редактирование): имя + опциональная привязка учеников. */
export interface CourseFormPopupProps {
    /** Курс из каталога; null — режим создания. */
    course: CourseCatalogCourse | null;
    open: boolean;
    /** Сохранение прошло успешно (родитель обновляет каталог и закрывает форму). */
    onSaved: () => void;
    onClose: () => void;
}

/** Пропсы страницы курса (список уроков + форма создания урока у учителя). */
export interface CourseDetailViewProps {
    course: CourseCatalogCourse;
}

/** Пропсы таба «Уроки» внутри «Курсов» (учитель): уроки, сгруппированные по курсам. */
export interface CourseLessonsViewProps {
    courses: CourseCatalogCourse[];
}
