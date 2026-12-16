import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addReviewComment,
  addWorkspaceMember,
  canPerformWorkspaceAction,
  createDefaultCollaborationState,
  createWorkspace,
  getAuthorizedWorkspaceData,
  transitionPieceApproval,
} from './workspaceCollaboration.ts';

test('Wave 7 workspace collaboration enforces strict RBAC roles, approval trail, and cross-workspace isolation', () => {
  let state = createDefaultCollaborationState('u-owner', 'Ana');

  // Add editor, reviewer, and viewer to Workspace A
  const addEd = addWorkspaceMember(state, {
    workspaceId: 'workspace-padrao',
    actorId: 'u-owner',
    memberUserId: 'u-editor',
    displayName: 'Bruno',
    role: 'editor',
  });
  assert.equal(addEd.allowed, true);
  state = addEd.state;

  const addRev = addWorkspaceMember(state, {
    workspaceId: 'workspace-padrao',
    actorId: 'u-owner',
    memberUserId: 'u-reviewer',
    displayName: 'Carla',
    role: 'reviewer',
  });
  assert.equal(addRev.allowed, true);
  state = addRev.state;

  const addView = addWorkspaceMember(state, {
    workspaceId: 'workspace-padrao',
    actorId: 'u-owner',
    memberUserId: 'u-viewer',
    displayName: 'Diego',
    role: 'viewer',
  });
  assert.equal(addView.allowed, true);
  state = addView.state;

  // Editor cannot approve or manage members, but can submit for review
  assert.equal(canPerformWorkspaceAction(state, 'workspace-padrao', 'u-editor', 'piece:approve'), false);
  const submit = transitionPieceApproval(state, {
    workspaceId: 'workspace-padrao',
    pieceId: 'p-1',
    title: 'Carrossel de Backup',
    actorId: 'u-editor',
    nextStatus: 'em_revisao',
    assigneeId: 'u-reviewer',
  });
  assert.equal(submit.allowed, true);
  state = submit.state;

  // Viewer cannot comment or approve
  const viewerComment = addReviewComment(state, {
    workspaceId: 'workspace-padrao',
    pieceId: 'p-1',
    slideNumber: 2,
    authorId: 'u-viewer',
    authorName: 'Diego',
    body: 'Tentativa não autorizada',
  });
  assert.equal(viewerComment.allowed, false);

  // Reviewer comments and approves with full audit trail
  const revComment = addReviewComment(state, {
    workspaceId: 'workspace-padrao',
    pieceId: 'p-1',
    slideNumber: 3,
    authorId: 'u-reviewer',
    authorName: 'Carla',
    body: 'Fontes verificadas no slide 3.',
  });
  assert.equal(revComment.allowed, true);
  state = revComment.state;

  const approve = transitionPieceApproval(state, {
    workspaceId: 'workspace-padrao',
    pieceId: 'p-1',
    title: 'Carrossel de Backup',
    actorId: 'u-reviewer',
    nextStatus: 'aprovado',
    note: 'Aprovado após conferência editorial.',
  });
  assert.equal(approve.allowed, true);
  state = approve.state;

  // Create separate Workspace B owned by another user — ZERO cross-workspace access
  const wsB = createWorkspace(state, {
    name: 'Cliente Confidencial B',
    ownerId: 'u-other-owner',
    ownerName: 'Eva',
  });
  state = wsB.state;

  const crossAttempt = getAuthorizedWorkspaceData(state, 'workspace-padrao', 'u-other-owner');
  assert.equal(crossAttempt.authorized, false);
  assert.equal(crossAttempt.pieces.length, 0);
  assert.equal(crossAttempt.comments.length, 0);
  assert.equal(crossAttempt.auditLog.length, 0);

  const validRead = getAuthorizedWorkspaceData(state, 'workspace-padrao', 'u-owner');
  assert.equal(validRead.authorized, true);
  assert.equal(validRead.pieces[0]?.approvalStatus, 'aprovado');
  assert.equal(validRead.comments.length, 1);
  assert.equal(validRead.auditLog.length, 3);
});
