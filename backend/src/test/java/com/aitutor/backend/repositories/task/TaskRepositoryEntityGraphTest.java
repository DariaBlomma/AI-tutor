package com.aitutor.backend.repositories.task;

import com.aitutor.backend.entities.Task;
import org.hibernate.annotations.BatchSize;
import org.junit.jupiter.api.Test;
import org.springframework.data.jpa.repository.EntityGraph;

import java.lang.reflect.Method;
import java.util.Arrays;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Пункты задания (Task.items) — bag: при join fetch вместе с другими коллекциями Hibernate не убирает
 * дубли строк, и каждый пункт попадал в task.getItems() по разу на каждую комбинацию типа/темы/уровня
 * задания (у смешанного задания утверждения и пары ответов показывались дважды). Поэтому items
 * не входит в EntityGraph'ы репозитория и грузится отдельным батчевым запросом.
 */
class TaskRepositoryEntityGraphTest {

    @Test
    void entityGraphs_doNotJoinFetchItems() {
        List<Method> graphMethods = Arrays.stream(TaskRepository.class.getDeclaredMethods())
                .filter(method -> method.isAnnotationPresent(EntityGraph.class))
                .toList();

        assertThat(graphMethods).extracting(Method::getName).containsExactlyInAnyOrder(
                "findWithRelationsById", "findWithRelationsByPublicId", "findAllByIdIn", "findPageByIdIn");
        graphMethods.forEach(method -> assertThat(method.getAnnotation(EntityGraph.class).attributePaths())
                .as("EntityGraph метода %s", method.getName())
                .doesNotContain("items"));
    }

    @Test
    void items_areBatchLoaded_soListDoesNotQueryPerTask() throws NoSuchFieldException {
        BatchSize batchSize = Task.class.getDeclaredField("items").getAnnotation(BatchSize.class);

        assertThat(batchSize).as("@BatchSize на Task.items").isNotNull();
        assertThat(batchSize.size()).isGreaterThan(1);
    }
}
