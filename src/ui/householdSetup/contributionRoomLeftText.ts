import { contributionRoomLeftIn, type RegisteredAccountDraft } from "@/engine";
import { dollars } from "@/ui/dollarFormat";

/** An account's contribution room left, as shown: $0 for someone who has contributed more than it. */
export const contributionRoomLeftText = (account: RegisteredAccountDraft) =>
  dollars.format(Math.max(contributionRoomLeftIn(account), 0));
