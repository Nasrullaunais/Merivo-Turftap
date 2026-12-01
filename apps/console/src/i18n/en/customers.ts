/** The customer picker shared by walk-ins and membership sales (BKG-04, MEM-03). */
export default {
  whoLabel: "Phone or name",
  whoPlaceholder: "Name or number",
  whoHint: "Type a phone number or part of a name.",
  recent: "Recent customers",
  matches: "Customers found",
  searching: "Looking…",
  noMatch: "No one by that name yet.",
  noMatchNumber: "No one with that number yet.",
  /** "Add “Kamal” as a new customer" */
  addNamed: (name: string) => `Add “${name}” as a new customer`,
  addNumber: "Add a new customer with this number",
  newCustomerButton: "New customer",
  /** The same button on a phone, where the search box needs the room. */
  newShort: "New",
  searchInstead: "Search",
  phoneLabel: "Phone number",
  phonePlaceholder: "077 123 4567",
  phoneUnfinished: "Type the whole number, like 077 123 4567",
  alreadyCustomer: "Already a customer",
  /** "New customer: 077 123 4567" */
  newCustomer: (phone: string) => `New customer: ${phone}`,
  someoneElse: "Someone else",
  nameLabel: "Name",
};
