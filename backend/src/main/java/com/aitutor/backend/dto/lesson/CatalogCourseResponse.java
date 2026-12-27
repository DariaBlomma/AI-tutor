package com.aitutor.backend.dto.lesson;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/** Курс учебного каталога с уроками (сортировка по sort_order). */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CatalogCourseResponse {

    private Long id;

    private String name;

    private List<LessonSummaryResponse> lessons;
}
