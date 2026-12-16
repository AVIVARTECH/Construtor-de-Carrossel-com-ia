export type WorkspaceRole = 'owner' | 'editor' | 'reviewer' | 'viewer';

export type WorkspaceAction =
  | 'workspace:read'
  | 'piece:create'
  | 'piece:edit'
  | 'comment:add'
  | 'piece:submit_review'
  | 'piece:approve'
  | 'member:manage';

export type PieceApprovalStatus =
  | 'rascunho'
  | 'em_revisao'
  | 'ajustes_solicitados'
  | 'aprovado';

export interface WorkspaceMember {
  userId: string;
  displayName: string;
  role: WorkspaceRole;
  addedAtIso: string;
}

export interface WorkspaceSpec {
  id: string;
  name: string;
  description: string;
  members: WorkspaceMember[];
  createdAtIso: string;
}

export interface EditorialReviewComment {
  id: string;
  workspaceId: string;
  pieceId: string;
  slideNumber: number | null;
  authorId: string;
  authorName: string;
  assigneeId: string | null;
  body: string;
  resolved: boolean;
  createdAtIso: string;
}

export interface CollaborationAuditEvent {
  id: string;
  workspaceId: string;
  pieceId: string;
  actorId: string;
  actorRole: WorkspaceRole;
  action: string;
  detail: string;
  timestampIso: string;
}

export interface PieceCollaborationRecord {
  pieceId: string;
  workspaceId: string;
  title: string;
  assigneeId: string | null;
  approvalStatus: PieceApprovalStatus;
  approvedBy: string | null;
  approvedAtIso: string | null;
  updatedAtIso: string;
}

export interface CollaborationStoreState {
  schemaVersion: 1;
  activeWorkspaceId: string;
  workspaces: WorkspaceSpec[];
  pieces: PieceCollaborationRecord[];
  comments: EditorialReviewComment[];
  auditLog: CollaborationAuditEvent[];
}

export const COLLABORATION_STORAGE_KEY = 'carrossel-ia-workspaces-v1';

const ROLE_PERMISSIONS: Record<WorkspaceRole, ReadonlySet<WorkspaceAction>> = {
  owner: new Set([
    'workspace:read',
    'piece:create',
    'piece:edit',
    'comment:add',
    'piece:submit_review',
    'piece:approve',
    'member:manage',
  ]),
  editor: new Set([
    'workspace:read',
    'piece:create',
    'piece:edit',
    'comment:add',
    'piece:submit_review',
  ]),
  reviewer: new Set(['workspace:read', 'comment:add', 'piece:approve']),
  viewer: new Set(['workspace:read']),
};

export function createDefaultCollaborationState(ownerUserId = 'local-owner', ownerName = 'Criador Principal'): CollaborationStoreState {
  const now = new Date().toISOString();
  return {
    schemaVersion: 1,
    activeWorkspaceId: 'workspace-padrao',
    workspaces: [
      {
        id: 'workspace-padrao',
        name: 'Espaço Editorial Principal',
        description: 'Workspace padrão local com isolamento por espaço e trilha de revisão.',
        members: [
          { userId: ownerUserId, displayName: ownerName, role: 'owner', addedAtIso: now },
        ],
        createdAtIso: now,
      },
    ],
    pieces: [],
    comments: [],
    auditLog: [],
  };
}

export function getMemberRoleInWorkspace(
  state: CollaborationStoreState,
  workspaceId: string,
  userId: string
): WorkspaceRole | null {
  const ws = state.workspaces.find((w) => w.id === workspaceId);
  if (!ws) return null;
  const member = ws.members.find((m) => m.userId === userId);
  return member ? member.role : null;
}

export function canPerformWorkspaceAction(
  state: CollaborationStoreState,
  workspaceId: string,
  userId: string,
  action: WorkspaceAction
): boolean {
  const role = getMemberRoleInWorkspace(state, workspaceId, userId);
  if (!role) return false;
  return ROLE_PERMISSIONS[role].has(action);
}

/**
 * Strict workspace data isolation: returns only records belonging to a workspace
 * that the specified user is explicitly authorized to read.
 */
