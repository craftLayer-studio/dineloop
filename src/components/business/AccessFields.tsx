"use client";

import { Selector } from "@astryxdesign/core/Selector";
import { canAssignRole, ROLE_LABELS, ROLE_SUMMARIES, STAFF_ROLES, type StaffRole } from "@/domain";

export interface Access {
  role: StaffRole;
  /** Empty means every outlet. */
  outletId: string;
}

const EVERY_OUTLET = "all";

/** Role and outlet of a team member. The role's one-line summary says what it gives away. */
export function AccessFields({
  access,
  actorRole,
  outlets,
  onChange,
}: {
  access: Access;
  actorRole: StaffRole;
  outlets: { id: string; name: string }[];
  onChange: (access: Access) => void;
}) {
  return (
    <>
      <Selector
        label="Role"
        description={ROLE_SUMMARIES[access.role]}
        value={access.role}
        onChange={(v) => v && onChange({ ...access, role: v as StaffRole })}
        options={STAFF_ROLES.filter((r) => canAssignRole(actorRole, r)).map((r) => ({ value: r, label: ROLE_LABELS[r] }))}
      />
      <Selector
        label="Outlet"
        description={access.outletId ? "They see this outlet only." : "They see every outlet, also new ones."}
        value={access.outletId || EVERY_OUTLET}
        onChange={(v) => v && onChange({ ...access, outletId: v === EVERY_OUTLET ? "" : v })}
        options={[{ value: EVERY_OUTLET, label: "Every outlet" }, ...outlets.map((o) => ({ value: o.id, label: o.name }))]}
      />
    </>
  );
}
