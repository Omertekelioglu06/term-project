"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createEpic, deleteEpic, setEpicArchived, updateEpic } from "./epics.js";
import { errorBody } from "./http.js";
import { createProject, deleteProject, setProjectArchived, updateProject } from "./projects.js";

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

export async function createProjectAction(_prev, formData) {
  try {
    const project = await createProject({
      name: formData.get("name"),
      description: formData.get("description"),
    });
    revalidatePath("/projects");
    redirect(`/projects/${project.id}`);
  } catch (error) {
    return failure(error);
  }
}

export async function updateProjectAction(_prev, formData) {
  const id = String(formData.get("id") ?? "");
  try {
    await updateProject(id, {
      name: formData.get("name"),
      description: formData.get("description"),
    });
    revalidatePath("/projects");
    revalidatePath(`/projects/${id}`);
    redirect(`/projects/${id}`);
  } catch (error) {
    return failure(error);
  }
}

export async function setProjectArchivedAction(_prev, formData) {
  const id = String(formData.get("id") ?? "");
  try {
    await setProjectArchived(id, formData.get("archived"));
    revalidatePath("/projects");
    revalidatePath(`/projects/${id}`);
    return {};
  } catch (error) {
    return failure(error);
  }
}

export async function deleteProjectAction(_prev, formData) {
  const blocked = requireConfirm(formData);
  if (blocked) return blocked;
  const id = String(formData.get("id") ?? "");
  try {
    await deleteProject(id);
    revalidatePath("/projects");
  } catch (error) {
    return failure(error);
  }
  redirect("/projects");
}

export async function deleteEpicAction(_prev, formData) {
  const blocked = requireConfirm(formData);
  if (blocked) return blocked;
  const projectId = String(formData.get("projectId") ?? "");
  const epicId = String(formData.get("epicId") ?? "");
  try {
    await deleteEpic(projectId, epicId);
    revalidatePath(`/projects/${projectId}`);
    revalidatePath(`/projects/${projectId}/requirements`);
  } catch (error) {
    return failure(error);
  }
  redirect(`/projects/${projectId}`);
}

export async function setEpicArchivedAction(_prev, formData) {
  const projectId = String(formData.get("projectId") ?? "");
  const epicId = String(formData.get("epicId") ?? "");
  try {
    await setEpicArchived(projectId, epicId, formData.get("archived"));
    revalidatePath(`/projects/${projectId}`);
    return {};
  } catch (error) {
    return failure(error);
  }
}

export async function createEpicAction(_prev, formData) {
  const projectId = String(formData.get("projectId") ?? "");
  try {
    await createEpic(projectId, {
      title: formData.get("title"),
      description: formData.get("description"),
      priority: formData.get("priority"),
    });
    revalidatePath(`/projects/${projectId}`);
    redirect(`/projects/${projectId}`);
  } catch (error) {
    return failure(error);
  }
}

export async function updateEpicAction(_prev, formData) {
  const projectId = String(formData.get("projectId") ?? "");
  const epicId = String(formData.get("epicId") ?? "");
  try {
    await updateEpic(projectId, epicId, {
      title: formData.get("title"),
      description: formData.get("description"),
      priority: formData.get("priority"),
    });
    revalidatePath(`/projects/${projectId}`);
    redirect(`/projects/${projectId}`);
  } catch (error) {
    return failure(error);
  }
}
