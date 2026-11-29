import { useQuery } from "@tanstack/react-query";
import { MAX_PAGE_SIZE, type SUBJECTS_WITH_HISTORY } from "@turftap/contract";
import { listHistoryOptions } from "@turftap/contract/client/react-query";

export type RecordWithHistory = { type: (typeof SUBJECTS_WITH_HISTORY)[number]; id: number };

/** HIS-02: one booking's, payment's or membership's History, newest first. */
export function useRecordHistory({ type, id }: RecordWithHistory) {
  return useQuery({
    ...listHistoryOptions({
      query: { subjectType: type, subjectId: id, size: MAX_PAGE_SIZE },
    }),
    select: (reply) => reply.data.content,
  });
}