export function getAuthorizedWorkspaceData(
  state: CollaborationStoreState,
  workspaceId: string,
  userId: string
): {
  authorized: boolean;
  role: WorkspaceRole | null;
  pieces: PieceCollaborationRecord[];
  comments: EditorialReviewComment[];
  auditLog: CollaborationAuditEvent[];
} {
  const role = getMemberRoleInWorkspace(state, workspaceId, userId);
  if (!role || !ROLE_PERMISSIONS[role].has('workspace:read')) {
    return { authorized: false, role: null, pieces: [], comments: [], auditLog: [] };
  }
  return {
    authorized: true,
    role,
    pieces: state.pieces.filter((p) => p.workspaceId === workspaceId),
    comments: state.comments.filter((c) => c.workspaceId === workspaceId),
    auditLog: state.auditLog.filter((e) => e.workspaceId === workspaceId),
  };
}

export function createWorkspace(
  state: CollaborationStoreState,
  input: { name: string; description?: string; ownerId: string; ownerName: string }
): { state: CollaborationStoreState; workspaceId: string } {
  const now = new Date().toISOString();
  const workspaceId = `ws-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const ws: WorkspaceSpec = {
    id: workspaceId,
    name: input.name.trim().slice(0, 80) || 'Novo Espaço Editorial',
    description: (input.description || '').trim().slice(0, 200),
    members: [{ userId: input.ownerId, displayName: input.ownerName, role: 'owner', addedAtIso: now }],
    createdAtIso: now,
  };
  return {
    workspaceId,
    state: {
      ...state,
      workspaces: [...state.workspaces, ws],
    },
  };
}

export function addWorkspaceMember(
  state: CollaborationStoreState,
  params: {
    workspaceId: string;
    actorId: string;
    memberUserId: string;
    displayName: string;
    role: WorkspaceRole;
  }
): { allowed: boolean; state: CollaborationStoreState; error?: string } {
  if (!canPerformWorkspaceAction(state, params.workspaceId, params.actorId, 'member:manage')) {
    return { allowed: false, state, error: 'Permissão insuficiente para gerenciar membros deste espaço.' };
  }
  const now = new Date().toISOString();
  const nextWorkspaces = state.workspaces.map((ws) => {
    if (ws.id !== params.workspaceId) return ws;
    const filtered = ws.members.filter((m) => m.userId !== params.memberUserId);
    return {
      ...ws,
      members: [
        ...filtered,
        {
          userId: params.memberUserId,
          displayName: params.displayName.trim().slice(0, 80) || params.memberUserId,
          role: params.role,
          addedAtIso: now,
        },
      ],
    };
  });
  return { allowed: true, state: { ...state, workspaces: nextWorkspaces } };
}

export function transitionPieceApproval(
  state: CollaborationStoreState,
  params: {
    workspaceId: string;
    pieceId: string;
    title: string;
    actorId: string;
    nextStatus: PieceApprovalStatus;
    assigneeId?: string | null;
    note?: string;
  }
): { allowed: boolean; state: CollaborationStoreState; error?: string } {
  const requiredAction: WorkspaceAction =
    params.nextStatus === 'aprovado' || params.nextStatus === 'ajustes_solicitados'
      ? 'piece:approve'
      : params.nextStatus === 'em_revisao'
      ? 'piece:submit_review'
      : 'piece:edit';

  const role = getMemberRoleInWorkspace(state, params.workspaceId, params.actorId);
  if (!role || !ROLE_PERMISSIONS[role].has(requiredAction)) {
    return {
      allowed: false,
      state,
      error: `Ação "${requiredAction}" negada para o usuário "${params.actorId}" neste espaço.`,
    };
  }

  const now = new Date().toISOString();
  const existing = state.pieces.find(
    (p) => p.workspaceId === params.workspaceId && p.pieceId === params.pieceId
  );
  const updatedRecord: PieceCollaborationRecord = {
    pieceId: params.pieceId,
    workspaceId: params.workspaceId,
    title: params.title.trim().slice(0, 140) || existing?.title || 'Peça editorial',
    assigneeId: params.assigneeId !== undefined ? params.assigneeId : existing?.assigneeId ?? null,
    approvalStatus: params.nextStatus,
    approvedBy: params.nextStatus === 'aprovado' ? params.actorId : existing?.approvedBy ?? null,
    approvedAtIso: params.nextStatus === 'aprovado' ? now : existing?.approvedAtIso ?? null,
    updatedAtIso: now,
  };

  const auditEvent: CollaborationAuditEvent = {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    workspaceId: params.workspaceId,
    pieceId: params.pieceId,
    actorId: params.actorId,
    actorRole: role,
    action: `status:${params.nextStatus}`,
    detail: (params.note || `Status alterado para "${params.nextStatus}".`).slice(0, 240),
    timestampIso: now,
  };

  const nextPieces = existing
    ? state.pieces.map((p) =>
        p.workspaceId === params.workspaceId && p.pieceId === params.pieceId ? updatedRecord : p
      )
    : [updatedRecord, ...state.pieces];

  return {
    allowed: true,
    state: {
      ...state,
      pieces: nextPieces,
      auditLog: [auditEvent, ...state.auditLog].slice(0, 250),
    },
  };
}

export function addReviewComment(
  state: CollaborationStoreState,
  params: {
    workspaceId: string;
    pieceId: string;
    slideNumber: number | null;
    authorId: string;
    authorName: string;
    assigneeId?: string | null;
    body: string;
  }
): { allowed: boolean; state: CollaborationStoreState; error?: string } {
  const role = getMemberRoleInWorkspace(state, params.workspaceId, params.authorId);
  if (!role || !ROLE_PERMISSIONS[role].has('comment:add')) {
    return { allowed: false, state, error: 'Permissão insuficiente para comentar neste espaço.' };
  }
  const cleanBody = params.body.trim().slice(0, 600);
  if (!cleanBody) return { allowed: false, state, error: 'Comentário vazio.' };
  const now = new Date().toISOString();
  const comment: EditorialReviewComment = {
    id: `cmt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    workspaceId: params.workspaceId,
    pieceId: params.pieceId,
    slideNumber: params.slideNumber,
    authorId: params.authorId,
    authorName: params.authorName.trim().slice(0, 80) || params.authorId,
    assigneeId: params.assigneeId ?? null,
    body: cleanBody,
    resolved: false,
    createdAtIso: now,
  };
  const auditEvent: CollaborationAuditEvent = {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    workspaceId: params.workspaceId,
    pieceId: params.pieceId,
    actorId: params.authorId,
    actorRole: role,
    action: 'comment:add',
    detail: `Comentário no ${params.slideNumber ? `Slide ${params.slideNumber}` : 'carrossel'}: "${cleanBody.slice(0, 80)}"`,
    timestampIso: now,
  };
  return {
    allowed: true,
    state: {
      ...state,
      comments: [comment, ...state.comments].slice(0, 250),
      auditLog: [auditEvent, ...state.auditLog].slice(0, 250),
    },
  };
}

export function loadCollaborationState(): CollaborationStoreState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return createDefaultCollaborationState();
    const raw = window.localStorage.getItem(COLLABORATION_STORAGE_KEY);
    if (!raw) return createDefaultCollaborationState();
    const parsed = JSON.parse(raw) as Partial<CollaborationStoreState>;
    if (!parsed || !Array.isArray(parsed.workspaces) || parsed.workspaces.length === 0) {
      return createDefaultCollaborationState();
    }
    return {
      schemaVersion: 1,
      activeWorkspaceId: parsed.activeWorkspaceId || parsed.workspaces[0].id,
      workspaces: parsed.workspaces,
      pieces: Array.isArray(parsed.pieces) ? parsed.pieces : [],
      comments: Array.isArray(parsed.comments) ? parsed.comments : [],
      auditLog: Array.isArray(parsed.auditLog) ? parsed.auditLog : [],
    };
  } catch {
    return createDefaultCollaborationState();
  }
}

export function saveCollaborationState(state: CollaborationStoreState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(COLLABORATION_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Non-fatal
  }
}
