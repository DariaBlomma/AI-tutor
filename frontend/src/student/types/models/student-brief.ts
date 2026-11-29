// GET /api/teacher/students -> StudentBriefResponse (ученик в списке для дропдауна/назначения).
// Владелец домена — student.
export interface StudentBrief {
    id: number;
    userName: string;
    firstName: string | null;
    lastName: string | null;
    email: string;
}
