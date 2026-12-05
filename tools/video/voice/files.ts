/** Where a voice part's recording lives, inside the video's public folder (`out/`). */
export const partFile = (id: string, part: number) => `voice/${id}.${part}.wav`;
