import { useMemo } from "react";
import { useAppEngine } from "../../core/appEngine";

export function useProjectEngine(projectsSource) {
  const { state, dispatch } = useAppEngine();
  const { selection, ui } = state;
  const { selectedProjectId, selectedProjectIds } = selection;
  const { detailProjectId } = ui;

  const projects = projectsSource || state.projects;

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) || null,
    [projects, selectedProjectId]
  );

  const selectedProjects = useMemo(
    () => projects.filter((p) => selectedProjectIds.includes(p.id)),
    [projects, selectedProjectIds]
  );

  const detailProject = useMemo(
    () => projects.find((p) => p.id === detailProjectId) || null,
    [detailProjectId, projects]
  );

  function setSelectedProject(project) {
    dispatch({
      type: "SET_SELECTED_PROJECT",
      payload: project ? project.id : null,
    });
  }

  function toggleProjectSelection(project) {
    const id = project.id;
    const set = new Set(selectedProjectIds);
    if (set.has(id)) set.delete(id);
    else set.add(id);
    dispatch({
      type: "SET_SELECTED_PROJECT_IDS",
      payload: Array.from(set),
    });
  }

  function clearSelection() {
    dispatch({ type: "CLEAR_SELECTIONS" });
  }

  function setSelectedProjectIds(ids = []) {
    dispatch({
      type: "SET_SELECTED_PROJECT_IDS",
      payload: Array.isArray(ids) ? ids : [],
    });
  }

  function openProjectDetail(project) {
    if (!project) return;
    dispatch({ type: "SET_SELECTED_PROJECT", payload: project.id });
    dispatch({ type: "OPEN_PROJECT_DETAIL", payload: project.id });
  }

  function openProjectDetailById(id) {
    if (!id) return;
    const found = projects.find((p) => p.id === id);
    if (found) {
      openProjectDetail(found);
    }
  }

  function closeProjectDetail() {
    dispatch({ type: "CLOSE_PROJECT_DETAIL" });
  }

  const cardsToPrint = useMemo(() => {
    if (selectedProjects.length > 0) return selectedProjects;
    if (selectedProject) return [selectedProject];
    return [];
  }, [selectedProject, selectedProjects]);

  return {
    selectedProject,
    selectedProjects,
    selectedProjectIds,
    setSelectedProject,
    toggleProjectSelection,
    setSelectedProjectIds,
    clearSelection,
    cardsToPrint,
    openProjectDetail,
    openProjectDetailById,
    closeProjectDetail,
    detailProject,
    detailProjectId,
  };
}
