import { useMemo, useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { AuthService } from '@/auth/services/AuthService.ts';
import { useTeacherCourses } from '@/teacher/hooks/useTeacherCourses';
import { TaskCourseSelectMulti } from '@/task/ui/widgets/TaskCourseSelectMulti/TaskCourseSelectMulti.tsx';
import { useTaskDetail } from '@/task/hooks/useTaskDetail';
import { useTaskDetailCourses } from '@/task/hooks/useTaskDetailCourses';
import { useIsTeacher } from '@/task/hooks/useIsTeacher';
import { Loader } from '@/shared/ui-kit/Loader/Loader';
import { BaseRichTextViewer } from '@/shared/ui-kit/BaseRichTextViewer/BaseRichTextViewer.tsx';
import { isRichTextBlank } from '@/shared/utils';
import { TaskPreviewChips } from '@/task/ui/widgets/TaskPreviewChips/TaskPreviewChips';
import { TaskSourceLine } from '@/task/ui/widgets/TaskSourceLine/TaskSourceLine';
import { TaskAssignPopup } from '@/task/ui/widgets/TaskAssignPopup/TaskAssignPopup';
import { BackLink } from '@/shared/widgets/BackLink/BackLink.tsx';
import { TaskDetailItem } from '@/task/ui/widgets/TaskDetailItem/TaskDetailItem';
import { TaskListeningMaterial } from '@/task/ui/widgets/TaskListeningMaterial/TaskListeningMaterial';
import { TaskTranscript } from '@/task/ui/widgets/TaskTranscript/TaskTranscript.tsx';
import { TaskDescriptionView } from '@/task/ui/widgets/TaskDescriptionView/TaskDescriptionView.tsx';
import { TaskCriteriaBlock } from '@/task/ui/widgets/TaskCriteriaBlock/TaskCriteriaBlock.tsx';
import { TaskImagesRow } from '@/task/ui/widgets/TaskImagesRow/TaskImagesRow.tsx';
import { TaskEssayVariants } from '@/task/ui/widgets/TaskEssayVariants/TaskEssayVariants.tsx';
import { StudentAssignmentBadgeContainer } from '@/student/ui/widgets/StudentAssignmentBadgeContainer/StudentAssignmentBadgeContainer.tsx';
import { parseTaskContext } from '@/task/utils/parseTaskContent';
import styles from './TaskDetailView.module.scss';

interface TaskDetailViewProps {
    publicId: string;
}

// Экран «Просмотр задания»: максимум подробностей — название, описание (инструкция),
// материал (для аудирования — плеер и расшифровка записи), все пункты; правильный ответ —
// под каждым пунктом (только учителю).
// Чипы (типы/темы/механики/Mixed) показываются один раз в шапке, под publicId —
// переиспользуется компонент TaskPreviewChips со списком банка; механику в каждом пункте не дублируем.
// Быстрые действия учителя: назначение ученику, редактирование и inline-мультиселект курсов.
export function TaskDetailView({ publicId }: TaskDetailViewProps) {
    const isTeacher = useIsTeacher();
    const { task, isLoading, isError, error, reload } = useTaskDetail(publicId);
    // Правка — владельцу и админу (бэк это же проверяет, 403). Назначение — любому учителю.
    const canEdit = Boolean(isTeacher && AuthService.canManageResource(task?.createdById));

    // Перезагрузка при каждом входе на экран: после сохранения на странице редактирования
    // просмотр обязан показать свежие данные (useTaskDetail кэша не имеет — staleTime: 0).
    useEffect(() => {
        reload();
    }, [reload]);

    // Inline-мультиселект курсов: все курсы учителя + предвыбранные из task.courseIds.
    const [assignPopupOpen, setAssignPopupOpen] = useState(false);

    const { courses: teacherCourses, isLoading: coursesLoading, createCourse } = useTeacherCourses(true);

    const { selectedCourseIds, actionError, handleCourseChange } = useTaskDetailCourses(task?.id, task?.courseIds);

    const courseNames = useMemo(
        () => (task?.courseIds ?? [])
            .slice(0, 3)
            .map((id) => teacherCourses.find((c) => c.id === id)?.name)
            .filter(Boolean) as string[],
        [task?.courseIds, teacherCourses],
    );

    const courseOptions = useMemo(
        () => teacherCourses.map((c) => ({ value: String(c.id), label: c.name })),
        [teacherCourses],
    );

    if (isLoading) {
        return (
            <div className={styles.page}>
                <BackLink to="/tasks-bank" label="К заданиям" />
                <Loader />
            </div>
        );
    }

    // Ошибка запроса и «задание не найдено» — разные состояния: у ошибки показываем её текст,
    // иначе пустой результат трактуем как «не найдено» (без красного стиля).
    if (isError || !task) {
        return (
            <div className={styles.page}>
                <BackLink to="/tasks-bank" label="К заданиям" />
                <div className={isError ? styles.error : styles.notice}>{error ?? 'Задание не найдено.'}</div>
            </div>
        );
    }

    const context = parseTaskContext(task.context);

    return (
        <div className={styles.page}>
            <BackLink to="/tasks-bank" label="К заданиям" />

            <div className={styles.header}>
                <h1>{task.name?.trim() || 'Без названия'}</h1>
                <p className={styles.publicIdText}>{task.publicId}</p>
                <div className={styles.chips}>
                    <TaskPreviewChips levels={task.levels} examType={task.examType} grammarTypes={task.taskTypes} topics={task.topics} mechanic={task.mechanic} examMechanicName={task.examMechanicName} isMixed={task.isMixed} courseNames={courseNames} />
                    <TaskSourceLine source={task.source} sourceUrl={task.sourceUrl} />
                </div>
            </div>

            {/* Быстрые действия учителя: назначение, редактирование, курсы. */}
            {isTeacher && (
                <div className={styles.actions}>
                    <div className={styles.assignRow}>
                        <button type="button" className={styles.actionBtn} onClick={() => setAssignPopupOpen(true)}>
                            Назначить ученику
                        </button>
                        <StudentAssignmentBadgeContainer taskId={task.id} />
                    </div>
                    {/* Переход на страницу редактирования (роут /tasks-bank/edit/$publicId). */}
                    {canEdit && (
                        <Link to="/tasks-bank/edit/$publicId" params={{ publicId: task.publicId }} className={styles.actionBtn}>
                            Редактировать
                        </Link>
                    )}
                    <div className={styles.courseSelect}>
                        {actionError && <div className={styles.error}>{actionError}</div>}
                        <TaskCourseSelectMulti
                            options={courseOptions}
                            value={selectedCourseIds}
                            onChange={handleCourseChange}
                            placeholder={'Выберите курсы'}
                            isDisabled={coursesLoading}
                            ariaLabel="Курсы для задания"
                            onCreateCourse={createCourse}
                        />
                    </div>
                </div>
            )}

            {task.instruction && (
                <section className={styles.section}>
                    <h2 className={styles.sectionTitle}>Описание</h2>
                    <p className={styles.instruction}>{task.instruction}</p>
                </section>
            )}

            {context && (
                <section className={styles.section}>
                    <h2 className={styles.sectionTitle}>Материал</h2>
                    {context.type === 'AUDIO' && context.url ? (
                        <>
                            <TaskListeningMaterial audioUrl={context.url} title={context.title} />
                            <TaskTranscript transcript={context.transcript} className={styles.transcript} />
                        </>
                    ) : context.type === 'SPEAKING' ? (
                        <>
                            {/* Задание ручной проверки с текстом (монолог/чтение вслух/письмо):
                                описание + картинки рядом (у ЕГЭ ровно 2) */}
                            <TaskDescriptionView description={context.description} className={styles.transcript} />
                            <TaskImagesRow imageUrls={context.imageUrls} className={styles.transcript} />
                        </>
                    ) : context.type === 'ESSAY' ? (
                        <>
                            {/* Эссе: два варианта задания (таблица и график) */}
                            <TaskEssayVariants
                                tableDescription={context.tableDescription}
                                chartDescription={context.chartDescription}
                                imageUrls={context.imageUrls}
                            />
                        </>
                    ) : (
                        <>
                            {/* Заголовок текста (context.title) не показываем — достаточно названия задания. */}
                            {context.text && !isRichTextBlank(context.text) && (
                                <div className={styles.materialText}>
                                    <BaseRichTextViewer value={context.text} />
                                </div>
                            )}
                            {/* Банк слов gap fill (tasks.context.wordBank) — общий список слов упражнения */}
                            {context.wordBank?.length ? (
                                <p className={styles.wordBank}>
                                    <span className={styles.wordBankLabel}>Слова:</span> {context.wordBank.join(', ')}
                                </p>
                            ) : null}
                        </>
                    )}
                </section>
            )}

            {/* Критерии оценки экзамен-механики (HTML из каталога) — учителю при просмотре задания. */}
            {isTeacher && <TaskCriteriaBlock criteria={task.examMechanicCriteria} className={styles.transcript} />}

            {/* Только учитель: правильные ответы задания (ученик их не видит) — под каждым пунктом.
                У устного «Интервью» пунктов нет — секция не рисуется вовсе. */}
            {task.items.length > 0 && (
                <section className={styles.section}>
                    <h2 className={styles.sectionTitle}>Пункты ({task.items.length})</h2>
                    <ol className={styles.items}>
                        {task.items.map((item) => (
                            <TaskDetailItem key={item.id} item={item} mechanic={task.mechanic ?? 'WORD_FORMATION'} showAnswers={isTeacher} />
                        ))}
                    </ol>
                </section>
            )}

            {isTeacher && assignPopupOpen && (
                <TaskAssignPopup open onClose={() => setAssignPopupOpen(false)} tasks={[{ id: task.id, name: task.name }]} />
            )}
        </div>
    );
}
