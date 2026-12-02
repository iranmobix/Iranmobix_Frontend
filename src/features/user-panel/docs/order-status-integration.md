# Order status integration — 2026-12-02

Anonymized versions of the five-row response and pending-review detail are stored in tests/fixtures.
The panel reads current_status, explicit tab and currency, expert_pricing_status, payment_status,
payment_window and next_action. It does not derive payment permission from display labels or amounts.

- The status is plain text during review. A payable status links to the matching /cart/:code
  route when the server approves payment and the deadline is still valid. Failed or expired
  payments open expert contact. Paid orders in fulfillment open the shipment timeline.
- The details column opens a dialog with the order summary and products.
- Paid/finalizing orders remain paid and never offer another payment. The existing finalizer requires payment_id:
  POST /api/customer/checkout/online-payments/{payment_id}/finalize/.
  The supplied profile response has no payment_id or executable finalize descriptor, so this action
  does not appear in the panel until the recovery contract is supplied.
- List and detail caches are scoped by the non-secret login session. Successful pending-review,
  finalizing and payment-pending responses poll every 15 seconds in the active tab; errors stop polling.
- Products preserve snapshot prices, archived string item IDs and per-item shipping methods.
  A null order final_price while review is pending is not replaced with the product snapshot price.
- The supplied detail contains an empty timeline. No shipment completion or location is fabricated.
  Grouped timelines with shipment_id, item_ids and explicit step states are supported.
  A real non-empty timeline response is still needed for integration verification.
- No supplied example is currently payable, paid-and-finalized, delivered or split across shipments.
  Those branches have isolated tests but still need real backend examples.
- A server_time field is not supplied. Display countdowns use expires_at and the browser clock;
  backend payment checks remain authoritative.

This change does not revise backend failed-payment/expiry policy or perform financial mutations.
