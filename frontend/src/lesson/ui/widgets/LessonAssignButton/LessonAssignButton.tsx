import { AuthService } from '@/auth/services/AuthService.ts';

import styles from './LessonAssignButton.module.scss';

// Кнопка «Назначить все задания» — видна только учителю, вверху урока.
// Пока вёрстка: логика назначения (TaskAssignPopup со всеми заданиями урока)
// подключается на этапе 2 плана (docs/create-static-lessons.md).
export function LessonAssignButton() {
    if (!AuthService.hasTeacherAccess()) {
        return null;
    }

    return (
        <div className={styles.row}>
            <button type="button" className={styles.button}>
                Назначить все задания
            </button>
        </div>
    );
}
