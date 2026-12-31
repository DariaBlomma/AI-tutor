import { useQuery } from '@tanstack/react-query';

import { extractErrorMessage } from '@/core/api/utils/errors';
import { DictionaryService } from '@/dictionary/services';
import type { UseVocabularyAttemptReportResult } from '@/dictionary/types';

/** Детальный отчёт по попытке (GET /api/student/vocabularies/attempts/{id}). */
export function useVocabularyAttemptReport(attemptId: number): UseVocabularyAttemptReportResult {
    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ['student-dictionaries', 'attempt', attemptId],
        queryFn: () => DictionaryService.getAttemptReport(attemptId),
    });

    return {
        report: data ?? null,
        isLoading,
        error: error ? extractErrorMessage(error as Error) : null,
        reload: () => void refetch(),
    };
}
