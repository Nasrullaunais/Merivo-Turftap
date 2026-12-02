# Payments

## PAY-01 See how to pay
As a **Customer**, I want to see the venue's bank details and the exact amount after booking, so that I can transfer the right money.
- Shown on the Customer Portal and sent by the Assistant, with the time limit.

## PAY-02 Send a Transfer Receipt
As a **Customer**, I want to send a photo or screenshot of my bank transfer, so that the venue can confirm my booking.
- On the portal: upload JPG, PNG or PDF up to 5 MB. Through the Assistant: send the photo, screenshot or PDF in the chat (`AST-03`).
- Given a receipt arrives in time, when it's saved, then the booking waits for a receipt check and no longer expires.
- Given the Payment Time Limit has passed, when a receipt arrives, then it is refused and the customer is asked to book again.
- Staff can also send a receipt a customer gave them, for that customer's booking.

## PAY-03 AI reads the receipt
As **Staff**, I want the AI to read each receipt and compare it with the booking, so that checking is quick.
- The AI pulls out amount, date, bank and reference number.
- Staff see a summary: amount matches or not, date is recent or not, reference is new or already used.
- Given the AI can't read the image, when staff open it, then they see "Couldn't read this receipt" and check by hand.
- The amount matches only when it's exactly the amount due. The date is recent when it's on or after the day the booking was made and not in the future.

## PAY-04 Accept a receipt
As **Staff**, I want to accept a receipt, so that the booking or membership is confirmed.
- Given I accept, when it's saved, then the booking or membership is confirmed and the customer gets a WhatsApp message.
- Given two staff check the same receipt at once, when both save, then only the first counts and the other is told it changed meanwhile.
- Given the AI read a different amount, or couldn't read one, when I accept, then I'm asked how much was received, starting with what the AI read. Anything above zero up to the full price (minus what's already paid) is accepted; more is refused, and the venue settles extra money outside TurfTap.
- Given less than the amount due was received, when I accept, then the booking or membership is still confirmed, the rest is its Balance, and the WhatsApp message says what was received and what's left to pay at the venue.

## PAY-05 Reject a receipt
As **Staff**, I want to reject a receipt with a reason, so that the customer can send a correct one.
- Given I reject, when it's saved, then the booking goes back to waiting for payment with a fresh time limit, and the customer gets the reason on WhatsApp.
- A rejection needs a reason. Staff pick one of a few ready reasons, the one that fits what the AI found already picked, or type their own.
- Given the customer already has another booking waiting for payment (only one is allowed), when I reject, then this booking is cancelled instead, and the customer gets the reason on WhatsApp.
- Given the booking was cancelled before I checked its receipt, when I accept or reject, then only the payment changes. The booking stays cancelled and no message is sent. An accepted receipt counts as paid, so a refund can be recorded.

## PAY-06 Catch reused receipts
As **Staff**, I want to be warned when a receipt was already used, so that one transfer can't pay for two bookings.
- Given the same reference number or the same image was sent before in my tenant, when I check it, then I see a warning with a link to the earlier booking.
- This counts receipts at every venue of my tenant, never another tenant's. References match whatever their case, spaces or dashes.

## PAY-07 Receipt check queue
As **Staff**, I want one list of receipts waiting for a check, oldest first, so that nobody waits long.
- The list shows the waiting count in the sidebar and updates without refreshing.
- The open receipt only changes when I choose. Given someone else accepts or rejects the receipt I have open, then it stays on screen marked "Already accepted by …" or "Already rejected by …" (their name, or their phone number while they have none), and **Next receipt** replaces Accept and Reject.
- Given I accept or reject, when the next receipt slides in, then its Accept and Reject only work after about a second, so a second press meant for the last one can't decide it.

## PAY-08 Pay the rest at the venue
As **Front Desk**, I want to mark the remaining balance as paid in cash, so that the booking shows fully paid.
- Every booking shows what is paid and its balance. Once a booking is cancelled or expired, its balance is zero.
- Cash is recorded only on a confirmed booking, for any amount up to its balance.
- Given two staff record cash at once, when both save, then only what fits in the balance is saved and the other is told it is more than the balance.
