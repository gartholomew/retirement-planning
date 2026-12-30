import { contributionRoomLeftIn, type RegisteredAccountDraft } from "@/engine";
import { dollars } from "@/ui/dollarFormat";

/** An account's contribution room left, as shown: $0 when the contribution room left is below $0. */
export const contributionRoomLeftText = (account: RegisteredAccountDraft) =>
  dollars.format(Math.max(contributionRoomLeftIn(account), 0));
