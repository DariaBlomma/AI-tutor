import { useState } from 'react';
import { BaseModal } from '@/shared/ui-kit/BaseModal/BaseModal.tsx';
import { BaseSelectMulti } from '@/shared/ui-kit/BaseSelectMulti/BaseSelectMulti.tsx';
import { DateTimePicker } from '@/shared/ui-kit/DateTimePicker/DateTimePicker.tsx';
import { Loader } from '@/shared/ui-kit/Loader/Loader.tsx';
import { IconAlert } from '@/shared/icons/IconAlert.tsx';
import { studentDisplayName } from '@/shared/utils/studentDisplayName.ts';
import { useAssignTaskToStudents } from '@/teacher/hooks/useAssignTaskToStudents.ts';
import { ExecutionVariant } from '@/task/types';
import { EXECUTION_VARIANT_LABELS, EXECUTION_VARIANT_VALUES } from '@/task/utils';
import type { AssignTaskTarget } from './TaskAssignPopup.types';
import styles from './TaskAssignPopup.module.scss';

interface TaskAssignPopupProps {
    open: boolean;
    onClose: () => void;
    /** Задания для назначения: одно (страница просмотра) или несколько (bulk-выбор в банке). */
    tasks: AssignTaskTarget[];
    /** Колбэк, вызываемый после успешного назначения (перезагрузка данных). */
    onAssignSuccess?: () => void;
}

export function TaskAssignPopup({ open, onClose, tasks, onAssignSuccess }: TaskAssignPopupProps) {
    const { students, isLoadingStudents, isAssigning, error, lastResult, assign } = useAssignTaskToStudents(open);

    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    // Храним deadline как единую строку, как и раньше
    const [deadline, setDeadline] = useState('');
    const [variant, setVariant] = useState<ExecutionVariant>(ExecutionVariant.TRAINING);

    const handleAssign = async () => {
        // deadline уже в правильном формате 'YYYY-MM-DDTHH:mm' или ''
        const message = await assign(tasks.map((t) => t.id), selectedIds, deadline || null, variant);

        if (!message) {
            // Успех — вызываем колбэк для перезагрузки данных, закрываем попап и сбрасываем форму.
            onAssignSuccess?.();
            setSelectedIds([]);
            setDeadline('');
            setVariant(ExecutionVariant.TRAINING);
            onClose();
        }
    };

    return (
        <BaseModal
            open={open}
            onClose={onClose}
            title="Назначить задания"
            content={
                <>
                    <div className={styles.alert}>
                        <IconAlert className={styles.alertIcon} />
                        <span>Выберите учеников и время, до которого задание актуально.</span>
                    </div>

                    {error && <div className={styles.notice}>{error}</div>}
                    {lastResult && !error && (
                        <div className={styles.success}>
                            Назначено: {lastResult.createdCount}, пропущено дублей: {lastResult.skippedDuplicateCount}.
                        </div>
                    )}

                    {isLoadingStudents && <Loader />}
                    {!isLoadingStudents && !students.length && (
                        <div className={styles.empty}>У вас пока нет учеников.</div>
                    )}
                    {!isLoadingStudents && students.length > 0 && (
                        <div className={styles.field}>
                            <span className={styles.fieldLabel}>Ученики</span>
                            <BaseSelectMulti
                                options={students.map((student) => ({
                                    value: String(student.id),
                                    label: studentDisplayName(student),
                                }))}
                                value={selectedIds.map(String)}
                                onChange={(ids) => setSelectedIds(ids.map(Number))}
                                placeholder="Выберите учеников"
                                isDisabled={isAssigning}
                                isClearable
                                ariaLabel="Ученики для назначения"
                            />
                        </div>
                    )}
                    <div className={styles.field}>
                        <span className={styles.fieldLabel}>Вариант выполнения</span>
                        <div className={styles.variantSwitch} role="radiogroup" aria-label="Вариант выполнения">
                            {EXECUTION_VARIANT_VALUES.map((value) => (
                                <button
                                    key={value}
                                    type="button"
                                    role="radio"
                                    aria-checked={variant === value}
                                    className={`${styles.variantOption} ${variant === value ? styles.variantActive : ''}`}
                                    disabled={isAssigning}
                                    onClick={() => setVariant(value)}
                                >
                                    {EXECUTION_VARIANT_LABELS[value]}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className={styles.field}>
                        <span className={styles.fieldLabel}>Актуально до (необязательно)</span>
                        <DateTimePicker value={deadline} onChange={setDeadline} />
                    </div>
                </>
            }
            footer={
                <div className={styles.buttons}>
                    <button type="button" className={styles.cancelBtn} onClick={onClose}>
                        Отмена
                    </button>
                    <button
                        type="button"
                        className={styles.submitBtn}
                        disabled={isAssigning || !selectedIds.length}
                        onClick={() => void handleAssign()}
                    >
                        {isAssigning ? 'Назначение…' : 'Назначить'}
                    </button>
                </div>
            }
        />
    );
}
