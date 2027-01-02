import { useCallback } from 'react';
import { useNavigate } from '@tanstack/react-router';
import styles from './TeacherHomeView.module.scss';
import { useTeacherName } from '@/teacher/hooks/useTeacherName';
import { MOCK_TEACHER_STATS } from '@/teacher/data';
import { TeacherDayLessons } from '@/teacher/ui/widgets/TeacherDayLessons/TeacherDayLessons.tsx';

// Флаг временной верстки: true — показывать моковые блоки,
// false — скрыть всё, что оживёт только в будущих релизах.
const SHOW_TMP_DATA = true;

export function TeacherHomeView() {
    // Имя учителя — с бэкенда (логика вынесена в хук teacher/hooks/useTeacherName).
    const teacherName = useTeacherName();
    const navigate = useNavigate();

    const goToTasksBank = useCallback(() => {
        void navigate({ to: '/tasks-bank' });
    }, [navigate]);

    return (
        <div className={styles.page}>
            <div className={styles.header}>
                <h1>Доброе утро, {teacherName}</h1>
                {SHOW_TMP_DATA && <p>{MOCK_TEACHER_STATS.lessonsCountToday} урока сегодня</p>}
            </div>

            <div className={styles.section}>
                <div className={styles.sectionTitle}>Быстрые действия</div>
                <button type="button" className={styles.btn} onClick={goToTasksBank}>
                    Назначить ДЗ
                </button>
            </div>

            {SHOW_TMP_DATA && <TeacherDayLessons />}
        </div>
    );
}
