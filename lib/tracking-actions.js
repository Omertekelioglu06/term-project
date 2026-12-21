"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { errorBody } from "./http.js";
import {
  addSprintRequirement,
  createSprint,
  deleteSprint,
  listSprintIdsForRequirement,
  removeSprintRequirement,
  updateSprint,
} from "./sprints.js";
import {
  addStep,
  copyScenario,
  createScenario,
  deleteScenario,
  deleteStep,
  moveStep,
  updateScenario,
  updateStep,
} from "./scenarios.js";
import { createRequirement, deleteRequirement, updateRequirement } from "./requirements.js";
import { saveRunResults, startRun } from "./runs.js";

function requireConfirm(formData) {
  if (formData.get("confirm") !== "yes") {
    return { error: "Confirm the delete before continuing." };
  }
  return null;
}

function rethrowNext(error) {
  const digest = error?.digest;
  if (typeof digest === "string" && digest.startsWith("NEXT_")) throw error;
}

function failure(error) {
  rethrowNext(error);
  const mapped = errorBody(error);
  return { error: mapped.body.error, details: mapped.body.details };
}

function refresh(projectId, paths) {
  revalidatePath(`/projects/${projectId}`);
  revalidatePath(`/projects/${projectId}/requirements`);
  revalidatePath(`/projects/${projectId}/sprints`);
  for (const path of paths) revalidatePath(path);
}

export async function createRequirementAction(_prev, formData) {
  const projectId = String(formData.get("projectId") ?? "");
  const epicId = String(formData.get("epicId") ?? "");
  try {
    const id = await createRequirement(projectId, epicId, {
      title: formData.get("title"),
      description: formData.get("description"),
      acceptanceCriteria: formData.get("acceptanceCriteria"),
    });
    refresh(projectId, [`/projects/${projectId}/requirements/${id}`]);
    redirect(`/projects/${projectId}/requirements/${id}`);
  } catch (error) {
    return failure(error);
  }
}

export async function updateRequirementAction(_prev, formData) {
  const projectId = String(formData.get("projectId") ?? "");
  const requirementId = String(formData.get("requirementId") ?? "");
  try {
    await updateRequirement(projectId, requirementId, {
      title: formData.get("title"),
      description: formData.get("description"),
      acceptanceCriteria: formData.get("acceptanceCriteria"),
    });
    const sprintIds = await listSprintIdsForRequirement(requirementId);
    refresh(projectId, [
      `/projects/${projectId}/requirements/${requirementId}`,
      ...sprintIds.map((sprintId) => `/projects/${projectId}/sprints/${sprintId}`),
    ]);
    redirect(`/projects/${projectId}/requirements/${requirementId}`);
  } catch (error) {
    return failure(error);
  }
}

export async function deleteRequirementAction(_prev, formData) {
  const blocked = requireConfirm(formData);
  if (blocked) return blocked;
  const projectId = String(formData.get("projectId") ?? "");
  const requirementId = String(formData.get("requirementId") ?? "");
  try {
    await deleteRequirement(projectId, requirementId);
    refresh(projectId, []);
  } catch (error) {
    return failure(error);
  }
  redirect(`/projects/${projectId}/requirements`);
}

export async function deleteScenarioAction(_prev, formData) {
  const blocked = requireConfirm(formData);
  if (blocked) return blocked;
  const projectId = String(formData.get("projectId") ?? "");
  const scenarioId = String(formData.get("scenarioId") ?? "");
  let requirementId = "";
  try {
    requirementId = await deleteScenario(projectId, scenarioId);
    refresh(projectId, [`/projects/${projectId}/requirements/${requirementId}`, `/projects/${projectId}/tests`]);
  } catch (error) {
    return failure(error);
  }
  redirect(`/projects/${projectId}/requirements/${requirementId}`);
}

export async function deleteSprintAction(_prev, formData) {
  const blocked = requireConfirm(formData);
  if (blocked) return blocked;
  const projectId = String(formData.get("projectId") ?? "");
  const sprintId = String(formData.get("sprintId") ?? "");
  try {
    await deleteSprint(projectId, sprintId);
    refresh(projectId, []);
  } catch (error) {
    return failure(error);
  }
  redirect(`/projects/${projectId}/sprints`);
}

export async function createScenarioAction(_prev, formData) {
  const projectId = String(formData.get("projectId") ?? "");
  const requirementId = String(formData.get("requirementId") ?? "");
  try {
    const id = await createScenario(projectId, requirementId, {
      title: formData.get("title"),
      precondition: formData.get("precondition"),
    });
    refresh(projectId, [`/projects/${projectId}/requirements/${requirementId}`, `/projects/${projectId}/scenarios/${id}`]);
    redirect(`/projects/${projectId}/scenarios/${id}`);
  } catch (error) {
    return failure(error);
  }
}

export async function updateScenarioAction(_prev, formData) {
  const projectId = String(formData.get("projectId") ?? "");
  const scenarioId = String(formData.get("scenarioId") ?? "");
  try {
    await updateScenario(projectId, scenarioId, {
      title: formData.get("title"),
      precondition: formData.get("precondition"),
    });
    refresh(projectId, [`/projects/${projectId}/scenarios/${scenarioId}`]);
    redirect(`/projects/${projectId}/scenarios/${scenarioId}`);
  } catch (error) {
    return failure(error);
  }
}

