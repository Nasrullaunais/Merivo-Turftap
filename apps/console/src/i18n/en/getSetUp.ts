export default {
  title: "Get set up",
  progress: (done: number, of: number) => `${done} of ${of}`,
  done: "Done",
  optional: "Optional",
  steps: {
    venue: "Add a venue",
    resources: "Add resources",
    payment: "Choose how customers pay",
    staff: "Invite staff",
  },
  paymentChoices: "Bank details or Pay at Venue",
  names: (names: string[]) => names.join(", "),
  resourceCount: (count: number) => (count === 1 ? "1 resource" : `${count} resources`),
  staffCount: (count: number) => (count === 1 ? "1 person" : `${count} people`),
};
