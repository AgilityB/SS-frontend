"use client";

import type { AdminUserRowExtended, AdminUserRole, KycStatus } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  KYC_STATUS_LABELS,
  shortenWallet,
} from "@/components/admin/AdminUserBadges";

export type DecisionKind = "approve" | "reject" | "flag" | "unflag";

export const DECISION_COPY: Record<
  DecisionKind,
  { title: string; confirm: string; destructive: boolean; reasonRequired: boolean }
> = {
  approve: {
    title: "Approve KYC",
    confirm: "Approve",
    destructive: false,
    reasonRequired: false,
  },
  reject: {
    title: "Reject KYC",
    confirm: "Reject",
    destructive: true,
    reasonRequired: true,
  },
  flag: {
    title: "Flag account for review",
    confirm: "Flag",
    destructive: true,
    reasonRequired: true,
  },
  unflag: {
    title: "Remove review flag",
    confirm: "Unflag",
    destructive: false,
    reasonRequired: false,
  },
};

export function AdminUserConfirmModals({
  roleChange,
  suspendTarget,
  decision,
  reason,
  onReasonChange,
  onRoleCancel,
  onRoleConfirm,
  rolePending,
  onSuspendCancel,
  onSuspendConfirm,
  suspendPending,
  onDecisionCancel,
  onDecisionConfirm,
  decisionPending,
}: {
  roleChange: { user: AdminUserRowExtended; role: AdminUserRole } | null;
  suspendTarget: AdminUserRowExtended | null;
  decision: { kind: DecisionKind; user: AdminUserRowExtended } | null;
  reason: string;
  onReasonChange: (value: string) => void;
  onRoleCancel: () => void;
  onRoleConfirm: () => void;
  rolePending: boolean;
  onSuspendCancel: () => void;
  onSuspendConfirm: () => void;
  suspendPending: boolean;
  onDecisionCancel: () => void;
  onDecisionConfirm: () => void;
  decisionPending: boolean;
}) {
  const decisionCopy = decision ? DECISION_COPY[decision.kind] : null;

  return (
    <>
      {roleChange && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
          data-testid="role-confirm-backdrop"
          onClick={onRoleCancel}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Confirm role change"
            data-testid="role-confirm-modal"
            className="mx-4 w-full max-w-sm rounded-lg border border-border bg-background p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <h3 className="mb-2 text-lg font-bold">Change user role</h3>
            <p className="mb-4 text-sm text-muted-foreground">
              Set the role of{" "}
              <span className="font-mono">{shortenWallet(roleChange.user.wallet)}</span> to{" "}
              <span className="font-semibold">{roleChange.role}</span>?
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={onRoleCancel}>
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={onRoleConfirm}
                disabled={rolePending}
                data-testid="role-confirm-save"
              >
                {rolePending ? "Saving..." : "Save role"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {suspendTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
          data-testid="suspend-confirm-backdrop"
          onClick={onSuspendCancel}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={suspendTarget.suspended ? "Confirm unsuspend" : "Confirm suspend"}
            data-testid="suspend-confirm-modal"
            className="mx-4 w-full max-w-sm rounded-lg border border-border bg-background p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <h3 className="mb-2 text-lg font-bold">
              {suspendTarget.suspended ? "Unsuspend user" : "Suspend user"}
            </h3>
            <p className="mb-4 text-sm text-muted-foreground">
              {suspendTarget.suspended ? "Restore access for" : "Suspend"}{" "}
              <span className="font-mono">{shortenWallet(suspendTarget.wallet)}</span>?
              {suspendTarget.suspended
                ? null
                : " A suspended user cannot sign in or transact."}
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={onSuspendCancel}>
                Cancel
              </Button>
              <Button
                variant={suspendTarget.suspended ? "default" : "destructive"}
                size="sm"
                onClick={onSuspendConfirm}
                disabled={suspendPending}
                data-testid="suspend-confirm-action"
              >
                {suspendPending
                  ? "Working..."
                  : suspendTarget.suspended
                    ? "Unsuspend"
                    : "Suspend"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {decision && decisionCopy && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          data-testid="kyc-decision-backdrop"
          onClick={onDecisionCancel}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={decisionCopy.title}
            data-testid="kyc-decision-modal"
            className="w-full max-w-md rounded-lg border border-border bg-background p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <h3 className="mb-2 text-lg font-bold">{decisionCopy.title}</h3>
            <p className="mb-4 text-sm text-muted-foreground">
              {decision.kind === "unflag" ? (
                <>
                  Remove the review flag from{" "}
                  <span className="font-mono">{shortenWallet(decision.user.wallet)}</span>?
                </>
              ) : (
                <>
                  {decisionCopy.title} for{" "}
                  <span className="font-mono">{shortenWallet(decision.user.wallet)}</span>?
                  {decision.user.email && ` (${decision.user.email})`}
                </>
              )}
            </p>

            {(decision.kind === "approve" || decision.kind === "reject") && (
              <div className="mb-4 rounded-md bg-muted/50 p-3 text-xs text-muted-foreground">
                Current status: <strong>{KYC_STATUS_LABELS[decision.user.kyc_status as KycStatus]}</strong>
              </div>
            )}

            {decision.kind === "reject" && (
              <p className="mb-2 text-sm text-muted-foreground">
                The user will be asked to resubmit. This reason is recorded in the KYC history.
              </p>
            )}
            {decision.kind === "flag" && (
              <p className="mb-2 text-sm text-muted-foreground">
                Flagging marks the account for manual review. The user is not blocked.
              </p>
            )}

            {decision.kind !== "unflag" && (
              <div className="mb-4 space-y-1.5">
                <label
                  htmlFor="kyc-decision-reason"
                  className="text-sm font-medium"
                >
                  Reason{decisionCopy.reasonRequired ? "" : " (optional)"}
                </label>
                <Textarea
                  id="kyc-decision-reason"
                  rows={3}
                  value={reason}
                  onChange={(event) => onReasonChange(event.target.value)}
                  placeholder={
                    decision.kind === "reject"
                      ? "Explain why the submission was rejected…"
                      : decision.kind === "flag"
                        ? "Explain what triggered the review…"
                        : "Add an internal note…"
                  }
                  data-testid="kyc-decision-reason"
                />
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={onDecisionCancel}
                disabled={decisionPending}
              >
                Cancel
              </Button>
              <Button
                variant={decisionCopy.destructive ? "destructive" : "default"}
                size="sm"
                onClick={onDecisionConfirm}
                disabled={decisionPending}
                data-testid="kyc-decision-confirm"
              >
                {decisionPending ? "Working..." : decisionCopy.confirm}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
