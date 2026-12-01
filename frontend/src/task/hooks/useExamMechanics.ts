import { useEffect, useState } from 'react';
import { extractErrorMessage } from '@/core/api/utils/errors';
import { ExamMechanicsService } from '@/task/services/ExamMechanicsService';
import type { ExamMechanicDropdownItem, ExamType } from '@/task/types';

export interface UseExamMechanicsResult {
    /** ACTIVE-механики выбранного экзамена (для examType=NONE/null — пусто). */
    mechanics: ExamMechanicDropdownItem[];
    isLoading: boolean;
    error: string | null;
}

/**
 * Drop-down экзамен-механик для формы создания: перезагружается при смене examType.
 * Для обычного задания (NONE) и до выбора экзамена список пустой, запрос не отправляется.
 */
export function useExamMechanics(examType: ExamType | null): UseExamMechanicsResult {
    const [mechanics, setMechanics] = useState<ExamMechanicDropdownItem[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (examType == null || examType === 'NONE') {
            setMechanics([]);
            setError(null);
            setIsLoading(false);
            return;
        }

        let active = true;
        setIsLoading(true);
        ExamMechanicsService.getActive(examType)
            .then((data) => {
                if (!active) return;
                setMechanics(data);
                setError(null);
            })
            .catch((e) => {
                if (!active) return;
                setMechanics([]);
                setError(extractErrorMessage(e as Error));
            })
            .finally(() => {
                if (active) setIsLoading(false);
            });

        return () => {
            active = false;
        };
    }, [examType]);

    return { mechanics, isLoading, error };
}