export async function addStepAction(_prev, formData) {
  const projectId = String(formData.get("projectId") ?? "");
  const scenarioId = String(formData.get("scenarioId") ?? "");
  try {
    await addStep(projectId, scenarioId, {
      instruction: formData.get("instruction"),
      expectedResult: formData.get("expectedResult"),
    });
    refresh(projectId, [`/projects/${projectId}/scenarios/${scenarioId}`]);
    return {};
  } catch (error) {
    return failure(error);
  }
}

export async function updateStepAction(_prev, formData) {
  const projectId = String(formData.get("projectId") ?? "");
  const scenarioId = String(formData.get("scenarioId") ?? "");
  const stepId = String(formData.get("stepId") ?? "");
  try {
    await updateStep(projectId, scenarioId, stepId, {
      instruction: formData.get("instruction"),
      expectedResult: formData.get("expectedResult"),
    });
    refresh(projectId, [`/projects/${projectId}/scenarios/${scenarioId}`]);
    return {};
  } catch (error) {
    return failure(error);
  }
}

export async function deleteStepAction(formData) {
  const projectId = String(formData.get("projectId") ?? "");
  const scenarioId = String(formData.get("scenarioId") ?? "");
  await deleteStep(projectId, scenarioId, String(formData.get("stepId") ?? ""));
  refresh(projectId, [`/projects/${projectId}/scenarios/${scenarioId}`]);
}

export async function moveStepAction(formData) {
  const projectId = String(formData.get("projectId") ?? "");
  const scenarioId = String(formData.get("scenarioId") ?? "");
  await moveStep(projectId, scenarioId, String(formData.get("stepId") ?? ""), formData.get("direction"));
  refresh(projectId, [`/projects/${projectId}/scenarios/${scenarioId}`]);
}

export async function copyScenarioAction(formData) {
  const projectId = String(formData.get("projectId") ?? "");
  const scenarioId = String(formData.get("scenarioId") ?? "");
  const copyId = await copyScenario(projectId, scenarioId);
  refresh(projectId, [`/projects/${projectId}/scenarios/${copyId}`]);
  redirect(`/projects/${projectId}/scenarios/${copyId}`);
}

export async function startRunAction(formData) {
  const projectId = String(formData.get("projectId") ?? "");
  const scenarioId = String(formData.get("scenarioId") ?? "");
  const runId = await startRun(projectId, scenarioId);
  refresh(projectId, [`/projects/${projectId}/scenarios/${scenarioId}`, `/projects/${projectId}/runs/${runId}`]);
  redirect(`/projects/${projectId}/runs/${runId}`);
}

export async function saveRunAction(_prev, formData) {
  const projectId = String(formData.get("projectId") ?? "");
  const runId = String(formData.get("runId") ?? "");
  const requirementId = String(formData.get("requirementId") ?? "");
  let scenarioId = "";
  try {
    const results = formData.getAll("stepId").map((stepId) => ({
      stepId: String(stepId),
      result: formData.get(`result:${stepId}`),
      actualResult: formData.get(`actual:${stepId}`),
      explanation: formData.get(`explanation:${stepId}`),
    }));
    const saved = await saveRunResults(projectId, runId, results);
    scenarioId = saved.scenarioId;
    const sprintIds = requirementId ? await listSprintIdsForRequirement(requirementId) : [];
    refresh(projectId, [
      `/projects/${projectId}/runs/${runId}`,
      `/projects/${projectId}/scenarios/${scenarioId}`,
      `/projects/${projectId}/requirements/${requirementId}`,
      ...sprintIds.map((sprintId) => `/projects/${projectId}/sprints/${sprintId}`),
    ]);
  } catch (error) {
    return failure(error);
  }
  redirect(`/projects/${projectId}/scenarios/${scenarioId}`);
}

export async function createSprintAction(_prev, formData) {
  const projectId = String(formData.get("projectId") ?? "");
  try {
    const id = await createSprint(projectId, {
      name: formData.get("name"),
      goal: formData.get("goal"),
      startsOn: formData.get("startsOn"),
      endsOn: formData.get("endsOn"),
      status: formData.get("status"),
    });
    refresh(projectId, [`/projects/${projectId}/sprints/${id}`]);
    redirect(`/projects/${projectId}/sprints/${id}`);
  } catch (error) {
    return failure(error);
  }
}

export async function updateSprintAction(_prev, formData) {
  const projectId = String(formData.get("projectId") ?? "");
  const sprintId = String(formData.get("sprintId") ?? "");
  try {
    await updateSprint(projectId, sprintId, {
      name: formData.get("name"),
      goal: formData.get("goal"),
      startsOn: formData.get("startsOn"),
      endsOn: formData.get("endsOn"),
      status: formData.get("status"),
    });
    refresh(projectId, [`/projects/${projectId}/sprints/${sprintId}`]);
    return {};
  } catch (error) {
    return failure(error);
  }
}

export async function addSprintRequirementAction(formData) {
  const projectId = String(formData.get("projectId") ?? "");
  const sprintId = String(formData.get("sprintId") ?? "");
  await addSprintRequirement(projectId, sprintId, String(formData.get("requirementId") ?? ""));
  refresh(projectId, [`/projects/${projectId}/sprints/${sprintId}`]);
}

export async function removeSprintRequirementAction(formData) {
  const projectId = String(formData.get("projectId") ?? "");
  const sprintId = String(formData.get("sprintId") ?? "");
  await removeSprintRequirement(projectId, sprintId, String(formData.get("requirementId") ?? ""));
  refresh(projectId, [`/projects/${projectId}/sprints/${sprintId}`]);
}
