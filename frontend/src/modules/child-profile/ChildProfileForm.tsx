import { useId } from "react";

import { AvatarPicker } from "../../components/AvatarPicker/AvatarPicker";
import { errorMessage, errorMessageKey, isConnectionProblem } from "../../services/errorMessage";
import type { Child } from "../../services/api-types";
import { PrimaryButton } from "../../shared/components/Buttons";
import { Dialog } from "../../shared/components/Dialog";
import { ErrorBanner } from "../../shared/components/ErrorBanner";
import { ParentsBadge } from "../../shared/components/ParentsBadge";
import { TextField } from "../../shared/components/TextField";
import { formatMessage, useI18n } from "../../shared/i18n";
import { TrashIcon } from "../../shared/icons/Icons";
import { BirthFields } from "./BirthFields";
import { MAX_NAME_LENGTH, nameLength } from "./validation";
import { useChildProfileForm } from "./useChildProfileForm";
import "./ChildProfileForm.css";

interface ChildProfileFormProps {
  /** The profile to edit; null for a new one */
  readonly child: Child | null;
}

/**
 * The child profile (behind the parent gate): name, animal avatar, optional birth month and year.
 * Phone: plain column. Wide screen: a white card (760px). Editing adds "Delete profile" at the bottom.
 */
export function ChildProfileForm({ child }: ChildProfileFormProps) {
  const { t } = useI18n();
  const form = useChildProfileForm(child);
  const avatarLabelId = useId();
  const connection = form.requestError !== null && isConnectionProblem(form.requestError);

  return (
    <div className="child-profile">
      <div className="child-profile__top">
        <ParentsBadge />
      </div>

      <form className="child-profile__card" noValidate onSubmit={form.save}>
        {form.limitReached && <ErrorBanner>{t("child.limit")}</ErrorBanner>}
        {form.requestError !== null && (
          <ErrorBanner variant={connection ? "network" : "problem"}>{errorMessage(form.requestError, t)}</ErrorBanner>
        )}

        <TextField
          autoComplete="off"
          error={form.errors.name ? t(errorMessageKey(form.errors.name)) : undefined}
          label={t("child.name.label")}
          labelAside={`${nameLength(form.name)} / ${MAX_NAME_LENGTH}`}
          maxLength={MAX_NAME_LENGTH}
          onChange={(event) => form.setName(event.target.value)}
          value={form.name}
        />

        <div className="child-profile__avatar">
          <p className="child-profile__avatar-label" id={avatarLabelId}>
            {t("child.avatar.label")}
          </p>
          <p className="child-profile__avatar-hint">{t("child.avatar.hint")}</p>
          <AvatarPicker
            labelledBy={avatarLabelId}
            onChange={form.setAvatar}
            takenIds={form.takenIds}
            value={form.avatar}
          />
        </div>

        <BirthFields
          error={form.errors.birth ? t(errorMessageKey(form.errors.birth)) : undefined}
          month={form.month}
          onMonthChange={form.setMonth}
          onYearChange={form.setYear}
          savedYear={child?.birthYear}
          year={form.year}
        />

        <PrimaryButton disabled={form.limitReached} loading={form.saving} type="submit">
          {form.saving ? t("child.saving") : t("child.save")}
        </PrimaryButton>

        {child && (
          <button className="child-profile__delete" onClick={form.askToDelete} type="button">
            <TrashIcon className="child-profile__delete-icon" />
            {t("child.delete")}
          </button>
        )}
      </form>

      {child && form.confirmingDelete && (
        <Dialog
          actions={
            <>
              <button className="dialog-button dialog-button--calm" onClick={form.cancelDelete} type="button">
                {t("common.cancel")}
              </button>
              <button
                aria-busy={form.deleting || undefined}
                aria-disabled={form.deleting || undefined}
                className="dialog-button dialog-button--danger"
                onClick={() => !form.deleting && form.confirmDelete()}
                type="button"
              >
                {t("child.delete.confirm")}
              </button>
            </>
          }
          onClose={form.cancelDelete}
          title={formatMessage(t("child.delete.title"), { name: child.name ?? "" })}
        >
          <p>{t("child.delete.body")}</p>
        </Dialog>
      )}
    </div>
  );
}

export default ChildProfileForm;
